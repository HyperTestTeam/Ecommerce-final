
import os
import hmac
import hashlib
import secrets
import logging
import json
import uuid
import traceback
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from pathlib import Path
from urllib.parse import urlparse

import requests

from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.utils import timezone
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.core.validators import validate_email
from django.db import transaction
from django.db.models import Q

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from affiliaters.models import AffiliateMember
from affiliaters.services import sync_affiliate_members_safely
from products.models import Product

from .models import (
    UserProfile,
    LanguagePreference,
    Notification,
    ChatMessage,
    CustomerEnquiry,
    Order,
)


logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = ["en", "te", "hi"]

# Only these two user roles are supported.
SUPPORTED_ROLES = ["customer", "affiliate"]

MAX_NOTIFICATION_IMAGE_SIZE = 5 * 1024 * 1024
MAX_CHAT_IMAGE_SIZE = 5 * 1024 * 1024


# =========================================
# HELPERS
# =========================================

def get_user_role(user):
    if user.is_staff or user.is_superuser:
        return "admin"

    try:
        profile = user.profile
    except UserProfile.DoesNotExist:
        return "affiliate"

    role = str(profile.role or "").strip().lower()

    if role not in SUPPORTED_ROLES:
        return "unknown"

    return role


def valid_image(image, max_size):
    if not image:
        return None

    content_type = getattr(image, "content_type", "") or ""

    if not content_type.startswith("image/"):
        return "Please upload a valid image."

    if image.size > max_size:
        return "Image must be smaller than 5 MB."

    return None

def get_profile_image_url(profile, request):
    if not profile or not profile.profile_image:
        return None

    try:
        return request.build_absolute_uri(profile.profile_image.url)
    except (ValueError, AttributeError):
        return None

    
def serialize_notification(notification, request):
    return {
        "id": notification.id,
        "title": notification.title,
        "message": notification.message,
        "type": notification.notification_type,
        "notification_type": notification.notification_type,
        "target_audience": notification.target_audience,
        "is_read": notification.is_read,
        "sender": (
            notification.sender.get_full_name()
            or notification.sender.username
        ) if notification.sender else "System",
        "created_at": notification.created_at,
        "image": (
            request.build_absolute_uri(notification.image.url)
            if notification.image else None
        ),
    }


def parse_id_list(request, field_name="recipient_ids"):
    if hasattr(request.data, "getlist"):
        raw_ids = request.data.getlist(field_name)
    else:
        raw_ids = request.data.get(field_name)

    if raw_ids in (None, "", []):
        return None

    if isinstance(raw_ids, str):
        try:
            raw_ids = json.loads(raw_ids)
        except (ValueError, TypeError):
            raw_ids = [raw_ids]

    if not isinstance(raw_ids, list):
        raise ValueError(f"{field_name} must be a list.")

    cleaned_ids = []

    for item_id in raw_ids:
        try:
            cleaned_ids.append(int(item_id))
        except (ValueError, TypeError):
            raise ValueError(f"Invalid ID in {field_name}.")

    return list(set(cleaned_ids))


def get_recipient_ids(request):
    return parse_id_list(request, "recipient_ids")


def normalize_announcement_audience(raw_value):
    value = str(raw_value or "").strip().lower()
    if value in ("", "all"):
        return "all"
    if value in ("customer", "customers"):
        return "customer"
    if value in ("zp-affiliate", "zp-affiliates", "zp_affiliate", "zp_affiliates", "affiliate", "affiliates"):
        return "zp-affiliate"
    return None


# =========================================

# USER SIGNUP
# =========================================

@api_view(["POST"])
def signup(request):
    data = request.data

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = str(data.get("phone", "")).strip()
    address = str(data.get("address", "") or "").strip()
    gender = str(data.get("gender", "") or "").strip()
    password = data.get("password", "")

    language = str(data.get("language", "en")).strip().lower()
    role = str(data.get("role", "customer")).strip().lower()

    # Validate role
    if role not in SUPPORTED_ROLES:
        return Response(
            {"error": "Invalid account role."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Validate language
    if language not in SUPPORTED_LANGUAGES:
        language = "en"

    # Required fields
    if not name or not email or not phone or not password:
        return Response(
            {"error": "Please fill all required fields."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Name validation
    if len(name) > 150:
        return Response(
            {"error": "Name must not exceed 150 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Email validation
    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"error": "Enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Phone validation
    if len(phone) != 10 or not phone.isdigit():
        return Response(
            {"error": "Enter a valid 10-digit phone number."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Prevent duplicate accounts only when the email and effective role match.
    existing_accounts = User.objects.filter(
        email__iexact=email
    ).select_related("profile")
    if any(
        not existing_user.is_staff
        and not existing_user.is_superuser
        and get_user_role(existing_user) == role
        for existing_user in existing_accounts
    ):
        return Response(
            {"error": "This email is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Duplicate phone validation
    if UserProfile.objects.filter(phone=phone, role=role).exists():
        return Response(
            {"error": "This phone number is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Gender validation
    valid_genders = [
        choice[0] for choice in UserProfile.GENDER_CHOICES
    ]

    if gender and gender not in valid_genders:
        return Response(
            {"error": "Please select a valid gender."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Password validation
    try:
        validate_password(password)
    except ValidationError as error:
        return Response(
            {"error": list(error.messages)},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Split full name
    name_parts = name.split()
    first_name = name_parts[0]
    last_name = " ".join(name_parts[1:])

    username = email[:150]
    if User.objects.filter(username__iexact=username).exists():
        suffix = f"_{role}"
        username = f"{email[:150 - len(suffix)]}{suffix}"
        suffix_number = 2
        while User.objects.filter(username__iexact=username).exists():
            numbered_suffix = f"_{role}_{suffix_number}"
            username = f"{email[:150 - len(numbered_suffix)]}{numbered_suffix}"
            suffix_number += 1

    try:
        with transaction.atomic():

            user = User.objects.create_user(
                username=username,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name
            )

            UserProfile.objects.create(
                user=user,
                phone=phone,
                address=address,
                location=address,
                gender=gender,
                role=role
            )

            LanguagePreference.objects.create(
                user=user,
                language=language
            )

            # Notify active admin users
            admin_users = User.objects.filter(
                is_staff=True,
                is_active=True
            )

            Notification.objects.bulk_create([
                Notification(
                    recipient=admin,
                    sender=user,
                    title="New Account Registration",
                    message=(
                        f"{name} has registered on ZAYLO as a {role}."
                    ),
                    notification_type="account"
                )
                for admin in admin_users
            ])

        return Response(
            {
                "message": "Account created successfully.",
                "language": language,
                "user": {
                    "id": user.id,
                    "name": name,
                    "email": user.email,
                    "phone": phone,
                    "address": address,
                    "location": address,
                    "gender": gender,
                    "role": role
                }
            },
            status=status.HTTP_201_CREATED
        )

    except Exception:
        logger.exception(
            "ZAYLO SIGNUP FAILED | email=%s",
            email
        )

        return Response(
            {
                "error": "Registration failed. Please try again."
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================
# USER LOGIN
# =========================================

@api_view(["POST"])
def login(request):
    try:
        identifier = str(
            request.data.get("email")
            or request.data.get("username")
            or ""
        ).strip()

        email = identifier.lower()
        password = request.data.get("password", "")

        if not email or not password:
            return Response(
                {"error": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        candidates = list(
            User.objects.filter(
                Q(email__iexact=email)
                | Q(username__iexact=identifier)
            ).select_related("profile").order_by(
                "-is_staff",
                "-is_superuser",
                "id"
            )
        )

        if not candidates:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        user = None
        inactive_matched = False
        restricted_role_matched = False

        # Allow only customer and admin accounts
        allowed_roles = ["customer", "admin"]

        for candidate in candidates:

            # Validate password
            if not candidate.check_password(password):
                continue

            # Validate account role
            candidate_role = get_user_role(candidate)

            if candidate_role not in allowed_roles:
                restricted_role_matched = True
                continue

            # Validate account status
            if not candidate.is_active:
                inactive_matched = True
                continue

            auth_user = authenticate(
                request,
                username=candidate.username,
                password=password
            )

            if auth_user is not None:
                user = auth_user
                break

        if user is None:

            if inactive_matched:
                return Response(
                    {"error": "Your account is inactive."},
                    status=status.HTTP_403_FORBIDDEN
                )

            if restricted_role_matched:
                return Response(
                    {
                        "error": (
                            "This account is not authorized "
                            "to login to Zaylo Ecommerce. "
                            "Please use the ZayloPe portal "
                            "if you are an affiliate."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN
                )

            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        # Final role validation before generating tokens
        role = get_user_role(user)

        if role not in allowed_roles:
            return Response(
                {"error": "Access denied."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Get language preference
        preference, created = (
            LanguagePreference.objects.get_or_create(
                user=user,
                defaults={"language": "en"}
            )
        )

        saved_language = preference.language

        if saved_language not in SUPPORTED_LANGUAGES:
            saved_language = "en"
            preference.language = saved_language
            preference.save()

        # Generate tokens only for authorized users
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Login successful.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "language": saved_language,
                "user": {
                    "id": user.id,
                    "name": (
                        user.get_full_name()
                        or user.username
                    ),
                    "email": user.email,
                    "role": role
                }
            },
            status=status.HTTP_200_OK
        )

    except Exception:
        logger.exception("ZAYLO LOGIN FAILED")

        return Response(
            {
                "error": "Login failed due to a server error."
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# =========================================
# ADMIN - REGISTERED USERS
# =========================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_users_list(request):

    search_query = request.GET.get("search", "").strip()
    role_filter = request.GET.get("role", "").strip().lower()

    users = User.objects.filter(
        is_staff=False,
        is_superuser=False
    ).filter(
        Q(profile__role__in=SUPPORTED_ROLES) |
        Q(profile__isnull=True)
    ).select_related(
        "profile",
        "language_preference"
    ).order_by("-date_joined")

    if role_filter:

        if role_filter not in SUPPORTED_ROLES:
            return Response(
                {"error": "Invalid user role."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if role_filter == "customer":
            users = users.filter(
                Q(profile__role="customer") |
                Q(profile__isnull=True)
            )
        else:
            users = users.filter(
                profile__role=role_filter
            )

    if search_query:
        users = users.filter(
            Q(first_name__icontains=search_query) |
            Q(last_name__icontains=search_query) |
            Q(username__icontains=search_query) |
            Q(email__icontains=search_query) |
            Q(profile__phone__icontains=search_query)
        ).distinct()

    data = []

    for user in users:

        try:
            profile = user.profile
        except UserProfile.DoesNotExist:
            profile = None

        try:
            preference = user.language_preference
        except LanguagePreference.DoesNotExist:
            preference = None

        data.append({
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "username": user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "profile_image": get_profile_image_url(profile, request),
            "language": preference.language if preference else "en",
            "date_joined": user.date_joined,
            "is_active": user.is_active,
            "role": get_user_role(user)
        })

    return Response(
        {
            "total_users": len(data),
            "customers": sum(
                1 for user in data
                if user["role"] == "customer"
            ),
            "affiliates": sum(
                1 for user in data
                if user["role"] == "affiliate"
            ),
            "zp_affiliates": AffiliateMember.objects.filter(
                role__iexact="ZP-Affiliate"
            ).count(),
            "users": data
        },
        status=status.HTTP_200_OK
    )

# =========================================
# USER LANGUAGE PREFERENCE
# =========================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def user_language(request):
    preference, created = LanguagePreference.objects.get_or_create(
        user=request.user,
        defaults={"language": "en"}
    )

    if request.method == "GET":
        return Response({
            "language": preference.language
        })

    selected_language = str(
        request.data.get("language", "")
    ).strip().lower()

    if selected_language not in SUPPORTED_LANGUAGES:
        return Response(
            {"error": "Unsupported language."},
            status=status.HTTP_400_BAD_REQUEST
        )

    preference.language = selected_language
    preference.save()

    return Response({
        "message": "Language preference updated successfully.",
        "language": preference.language
    })


# =========================================
# VIEW OWN NOTIFICATIONS
# =========================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def notifications_list(request):
    notifications = Notification.objects.filter(
        recipient=request.user
    ).select_related("sender").order_by("-created_at")

    unread_count = notifications.filter(is_read=False).count()

    filter_type = request.GET.get("filter", "all").lower()

    if filter_type == "read":
        notifications = notifications.filter(is_read=True)

    elif filter_type == "unread":
        notifications = notifications.filter(is_read=False)

    elif filter_type != "all":
        return Response(
            {"error": "Invalid notification filter."},
            status=status.HTTP_400_BAD_REQUEST
        )

    data = [
        serialize_notification(notification, request)
        for notification in notifications
    ]

    return Response({
        "total": len(data),
        "unread_count": unread_count,
        "notifications": data
    })


# =========================================
# ADMIN - SEND NOTIFICATIONS WITH IMAGE
# =========================================

def _has_valid_affiliate_sync_key(request):
    expected_key = (getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or "").strip()
    supplied_key = (request.headers.get("X-ZayloPe-Affiliate-Key", "") or "").strip()
    return bool(
        expected_key and supplied_key and hmac.compare_digest(supplied_key, expected_key)
    )


def _push_announcement_to_zaylope(
    request,
    title,
    message,
    audience,
    affiliate_recipients,
    user_recipients,
    created_notifications,
):
    """Best-effort push of ZP-Affiliate / All announcements to ZayloPe so they appear immediately."""
    if audience not in ("zp-affiliate", "all"):
        return

    api_key = (getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or "").strip()
    raw_url = (getattr(settings, "ZAYLOPE_AFFILIATE_API_URL", "") or "").strip()
    if not api_key or not raw_url:
        return

    parsed = urlparse(raw_url)
    if not parsed.scheme or not parsed.netloc:
        return

    push_url = f"{parsed.scheme}://{parsed.netloc}/api/v1/notifications/ecommerce-push/"
    image_url = ""
    created_at = ""
    if created_notifications:
        first_item = created_notifications[0]
        if first_item.image:
            image_url = request.build_absolute_uri(first_item.image.url)
        if first_item.created_at:
            created_at = first_item.created_at.isoformat()

    recipient_emails = sorted({
        (member.email or "").strip().lower()
        for member in affiliate_recipients
        if (member.email or "").strip()
    })
    if audience == "zp-affiliate":
        for aff_user in user_recipients:
            if (aff_user.email or "").strip():
                recipient_emails.append(aff_user.email.strip().lower())
        recipient_emails = sorted(set(recipient_emails))

    try:
        requests.post(
            push_url,
            headers={"X-ZayloPe-Affiliate-Key": api_key},
            json={
                "title": title,
                "message": message,
                "target_audience": audience,
                "recipient_emails": recipient_emails if audience == "zp-affiliate" else [],
                "image": image_url or None,
                "created_at": created_at,
            },
            timeout=4,
        )
    except requests.exceptions.RequestException:
        logger.warning("ZayloPe announcement push skipped (upstream unreachable).")


@api_view(["POST"])
@permission_classes([IsAdminUser])
def send_notification(request):
    title = str(request.data.get("title", "")).strip()
    message = str(request.data.get("message", "")).strip()

    if not title or not message:
        return Response(
            {"error": "Title and message are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        recipient_ids = parse_id_list(request, "recipient_ids")
        affiliate_ids = parse_id_list(request, "affiliate_ids")
    except ValueError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_400_BAD_REQUEST
        )

    raw_audience = (
        request.data.get("recipient_type")
        or request.data.get("target_audience")
        or ""
    )
    audience = normalize_announcement_audience(raw_audience)
    if audience is None:
        return Response(
            {"error": "Invalid recipient type. Use 'all', 'customer', or 'zp-affiliate'."},
            status=status.HTTP_400_BAD_REQUEST
        )

    image = request.FILES.get("image")
    image_error = valid_image(image, MAX_NOTIFICATION_IMAGE_SIZE)

    if image_error:
        return Response(
            {"error": image_error},
            status=status.HTTP_400_BAD_REQUEST
        )

    user_recipients = []
    affiliate_recipients = []

    if audience in ("customer", "all") and affiliate_ids is None:
        users_qs = User.objects.filter(
            is_staff=False,
            is_superuser=False,
            is_active=True
        )
        if audience == "customer":
            users_qs = users_qs.filter(
                Q(profile__role="customer") | Q(profile__isnull=True)
            )
        if recipient_ids is not None:
            users_qs = users_qs.filter(id__in=recipient_ids)
        user_recipients = list(users_qs.distinct())

    if audience in ("zp-affiliate", "all") and recipient_ids is None:
        sync_affiliate_members_safely()
        affiliates_qs = AffiliateMember.objects.filter(role__iexact="ZP-Affiliate")
        if affiliate_ids is not None:
            affiliates_qs = affiliates_qs.filter(id__in=affiliate_ids)
        affiliate_recipients = list(affiliates_qs)

        # Include any local User with role='affiliate' not already represented by AffiliateMember.
        if affiliate_ids is None:
            synced_emails = {
                (member.email or "").strip().lower()
                for member in affiliate_recipients
                if member.email
            }
            extra_affiliate_users = User.objects.filter(
                is_staff=False,
                is_superuser=False,
                is_active=True,
                profile__role="affiliate",
            ).distinct()
            existing_user_ids = {u.id for u in user_recipients}
            for aff_user in extra_affiliate_users:
                if (
                    aff_user.id not in existing_user_ids
                    and (aff_user.email or "").strip().lower() not in synced_emails
                ):
                    user_recipients.append(aff_user)

    if not user_recipients and not affiliate_recipients:
        return Response(
            {"error": "No active recipients found."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        image_content = image.read() if image else None
        extension = Path(image.name).suffix if image else ""

        def save_notification_record(**kwargs):
            notification = Notification(
                sender=request.user,
                title=title,
                message=message,
                notification_type="announcement",
                target_audience=audience,
                **kwargs,
            )
            if image_content is not None:
                image_name = f"notification_{uuid.uuid4().hex}{extension}"
                notification.image.save(
                    image_name,
                    ContentFile(image_content),
                    save=False
                )
            notification.save()
            return notification

        with transaction.atomic():
            created_notifications = []

            for recipient in user_recipients:
                created_notifications.append(
                    save_notification_record(recipient=recipient)
                )

            for affiliate in affiliate_recipients:
                created_notifications.append(
                    save_notification_record(recipient_affiliate=affiliate)
                )

        _push_announcement_to_zaylope(
            request=request,
            title=title,
            message=message,
            audience=audience,
            affiliate_recipients=affiliate_recipients,
            user_recipients=user_recipients,
            created_notifications=created_notifications,
        )

        return Response(
            {
                "message": "Notification sent successfully.",
                "target_audience": audience,
                "recipients_count": len(created_notifications),
                "customers_count": len(user_recipients),
                "affiliates_count": len(affiliate_recipients),
            },
            status=status.HTTP_201_CREATED
        )

    except Exception:
        logger.exception("ZAYLO SEND NOTIFICATION FAILED")

        return Response(
            {"error": "Unable to send notification."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================
# ADMIN - SENT ANNOUNCEMENTS HISTORY
# =========================================

@api_view(["GET"])
def sent_announcements(request):
    is_admin = bool(
        request.user
        and request.user.is_authenticated
        and (request.user.is_staff or request.user.is_superuser)
    )
    if not is_admin and not _has_valid_affiliate_sync_key(request):
        return Response(
            {"detail": "Authentication credentials were not provided."},
            status=status.HTTP_401_UNAUTHORIZED,
        )

    announcements = Notification.objects.filter(
        notification_type="announcement"
    ).select_related(
        "recipient",
        "recipient__profile",
        "recipient_affiliate",
        "sender"
    ).order_by("-created_at")

    data = []

    for item in announcements:
        if item.recipient_affiliate_id:
            recipient_id = item.recipient_affiliate_id
            recipient_name = item.recipient_affiliate.full_name
            recipient_email = item.recipient_affiliate.email
            recipient_role = "zp-affiliate"
        elif item.recipient_id:
            try:
                profile = item.recipient.profile
            except UserProfile.DoesNotExist:
                profile = None
            recipient_id = item.recipient_id
            recipient_name = (
                item.recipient.get_full_name()
                or item.recipient.username
            )
            recipient_email = item.recipient.email
            recipient_role = (
                "zp-affiliate"
                if profile and profile.role == "affiliate"
                else "customer"
            )
        else:
            recipient_id = None
            recipient_name = item.target_audience
            recipient_email = ""
            recipient_role = item.target_audience

        data.append({
            "id": item.id,
            "title": item.title,
            "message": item.message,
            "recipient_id": recipient_id,
            "recipient_name": recipient_name,
            "recipient_email": recipient_email,
            "recipient_role": recipient_role,
            "target_audience": item.target_audience,
            "image": (
                request.build_absolute_uri(item.image.url)
                if item.image else None
            ),
            "is_read": item.is_read,
            "created_at": item.created_at,
        })

    return Response({
        "total": len(data),
        "announcements": data
    }, status=status.HTTP_200_OK)


@api_view(["DELETE"])
@permission_classes([IsAdminUser])
def delete_sent_announcement(request, notification_id):
    notification = Notification.objects.filter(
        id=notification_id,
        notification_type="announcement"
    ).first()

    if not notification:
        return Response(
            {"error": "Announcement not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    notification.delete()

    return Response(
        {"message": "Announcement deleted successfully."},
        status=status.HTTP_200_OK
    )


# =========================================
# UPDATE OWN NOTIFICATION - MARK READ/UNREAD
# =========================================

@api_view(["PATCH"])
@permission_classes([IsAuthenticated])
def update_notification(request, notification_id):
    notification = Notification.objects.filter(
        id=notification_id,
        recipient=request.user
    ).first()

    if not notification:
        return Response(
            {"error": "Notification not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if "is_read" not in request.data:
        return Response(
            {"error": "is_read field is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    notification.is_read = bool(request.data.get("is_read"))
    notification.save(update_fields=["is_read"])

    return Response(
        {
            "message": "Notification updated successfully.",
            "id": notification.id,
            "is_read": notification.is_read
        },
        status=status.HTTP_200_OK
    )


# =========================================
# DELETE OWN NOTIFICATION
# =========================================

@api_view(["DELETE"])
@permission_classes([IsAuthenticated])
def delete_notification(request, notification_id):
    notification = Notification.objects.filter(
        id=notification_id,
        recipient=request.user
    ).first()

    if not notification:
        return Response(
            {"error": "Notification not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    notification.delete()

    return Response(
        {"message": "Notification deleted successfully."},
        status=status.HTTP_200_OK
    )


# =========================================
# CHAT MESSAGES - TEXT AND IMAGE
# =========================================

@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def chat_messages(request, user_id):
    try:
        other_user = User.objects.get(
            id=user_id,
            is_active=True
        )
    except User.DoesNotExist:
        return Response(
            {"error": "User not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    # Only allow admin-to-user or user-to-admin conversations.
    if request.user.is_staff or request.user.is_superuser:
        if other_user.is_staff or other_user.is_superuser:
            return Response(
                {"error": "Admin-to-admin chat is not allowed."},
                status=status.HTTP_403_FORBIDDEN
            )
    else:
        if not (other_user.is_staff or other_user.is_superuser):
            return Response(
                {"error": "You can only chat with an admin."},
                status=status.HTTP_403_FORBIDDEN
            )

    if request.method == "GET":
        messages = ChatMessage.objects.filter(
            (
                Q(sender=request.user, receiver=other_user) |
                Q(sender=other_user, receiver=request.user)
            )
        ).select_related(
            "sender",
            "receiver"
        ).order_by("created_at")

        messages.filter(
            receiver=request.user,
            is_read=False
        ).update(is_read=True)

        data = []

        for item in messages:
            data.append({
                "id": item.id,
                "sender_id": item.sender_id,
                "receiver_id": item.receiver_id,
                "message": item.message,
                "image": (
                    request.build_absolute_uri(item.image.url)
                    if item.image else None
                ),
                "is_read": item.is_read,
                "created_at": item.created_at,
            })

        return Response(data, status=status.HTTP_200_OK)

    message = str(request.data.get("message", "")).strip()
    image = request.FILES.get("image")

    if not message and not image:
        return Response(
            {"error": "Please enter a message or select an image."},
            status=status.HTTP_400_BAD_REQUEST
        )

    image_error = valid_image(image, MAX_CHAT_IMAGE_SIZE)

    if image_error:
        return Response(
            {"error": image_error},
            status=status.HTTP_400_BAD_REQUEST
        )

    chat_message = ChatMessage.objects.create(
        sender=request.user,
        receiver=other_user,
        message=message,
        image=image
    )

    return Response({
        "id": chat_message.id,
        "sender_id": chat_message.sender_id,
        "receiver_id": chat_message.receiver_id,
        "message": chat_message.message,
        "image": (
            request.build_absolute_uri(chat_message.image.url)
            if chat_message.image else None
        ),
        "is_read": chat_message.is_read,
        "created_at": chat_message.created_at,
    }, status=status.HTTP_201_CREATED)


# =========================================
# CHAT USERS
# =========================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def chat_users(request):
    if request.user.is_staff or request.user.is_superuser:
        users = User.objects.filter(
            is_staff=False,
            is_superuser=False,
            is_active=True
        ).order_by("first_name", "username")

    else:
        messages = ChatMessage.objects.filter(
            Q(sender=request.user) | Q(receiver=request.user)
        )

        user_ids = set()

        for item in messages:
            user_ids.add(
                item.receiver_id
                if item.sender_id == request.user.id
                else item.sender_id
            )

        users = User.objects.filter(
            id__in=user_ids,
            is_staff=True,
            is_active=True
        )

    return Response([
        {
            "id": user.id,
            "username": user.username,
            "name": user.get_full_name() or user.username,
            "role": get_user_role(user)
        }
        for user in users
    ], status=status.HTTP_200_OK)


# =========================================
# GEMINI AI TRANSLATION
# =========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def translate_text(request):
    text = str(request.data.get("text", "")).strip()

    target_language = str(
        request.data.get("language", "")
    ).strip().lower()

    language_names = {
        "en": "English",
        "te": "Telugu",
        "hi": "Hindi"
    }

    if not text:
        return Response(
            {"error": "Text is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(text) > 5000:
        return Response(
            {"error": "Text must be under 5000 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if target_language not in language_names:
        return Response(
            {"error": "Unsupported language."},
            status=status.HTTP_400_BAD_REQUEST
        )

    api_key = settings.GEMINI_API_KEY

    if not api_key:
        return Response(
            {"error": "Gemini API key is not configured."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    prompt = (
        f"Translate the following text into "
        f"{language_names[target_language]}. "
        "Preserve the original meaning and formatting. "
        "Return only the translated text.\n\n"
        f"{text}"
    )

    url = (
        "https://generativelanguage.googleapis.com/"
        "v1beta/models/gemini-flash-latest:generateContent"
    )

    try:
        response = requests.post(
            url,
            headers={
                "Content-Type": "application/json",
                "X-goog-api-key": api_key
            },
            json={
                "contents": [
                    {
                        "parts": [
                            {"text": prompt}
                        ]
                    }
                ]
            },
            timeout=30
        )

        response.raise_for_status()

        result = response.json()

        translated_text = (
            result["candidates"][0]["content"]["parts"][0]["text"]
        ).strip()

        return Response({
            "original_text": text,
            "translated_text": translated_text,
            "language": target_language
        })

    except requests.exceptions.RequestException:
        logger.exception("GEMINI TRANSLATION REQUEST FAILED")

        return Response(
            {"error": "Unable to connect to Gemini API."},
            status=status.HTTP_502_BAD_GATEWAY
        )

    except (KeyError, IndexError, TypeError, ValueError):
        logger.exception("GEMINI INVALID RESPONSE")

        return Response(
            {"error": "Gemini returned an invalid response."},
            status=status.HTTP_502_BAD_GATEWAY
        )


# =========================================
# CUSTOMER - SUBMIT ENQUIRY
# =========================================

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_customer_enquiry(request):
    user = request.user

    if not user.is_active:
        return Response(
            {"error": "Your account is inactive."},
            status=status.HTTP_403_FORBIDDEN
        )

    enquiry_type = str(
        request.data.get("enquiry_type", "General Enquiry")
    ).strip()

    subject = str(
        request.data.get("subject", "")
    ).strip()

    message = str(
        request.data.get("message", "")
    ).strip()

    valid_types = [
        choice[0]
        for choice in CustomerEnquiry.ENQUIRY_TYPE_CHOICES
    ]

    if enquiry_type not in valid_types:
        return Response(
            {"error": "Please select a valid enquiry type."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not subject or not message:
        return Response(
            {"error": "Subject and message are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(subject) > 200 or len(message) > 5000:
        return Response(
            {"error": "Subject or message exceeds the allowed length."},
            status=status.HTTP_400_BAD_REQUEST
        )

    customer_name = (
        user.get_full_name().strip() or user.username
    )

    enquiry = CustomerEnquiry.objects.create(
        user=user,
        customer_name=customer_name,
        customer_email=user.email,
        enquiry_type=enquiry_type,
        subject=subject,
        message=message,
        status="Pending"
    )

    return Response(
        {
            "message": "Your enquiry has been submitted successfully.",
            "enquiry": {
                "id": enquiry.id,
                "customer_name": enquiry.customer_name,
                "customer_email": enquiry.customer_email,
                "enquiry_type": enquiry.enquiry_type,
                "subject": enquiry.subject,
                "message": enquiry.message,
                "status": enquiry.status,
                "admin_reply": enquiry.admin_reply,
                "created_at": enquiry.created_at,
            }
        },
        status=status.HTTP_201_CREATED
    )


# =========================================
# ADMIN - VIEW CUSTOMER ENQUIRIES
# =========================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_enquiries_list(request):
    enquiries = CustomerEnquiry.objects.select_related(
        "user"
    ).all()

    search_query = request.GET.get("search", "").strip()
    status_filter = request.GET.get("status", "").strip()

    if search_query:
        enquiries = enquiries.filter(
            Q(customer_name__icontains=search_query) |
            Q(customer_email__icontains=search_query) |
            Q(subject__icontains=search_query) |
            Q(message__icontains=search_query) |
            Q(enquiry_type__icontains=search_query)
        )

    valid_statuses = [
        choice[0]
        for choice in CustomerEnquiry.STATUS_CHOICES
    ]

    if status_filter:
        if status_filter not in valid_statuses:
            return Response(
                {"error": "Invalid enquiry status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        enquiries = enquiries.filter(status=status_filter)

    data = []

    for enquiry in enquiries:
        data.append({
            "id": enquiry.id,
            "user_id": enquiry.user_id,
            "customer_name": enquiry.customer_name,
            "customer_email": enquiry.customer_email,
            "enquiry_type": enquiry.enquiry_type,
            "subject": enquiry.subject,
            "message": enquiry.message,
            "status": enquiry.status,
            "admin_reply": enquiry.admin_reply,
            "created_at": enquiry.created_at,
            "updated_at": enquiry.updated_at,
        })

    return Response(
        {
            "total": len(data),
            "enquiries": data
        },
        status=status.HTTP_200_OK
    )


# =========================================
# ADMIN - UPDATE ENQUIRY AND NOTIFY CUSTOMER
# =========================================

@api_view(["PATCH"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_update_enquiry(request, enquiry_id):
    try:
        enquiry = CustomerEnquiry.objects.select_related("user").get(
            id=enquiry_id
        )

    except CustomerEnquiry.DoesNotExist:
        return Response(
            {"error": "Customer enquiry not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    reply_submitted = "admin_reply" in request.data

    new_reply = str(
        request.data.get("admin_reply", "")
    ).strip()

    if "status" in request.data:
        new_status = request.data.get("status")

        valid_statuses = [
            choice[0]
            for choice in CustomerEnquiry.STATUS_CHOICES
        ]

        if new_status not in valid_statuses:
            return Response(
                {"error": "Invalid enquiry status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        enquiry.status = new_status

    if reply_submitted:
        enquiry.admin_reply = new_reply

    enquiry.save()

    notification_created = False
    notification_id = None

    if reply_submitted and new_reply:
        notification = Notification.objects.create(
            recipient=enquiry.user,
            sender=request.user,
            title="Reply to Your Customer Enquiry",
            message=(
                f"Our support team has replied to your enquiry "
                f"'{enquiry.subject}'.\n\n"
                f"Admin Reply: {new_reply}"
            ),
            notification_type="system"
        )

        notification_created = True
        notification_id = notification.id

    return Response({
        "message": "Customer enquiry updated successfully.",
        "enquiry_id": enquiry.id,
        "admin_reply": enquiry.admin_reply,
        "reply_received": reply_submitted,
        "notification_created": notification_created,
        "notification_id": notification_id
    }, status=status.HTTP_200_OK)


# =========================================
# USER PROFILE (GET & DYNAMIC EDIT)
# =========================================

@api_view(["GET", "PATCH"])
@permission_classes([IsAuthenticated])
def user_profile(request):
    user = request.user

    profile = UserProfile.objects.filter(
        user=user
    ).first()

    # =========================================
    # GET USER PROFILE
    # =========================================

    if request.method == "GET":
        return Response({
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "role": get_user_role(user),
            "profile_image": get_profile_image_url(profile, request),
        }, status=status.HTTP_200_OK)

    # =========================================
    # PATCH - UPDATE USER PROFILE
    # =========================================

    data = request.data

    name = str(
        data.get("name", user.get_full_name() or user.username)
    ).strip()

    email = str(
        data.get("email", user.email)
    ).strip().lower()

    phone = str(
        data.get("phone", profile.phone if profile else "")
    ).strip()

    gender = str(
        data.get("gender", profile.gender if profile else "")
    ).strip()

    # =========================================
    # PROFILE IMAGE
    # =========================================

    uploaded_image = request.FILES.get("profile_image")

    if uploaded_image:
        image_error = valid_image(
            uploaded_image,
            MAX_NOTIFICATION_IMAGE_SIZE
        )

        if image_error:
            return Response(
                {"error": image_error},
                status=status.HTTP_400_BAD_REQUEST
            )

    # =========================================
    # VALIDATION
    # =========================================

    if not name or not email:
        return Response(
            {"error": "Name and email are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if phone and (len(phone) != 10 or not phone.isdigit()):
        return Response(
            {"error": "Enter a valid 10-digit phone number."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if User.objects.filter(
        email__iexact=email
    ).exclude(id=user.id).exists():
        return Response(
            {"error": "This email is already registered to another account."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    profile_role = profile.role if profile else get_user_role(user)

    if phone and UserProfile.objects.filter(
        phone=phone,
        role=profile_role,
    ).exclude(user=user).exists():
        return Response(
            {"error": "This phone number is already registered to another account."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    valid_genders = [
        choice[0] for choice in UserProfile.GENDER_CHOICES
    ] + [""]

    if gender not in valid_genders:
        gender = profile.gender if profile else ""

    # =========================================
    # UPDATE USER DETAILS
    # =========================================

    parts = name.split()

    user.first_name = parts[0]
    user.last_name = " ".join(parts[1:])
    user.email = email
    user.username = email

    # =========================================
    # SAVE USER AND PROFILE
    # =========================================

    with transaction.atomic():

        user.save(
            update_fields=[
                "first_name",
                "last_name",
                "email",
                "username"
            ]
        )

        if profile:

            if phone:
                profile.phone = phone

            profile.gender = gender

            if uploaded_image:
                profile.profile_image = uploaded_image

            update_fields = [
                "gender",
                "updated_at"
            ]

            if phone:
                update_fields.append("phone")

            if uploaded_image:
                update_fields.append("profile_image")

            profile.save(update_fields=update_fields)

        else:

            profile = UserProfile.objects.create(
                user=user,
                phone=phone,
                gender=gender,
                role=get_user_role(user),
                profile_image=uploaded_image if uploaded_image else None,
            )

    # =========================================
    # RESPONSE
    # =========================================

    return Response({
        "message": "Account details updated successfully.",
        "user": {
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "role": get_user_role(user),
            "profile_image": get_profile_image_url(profile, request),
        },
    }, status=status.HTTP_200_OK)


# =========================================
# FORGOT PASSWORD & RESET PASSWORD
# EMAIL OTP ONLY
# =========================================

RESET_OTP_TIMEOUT = 600
RESET_OTP_MAX_ATTEMPTS = 5
RESET_OTP_LOCK_TIMEOUT = 600


def _get_reset_otp_hash(email, otp):
    """
    Store OTP as a hash instead of plain text.
    """
    secret = str(settings.SECRET_KEY).encode("utf-8")
    value = f"{email}:{otp}".encode("utf-8")

    return hmac.new(
        secret,
        value,
        hashlib.sha256
    ).hexdigest()


def _reset_password_cache_keys(email):
    return {
        "otp": f"zaylo_reset_otp:{email}",
        "attempts": f"zaylo_reset_otp_attempts:{email}",
        "lock": f"zaylo_reset_otp_lock:{email}",
        "processing": f"zaylo_reset_otp_processing:{email}",
    }


def _generic_reset_message():
    return (
        "If an active account exists with this email, "
        "a password reset OTP will be sent."
    )




@api_view(["POST"])
@permission_classes([])
def forgot_password(request):
    email = str(request.data.get("email", "")).strip().lower()

    if not email:
        return Response(
            {"error": "Please enter your registered email address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"error": "Enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    keys = _reset_password_cache_keys(email)

    if cache.get(keys["lock"]):
        return Response(
            {"error": "Too many incorrect OTP attempts. Please try again after 10 minutes."},
            status=status.HTTP_429_TOO_MANY_REQUESTS
        )

    user = User.objects.filter(
        email__iexact=email,
        is_active=True
    ).first()

    if not user:
        return Response(
            {"message": _generic_reset_message()},
            status=status.HTTP_200_OK
        )

    if cache.get(keys["processing"]):
        return Response(
            {"error": "A password reset is currently being processed. Please try again shortly."},
            status=status.HTTP_429_TOO_MANY_REQUESTS
        )

    # ==========================================
    # BREVO API CONFIGURATION
    # ==========================================

    brevo_api_key = getattr(settings, "BREVO_API_KEY", "").strip()
    sender_email = getattr(settings, "BREVO_SENDER_EMAIL", "").strip()
    sender_name = getattr(settings, "BREVO_SENDER_NAME", "ZAYLO").strip()

    if not brevo_api_key or not sender_email:
        logger.error("BREVO CONFIGURATION MISSING")
        return Response(
            {"error": "Email service is not configured. Please try again later."},
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    # ==========================================
    # GENERATE OTP
    # ==========================================

    otp = f"{secrets.randbelow(900000) + 100000}"

    subject = "ZAYLO Password Reset OTP"

    message = (
        f"Hello {user.first_name or 'Customer'},\n\n"
        f"Your ZAYLO password reset OTP is: {otp}\n\n"
        "This OTP is valid for 10 minutes.\n"
        "You can use this OTP only once.\n"
        "Do not share this OTP with anyone.\n\n"
        "If you did not request a password reset, "
        "please ignore this email.\n\n"
        "Regards,\n"
        "ZAYLO Team"
    )

    # ==========================================
    # SEND EMAIL THROUGH BREVO API
    # ==========================================

    try:
        brevo_response = requests.post(
            "https://api.brevo.com/v3/smtp/email",
            headers={
                "api-key": brevo_api_key,
                "accept": "application/json",
                "content-type": "application/json",
            },
            json={
                "sender": {
                    "name": sender_name,
                    "email": sender_email,
                },
                "to": [
                    {
                        "email": email,
                        "name": (
                            user.get_full_name()
                            or user.first_name
                            or "Customer"
                        ),
                    }
                ],
                "subject": subject,
                "textContent": message,
            },
            timeout=20,
        )

        brevo_response.raise_for_status()

        logger.info(
            "ZAYLO OTP EMAIL ACCEPTED BY BREVO | email=%s",
            email
        )

    except requests.exceptions.RequestException:
        logger.exception(
            "ZAYLO BREVO EMAIL FAILED | recipient=%s",
            email
        )

        return Response(
            {
                "error": "Unable to send OTP email right now. Please try again later."
            },
            status=status.HTTP_503_SERVICE_UNAVAILABLE
        )

    # ==========================================
    # SAVE OTP AFTER BREVO ACCEPTS EMAIL
    # ==========================================

    otp_hash = _get_reset_otp_hash(email, otp)

    cache.set(
        keys["otp"],
        otp_hash,
        timeout=RESET_OTP_TIMEOUT
    )

    cache.set(
        keys["attempts"],
        0,
        timeout=RESET_OTP_TIMEOUT
    )

    return Response(
        {
            "message": _generic_reset_message(),
            "otp_expiry_seconds": RESET_OTP_TIMEOUT
        },
        status=status.HTTP_200_OK
    )


@api_view(["POST"])
@permission_classes([])
def reset_password(request):

    email = str(
        request.data.get("email", "")
    ).strip().lower()

    otp = str(
        request.data.get("otp", "")
    ).strip()

    new_password = request.data.get("new_password", "")

    if not email or not otp or not new_password:
        return Response(
            {
                "error": (
                    "Email, OTP and new password are required."
                )
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        validate_email(email)
    except ValidationError:
        return Response(
            {"error": "Enter a valid email address."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not otp.isdigit() or len(otp) != 6:
        return Response(
            {"error": "Enter a valid 6-digit OTP."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(new_password, str):
        return Response(
            {"error": "Enter a valid new password."},
            status=status.HTTP_400_BAD_REQUEST
        )

    keys = _reset_password_cache_keys(email)

    # Check temporary lock.
    if cache.get(keys["lock"]):
        return Response(
            {
                "error": (
                    "Too many incorrect OTP attempts. "
                    "Please request a new OTP after 10 minutes."
                )
            },
            status=status.HTTP_429_TOO_MANY_REQUESTS
        )

    user = User.objects.filter(
        email__iexact=email,
        is_active=True
    ).first()

    if not user:
        return Response(
            {"error": "Invalid or expired OTP."},
            status=status.HTTP_400_BAD_REQUEST
        )

    stored_hash = cache.get(keys["otp"])

    if not stored_hash:
        return Response(
            {
                "error": (
                    "OTP has expired or was not requested. "
                    "Please request a new OTP."
                )
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    submitted_hash = _get_reset_otp_hash(email, otp)

    # Verify OTP securely.
    if not hmac.compare_digest(
        str(stored_hash),
        submitted_hash
    ):

        # Initialize counter if it does not exist.
        cache.add(
            keys["attempts"],
            0,
            timeout=RESET_OTP_TIMEOUT
        )

        try:
            attempts = cache.incr(keys["attempts"])

        except ValueError:
            cache.set(
                keys["attempts"],
                1,
                timeout=RESET_OTP_TIMEOUT
            )
            attempts = 1

        if attempts >= RESET_OTP_MAX_ATTEMPTS:

            cache.delete(keys["otp"])
            cache.delete(keys["attempts"])

            cache.set(
                keys["lock"],
                True,
                timeout=RESET_OTP_LOCK_TIMEOUT
            )

            return Response(
                {
                    "error": (
                        "Maximum OTP attempts exceeded. "
                        "Please try again after 10 minutes."
                    )
                },
                status=status.HTTP_429_TOO_MANY_REQUESTS
            )

        return Response(
            {
                "error": "Incorrect OTP.",
                "remaining_attempts": (
                    RESET_OTP_MAX_ATTEMPTS - attempts
                )
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    # Prevent simultaneous requests from reusing the same OTP.
    processing_started = cache.add(
        keys["processing"],
        True,
        timeout=60
    )

    if not processing_started:
        return Response(
            {
                "error": (
                    "Password reset is already being processed. "
                    "Please try again shortly."
                )
            },
            status=status.HTTP_409_CONFLICT
        )

    try:
        # Recheck OTP after acquiring processing lock.
        latest_hash = cache.get(keys["otp"])

        if (
            not latest_hash
            or not hmac.compare_digest(
                str(latest_hash),
                submitted_hash
            )
        ):
            return Response(
                {"error": "Invalid or expired OTP."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Validate new password using Django validators.
        try:
            validate_password(
                new_password,
                user=user
            )

        except ValidationError as error:
            return Response(
                {
                    "error": " ".join(error.messages)
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update password.
        user.set_password(new_password)
        user.save(update_fields=["password"])

        # OTP becomes invalid immediately after success.
        cache.delete(keys["otp"])
        cache.delete(keys["attempts"])
        cache.delete(keys["lock"])

        return Response(
            {
                "message": (
                    "Password reset successfully. "
                    "You can now log in using your new password."
                )
            },
            status=status.HTTP_200_OK
        )

    except Exception:
        logger.exception(
            "ZAYLO PASSWORD RESET FAILED | email=%s",
            email
        )

        return Response(
            {
                "error": (
                    "Unable to reset password right now. "
                    "Please try again."
                )
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    finally:
        cache.delete(keys["processing"])


# =========================================
# ORDERS & SHIPMENT PROCESSING
# =========================================

DISPATCHED_SHIPMENT_STATUSES = {
    "Dispatched",
    "Shipped",
    "Out for Delivery",
    "Delivered",
}


def _resolve_zaylope_registration_endpoint(path_suffix):
    export_url = (
        getattr(settings, "ZAYLOPE_AFFILIATE_API_URL", "") or ""
    ).strip()
    if not export_url:
        return ""

    parsed = urlparse(export_url)
    if not parsed.scheme or not parsed.netloc:
        return ""

    return f"{parsed.scheme}://{parsed.netloc}/api/v1/registrations/{path_suffix.lstrip('/')}"


def _resolve_zaylope_commission_credit_url():
    explicit = (
        getattr(settings, "ZAYLOPE_COMMISSION_CREDIT_URL", "") or ""
    ).strip()
    if explicit:
        return explicit

    return _resolve_zaylope_registration_endpoint("affiliate/commissions/credit/")


STATIC_ECOMMERCE_COUPONS = {
    "ZAYLO10": {"code": "ZAYLO10", "type": "percent", "value": 10, "minOrder": 0, "label": "10% OFF on any order"},
    "SAVE20": {"code": "SAVE20", "type": "percent", "value": 20, "minOrder": 999, "label": "20% OFF on orders ₹999+"},
    "FLAT150": {"code": "FLAT150", "type": "flat", "value": 150, "minOrder": 500, "label": "₹150 OFF on orders ₹500+"},
    "WELCOME50": {"code": "WELCOME50", "type": "flat", "value": 50, "minOrder": 0, "label": "₹50 OFF welcome discount"},
}


def _redeem_zaylope_coupon(coupon_code, order_number, subtotal, discount_amount):
    redeem_url = (
        getattr(settings, "ZAYLOPE_COUPON_REDEEM_URL", "") or ""
    ).strip() or _resolve_zaylope_registration_endpoint("coupons/redeem/")
    api_key = (
        getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or ""
    ).strip()
    if not redeem_url or not api_key:
        return {
            "ok": False,
            "status_code": status.HTTP_503_SERVICE_UNAVAILABLE,
            "message": "ZayloPe coupon redemption is not configured.",
        }

    try:
        response = requests.post(
            redeem_url,
            json={
                "coupon_code": coupon_code,
                "order_number": order_number,
                "subtotal": f"{Decimal(str(subtotal or 0)):.2f}",
                "discount_amount": f"{Decimal(str(discount_amount or 0)):.2f}",
            },
            headers={
                "X-ZayloPe-Affiliate-Key": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            timeout=12,
        )
        resp_data = response.json() if response.content else {}
    except Exception:
        return {
            "ok": False,
            "status_code": status.HTTP_502_BAD_GATEWAY,
            "message": "Unable to verify coupon redemption with ZayloPe.",
        }

    if response.status_code in (200, 201) and resp_data.get("success"):
        return {"ok": True, "data": resp_data}

    return {
        "ok": False,
        "status_code": status.HTTP_400_BAD_REQUEST if response.status_code < 500 else status.HTTP_502_BAD_GATEWAY,
        "message": resp_data.get("message") or resp_data.get("error") or "Invalid or expired ZayloPe coupon.",
    }


def _calculate_order_affiliate_commission(items):
    if not isinstance(items, list) or not items:
        return Decimal("0.00")

    raw_ids = []
    numeric_ids = []
    for item in items:
        if not isinstance(item, dict):
            continue
        pid = str(item.get("product_id") or "").strip()
        if pid:
            raw_ids.append(pid)
            if pid.isdigit():
                numeric_ids.append(int(pid))

    products_by_pid = {
        str(p.product_id): p
        for p in Product.objects.filter(product_id__in=raw_ids)
    }
    products_by_pk = (
        {
            str(p.pk): p
            for p in Product.objects.filter(pk__in=numeric_ids)
        }
        if numeric_ids else {}
    )

    total_commission = Decimal("0.00")
    for item in items:
        if not isinstance(item, dict):
            continue
        pid = str(item.get("product_id") or "").strip()
        product = products_by_pid.get(pid) or products_by_pk.get(pid)
        if not product or not product.affiliate_enabled:
            continue

        commission_val = Decimal(str(product.commission_value or 0))
        if commission_val <= Decimal("0.00"):
            continue

        try:
            qty = max(1, int(item.get("quantity") or 1))
        except (TypeError, ValueError):
            qty = 1

        if product.commission_type == "Fixed":
            item_commission = commission_val * Decimal(qty)
        else:
            raw_price = item.get("price")
            try:
                item_price = (
                    Decimal(str(raw_price))
                    if raw_price not in (None, "")
                    else Decimal(str(product.selling_price or 0))
                )
            except (InvalidOperation, TypeError, ValueError):
                item_price = Decimal(str(product.selling_price or 0))

            selling_price = Decimal(str(product.selling_price or 0))
            if item_price <= Decimal("0.00") or (
                selling_price > Decimal("0.00") and item_price > selling_price
            ):
                unit_price = selling_price
            else:
                unit_price = item_price

            item_commission = (
                unit_price * Decimal(qty) * commission_val / Decimal("100")
            )

        total_commission += item_commission

    return total_commission.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)


def _credit_affiliate_commission_in_zaylope(order):
    if not order or order.affiliate_commission_credited:
        return {"attempted": False, "credited": bool(order and order.affiliate_commission_credited)}

    if (
        order.shipment_status not in DISPATCHED_SHIPMENT_STATUSES
        or order.payment_status != "Paid"
    ):
        return {"attempted": False, "credited": False}

    amount = Decimal(str(order.affiliate_commission_amount or 0))
    if amount <= Decimal("0.00"):
        return {"attempted": False, "credited": False}

    if not (
        order.affiliate_membership_id
        or order.affiliate_link_token
        or order.affiliate_ref
    ):
        return {"attempted": False, "credited": False}

    credit_url = _resolve_zaylope_commission_credit_url()
    api_key = (
        getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or ""
    ).strip()
    if not credit_url or not api_key:
        logger.warning(
            "Skipping ZayloPe commission credit for %s: URL or API key not configured.",
            order.order_number,
        )
        return {
            "attempted": False,
            "credited": False,
            "error": "ZayloPe commission sync is not configured.",
        }

    payload = {
        "order_number": order.order_number,
        "order_id": order.id,
        "membership_id": order.affiliate_membership_id,
        "unique_id": order.affiliate_link_token or order.affiliate_ref,
        "ref": order.affiliate_ref or order.affiliate_link_token,
        "commission_amount": f"{amount:.2f}",
        "items": order.items or [],
    }

    try:
        response = requests.post(
            credit_url,
            json=payload,
            headers={
                "X-ZayloPe-Affiliate-Key": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            timeout=12,
        )
        resp_data = response.json() if response.content else {}
    except Exception as exc:
        logger.warning(     
            "Unable to credit ZayloPe commission for order %s: %s",
            order.order_number,
            exc,
        )
        return {
            "attempted": True,
            "credited": False,
            "error": "Unable to reach ZayloPe commission endpoint.",
        }

    if response.status_code in (200, 201) and resp_data.get("success"):
        now = timezone.now()
        Order.objects.filter(
            pk=order.pk,
            affiliate_commission_credited=False,
        ).update(
            affiliate_commission_credited=True,
            affiliate_commission_credited_at=now,
        )
        order.affiliate_commission_credited = True
        order.affiliate_commission_credited_at = now
        return {
            "attempted": True,
            "credited": True,
            "duplicate": bool(resp_data.get("duplicate")),
            "amount": resp_data.get("amount", f"{amount:.2f}"),
        }

    err_msg = (
        resp_data.get("message")
        or resp_data.get("error")
        or f"ZayloPe commission endpoint returned HTTP {response.status_code}."
    )
    logger.warning(
        "ZayloPe commission credit failed for order %s: %s",
        order.order_number,
        err_msg,
    )
    return {
        "attempted": True,
        "credited": False,
        "error": err_msg,
    }


def serialize_order(order):
    return {
        "id": order.id,
        "order_number": order.order_number,
        "user_id": order.user_id,
        "customer_account_name": (
            order.user.get_full_name() or order.user.username
        ),
        "customer_account_email": order.user.email,
        "order_for": order.order_for,
        "recipient_name": order.recipient_name,
        "recipient_email": order.recipient_email,
        "recipient_phone": order.recipient_phone,
        "alternate_phone": order.alternate_phone,
        "delivery_address": order.delivery_address,
        "items": order.items or [],
        "subtotal": float(order.subtotal),
        "coupon_code": order.coupon_code,
        "discount_amount": float(order.discount_amount),
        "shipping_fee": float(order.shipping_fee),
        "total_amount": float(order.total_amount),
        "payment_method": order.payment_method,
        "razorpay_order_id": order.razorpay_order_id,
        "razorpay_payment_id": order.razorpay_payment_id,
        "payment_status": order.payment_status,
        "shipment_status": order.shipment_status,
        "courier_name": order.courier_name,
        "tracking_number": order.tracking_number,
        "estimated_delivery": order.estimated_delivery,
        "shipment_notes": order.shipment_notes,
        "affiliate_membership_id": order.affiliate_membership_id,
        "affiliate_link_token": order.affiliate_link_token,
        "affiliate_ref": order.affiliate_ref,
        "affiliate_commission_amount": float(order.affiliate_commission_amount or 0),
        "affiliate_commission_credited": bool(order.affiliate_commission_credited),
        "affiliate_commission_credited_at": order.affiliate_commission_credited_at,
        "created_at": order.created_at,
        "updated_at": order.updated_at,
    }


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def razorpay_config(request):
    key_id = os.getenv(
        "RAZORPAY_KEY_ID",
        "rzp_test_U4J3AxNl1vLyC8"
    ).strip()

    key_secret = os.getenv(
        "RAZORPAY_KEY_SECRET",
        ""
    ).strip()

    if request.method == "GET":
        return Response({
            "razorpay_key_id": key_id,
            "test_mode": key_id.startswith("rzp_test_"),
        }, status=status.HTTP_200_OK)

    try:
        amount_inr = Decimal(
            str(request.data.get("amount", "0") or "0")
        )

        amount_paise = int(amount_inr * 100)

    except Exception:
        return Response(
            {"error": "Invalid order amount."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if amount_paise <= 0:
        return Response(
            {"error": "Valid order amount is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    razorpay_order_id = ""
    real_razorpay_order = False

    if key_id and key_secret:
        try:
            rp_resp = requests.post(
                "https://api.razorpay.com/v1/orders",
                auth=(key_id, key_secret),
                json={
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": f"zaylo_{uuid.uuid4().hex[:10]}",
                },
                timeout=15,
            )

            rp_data = rp_resp.json() if rp_resp.content else {}

            if not rp_resp.ok:
                err_desc = (
                    rp_data.get("error", {}).get("description")
                    or (
                        "Razorpay authentication failed. "
                        "Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
                    )
                )

                return Response(
                    {"error": err_desc},
                    status=rp_resp.status_code,
                )

            razorpay_order_id = rp_data.get("id", "")
            real_razorpay_order = bool(razorpay_order_id)

        except requests.exceptions.RequestException:
            logger.exception("RAZORPAY CONNECTION FAILED")

            return Response(
                {"error": "Unable to connect to Razorpay."},
                status=status.HTTP_502_BAD_GATEWAY,
            )

    return Response({
        "razorpay_key_id": key_id,
        "razorpay_order_id": razorpay_order_id,
        "real_razorpay_order": real_razorpay_order,
        "amount": amount_paise,
        "currency": "INR",
    }, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def validate_coupon(request):
    code = str(
        request.data.get("coupon_code") or request.data.get("code") or ""
    ).strip().upper()
    if not code:
        return Response(
            {"valid": False, "discount": 0, "message": "Please enter a coupon code."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        subtotal = Decimal(str(request.data.get("subtotal", 0) or 0))
    except (InvalidOperation, TypeError, ValueError):
        subtotal = Decimal("0")

    static_coupon = STATIC_ECOMMERCE_COUPONS.get(code)
    if static_coupon:
        if subtotal < Decimal(str(static_coupon["minOrder"])):
            return Response(
                {
                    "valid": False,
                    "discount": 0,
                    "message": f"Minimum order of ₹{static_coupon['minOrder']} required for {code}.",
                },
                status=status.HTTP_400_BAD_REQUEST,
            )
        if static_coupon["type"] == "percent":
            discount = int(
                (subtotal * Decimal(str(static_coupon["value"])) / Decimal("100")).quantize(
                    Decimal("1"), rounding=ROUND_HALF_UP
                )
            )
        else:
            discount = int(min(subtotal, Decimal(str(static_coupon["value"]))))
        return Response(
            {
                "valid": True,
                "coupon": {**static_coupon, "source": "store"},
                "discount": discount,
                "message": f"{code} applied! You saved ₹{discount:,}.",
            },
            status=status.HTTP_200_OK,
        )

    validate_url = (
        getattr(settings, "ZAYLOPE_COUPON_VALIDATE_URL", "") or ""
    ).strip() or _resolve_zaylope_registration_endpoint("coupons/validate/")
    api_key = (
        getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or ""
    ).strip()

    if not validate_url or not api_key:
        return Response(
            {"valid": False, "discount": 0, "message": "Invalid coupon code."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        zp_resp = requests.post(
            validate_url,
            json={"coupon_code": code},
            headers={
                "X-ZayloPe-Affiliate-Key": api_key,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            timeout=12,
        )
        zp_data = zp_resp.json() if zp_resp.content else {}
    except Exception:
        return Response(
            {
                "valid": False,
                "discount": 0,
                "message": "Unable to validate ZayloPe coupon right now.",
            },
            status=status.HTTP_502_BAD_GATEWAY,
        )

    if zp_resp.status_code == 200 and zp_data.get("valid"):
        discount_pct = int(zp_data.get("discount_percent") or 15)
        discount = int(
            (subtotal * Decimal(str(discount_pct)) / Decimal("100")).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
        )
        return Response(
            {
                "valid": True,
                "coupon": {
                    "code": zp_data.get("coupon_code", code),
                    "type": "percent",
                    "value": discount_pct,
                    "minOrder": 0,
                    "source": "zaylope",
                    "label": f"{discount_pct}% OFF ZayloPe Coupon",
                },
                "discount": discount,
                "message": (
                    f"{zp_data.get('coupon_code', code)} applied! "
                    f"You saved ₹{discount:,} ({discount_pct}% OFF)."
                ),
            },
            status=status.HTTP_200_OK,
        )

    return Response(
        {
            "valid": False,
            "discount": 0,
            "expired": bool(zp_data.get("expired")),
            "message": zp_data.get("message") or "Invalid coupon code.",
        },
        status=status.HTTP_400_BAD_REQUEST,
    )


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def user_orders(request):
    if request.method == "GET":
        orders = Order.objects.filter(
            user=request.user
        ).select_related("user")

        return Response({
            "total": orders.count(),
            "orders": [serialize_order(o) for o in orders],
        }, status=status.HTTP_200_OK)

    data = request.data

    order_for = str(
        data.get("order_for", "myself")
    ).strip().lower()

    if order_for not in ("myself", "someone_else"):
        order_for = "myself"

    recipient_name = str(
        data.get("recipient_name", "")
    ).strip()

    recipient_email = str(
        data.get("recipient_email", "")
    ).strip()

    recipient_phone = str(
        data.get("recipient_phone", "")
    ).strip()

    alternate_phone = str(
        data.get("alternate_phone", "")
    ).strip()

    delivery_address = str(
        data.get("delivery_address", "")
    ).strip()

    items = data.get("items", [])

    if not recipient_name or not recipient_phone or not delivery_address:
        return Response(
            {
                "error": (
                    "Recipient name, phone number, and "
                    "delivery address are required."
                )
            },
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(items, list) or len(items) == 0:
        return Response(
            {"error": "At least one product item is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    razorpay_order_id = str(
        data.get("razorpay_order_id", "")
    ).strip()

    razorpay_payment_id = str(
        data.get("razorpay_payment_id", "")
    ).strip()

    razorpay_signature = str(
        data.get("razorpay_signature", "")
    ).strip()

    key_secret = os.getenv(
        "RAZORPAY_KEY_SECRET",
        ""
    ).strip()

    if (
        razorpay_order_id
        and razorpay_payment_id
        and razorpay_signature
        and key_secret
    ):
        expected_signature = hmac.new(
            key_secret.encode("utf-8"),
            (
                f"{razorpay_order_id}|{razorpay_payment_id}"
            ).encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        if not hmac.compare_digest(
            expected_signature,
            razorpay_signature
        ):
            return Response(
                {"error": "Razorpay payment signature verification failed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    order_number = (
        f"ZYL-{timezone.now().strftime('%Y%m%d')}-"
        f"{uuid.uuid4().hex[:6].upper()}"
    )

    coupon_code = str(
        data.get("coupon_code", "")
    ).strip().upper()
    coupon_source = str(
        data.get("coupon_source", "")
    ).strip().lower()
    subtotal_dec = Decimal(str(data.get("subtotal", 0) or 0))
    discount_dec = Decimal(str(data.get("discount_amount", 0) or 0))
    shipping_dec = Decimal(str(data.get("shipping_fee", 0) or 0))
    total_dec = Decimal(str(data.get("total_amount", 0) or 0))
    payment_status_val = str(
        data.get("payment_status", "Paid")
    )

    zaylope_redemption = None
    is_zaylope_coupon = bool(
        coupon_code
        and (
            coupon_code.startswith("ZP-")
            or coupon_source == "zaylope"
            or (
                coupon_code not in STATIC_ECOMMERCE_COUPONS
                and bool(_resolve_zaylope_registration_endpoint("coupons/redeem/"))
            )
        )
    )
    if is_zaylope_coupon and payment_status_val == "Paid":
        if discount_dec <= Decimal("0") and subtotal_dec > Decimal("0"):
            discount_dec = (subtotal_dec * Decimal("0.15")).quantize(
                Decimal("1"), rounding=ROUND_HALF_UP
            )
            discounted_sub = max(Decimal("0"), subtotal_dec - discount_dec)
            total_dec = discounted_sub + shipping_dec
        zaylope_redemption = _redeem_zaylope_coupon(
            coupon_code=coupon_code,
            order_number=order_number,
            subtotal=subtotal_dec,
            discount_amount=discount_dec,
        )
        if not zaylope_redemption.get("ok"):
            return Response(
                {
                    "error": zaylope_redemption.get(
                        "message", "Invalid or expired ZayloPe coupon."
                    )
                },
                status=zaylope_redemption.get(
                    "status_code", status.HTTP_400_BAD_REQUEST
                ),
            )

    aff_membership_id = str(
        data.get("affiliate_membership_id") or data.get("aff_member") or ""
    ).strip().upper()[:40]
    aff_link_token = str(
        data.get("affiliate_link_token") or data.get("aff_token") or ""
    ).strip()[:60]
    aff_ref = str(
        data.get("affiliate_ref") or data.get("ref") or aff_link_token or ""
    ).strip()[:60]
    has_affiliate_referral = bool(
        aff_membership_id or aff_link_token or aff_ref
    )
    commission_amount = (
        _calculate_order_affiliate_commission(items)
        if has_affiliate_referral
        else Decimal("0.00")
    )

    order = Order.objects.create(
        user=request.user,
        order_number=order_number,
        order_for=order_for,
        recipient_name=recipient_name,
        recipient_email=recipient_email or request.user.email,
        recipient_phone=recipient_phone,
        alternate_phone=alternate_phone,
        delivery_address=delivery_address,
        items=items,
        subtotal=subtotal_dec,
        coupon_code=coupon_code,
        discount_amount=discount_dec,
        shipping_fee=shipping_dec,
        total_amount=total_dec,
        payment_method=str(
            data.get("payment_method", "Razorpay Test")
        ),
        razorpay_order_id=str(
            data.get("razorpay_order_id", "")
        ),
        razorpay_payment_id=str(
            data.get("razorpay_payment_id", "")
        ),
        payment_status=payment_status_val,
        shipment_status="Order Placed",
        affiliate_membership_id=aff_membership_id,
        affiliate_link_token=aff_link_token,
        affiliate_ref=aff_ref,
        affiliate_commission_amount=commission_amount,
    )

    admin_users = User.objects.filter(
        is_staff=True,
        is_active=True
    )

    Notification.objects.bulk_create([
        Notification(
            recipient=admin,
            sender=request.user,
            title=f"New Order {order.order_number}",
            message=(
                f"{recipient_name} placed an order of "
                f"₹{order.total_amount} ({len(items)} item(s))."
            ),
            notification_type="order",
        )
        for admin in admin_users
    ])

    return Response({
        "message": "Order placed successfully.",
        "order": serialize_order(order),
    }, status=status.HTTP_201_CREATED)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_orders_list(request):
    orders = Order.objects.select_related("user").all()

    return Response({
        "total": orders.count(),
        "orders": [serialize_order(o) for o in orders],
    }, status=status.HTTP_200_OK)


@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def admin_update_order(request, order_id):
    order = Order.objects.select_related("user").filter(
        id=order_id
    ).first()

    if not order:
        return Response(
            {"error": "Order not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    valid_statuses = [
        choice[0]
        for choice in Order.SHIPMENT_STATUS_CHOICES
    ]

    if "shipment_status" in request.data:
        new_status = str(
            request.data.get("shipment_status", "")
        ).strip()

        if new_status not in valid_statuses:
            return Response(
                {"error": "Invalid shipment status."},
                status=status.HTTP_400_BAD_REQUEST
            )

        order.shipment_status = new_status

    if "courier_name" in request.data:
        order.courier_name = str(
            request.data.get("courier_name", "")
        ).strip()

    if "tracking_number" in request.data:
        order.tracking_number = str(
            request.data.get("tracking_number", "")
        ).strip()

    if "estimated_delivery" in request.data:
        order.estimated_delivery = str(
            request.data.get("estimated_delivery", "")
        ).strip()

    if "shipment_notes" in request.data:
        order.shipment_notes = str(
            request.data.get("shipment_notes", "")
        ).strip()

    order.save()

    commission_sync = _credit_affiliate_commission_in_zaylope(order)

    Notification.objects.create(
        recipient=order.user,
        sender=request.user,
        title=(
            f"Order {order.order_number} Update: "
            f"{order.shipment_status}"
        ),
        message=(
            f"Your order {order.order_number} is now "
            f"'{order.shipment_status}'."
            + (
                f" Courier: {order.courier_name}."
                if order.courier_name else ""
            )
            + (
                f" Tracking ID: {order.tracking_number}."
                if order.tracking_number else ""
            )
        ),
        notification_type="order",
    )

    return Response({
        "message": "Shipment details updated successfully.",
        "order": serialize_order(order),
        "commission_sync": commission_sync,
    }, status=status.HTTP_200_OK)
