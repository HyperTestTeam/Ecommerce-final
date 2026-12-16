import os
import hmac
import hashlib
import secrets
from datetime import timezone as dt_timezone
from decimal import Decimal
import requests
from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail
from django.utils import timezone
import json
import uuid
import traceback
from pathlib import Path

from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.db import IntegrityError, OperationalError, connection, transaction
from django.db.models import Q

from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    UserProfile,
    LanguagePreference,
    Notification,
    ChatMessage,
    CustomerEnquiry,
    Order,
)


SUPPORTED_LANGUAGES = ["en", "te", "hi"]
SUPPORTED_ROLES = ["customer", "affiliate", "seller"]
MAX_NOTIFICATION_IMAGE_SIZE = 5 * 1024 * 1024
MAX_CHAT_IMAGE_SIZE = 5 * 1024 * 1024


# =========================================
# HELPERS
# =========================================

def get_user_role(user):
    if user.is_staff or user.is_superuser:
        return "admin"

    profile = UserProfile.objects.filter(user=user).first()

    return profile.role if profile else "customer"


def create_user_profile_safe(user, phone, gender="", role="customer"):
    """Create a UserProfile, auto-filling any legacy NOT NULL MySQL columns without defaults."""
    try:
        with transaction.atomic():
            return UserProfile.objects.create(
                user=user,
                phone=phone,
                gender=gender,
                role=role,
            )
    except OperationalError as exc:
        if "1364" not in str(exc) and "doesn't have a default value" not in str(exc):
            raise

    table_name = UserProfile._meta.db_table
    now_utc = timezone.now().astimezone(dt_timezone.utc).replace(tzinfo=None)
    known_values = {
        "user_id": user.id,
        "phone": phone,
        "gender": gender,
        "role": role,
        "created_at": now_utc,
        "updated_at": now_utc,
    }

    with connection.cursor() as cursor:
        quoted_table = connection.ops.quote_name(table_name)
        cursor.execute(f"SHOW COLUMNS FROM {quoted_table}")
        columns_info = cursor.fetchall()

        insert_cols = []
        insert_vals = []
        for col_name, col_type, is_null, _key, default_val, extra in columns_info:
            if extra and "auto_increment" in extra.lower():
                continue
            if col_name in known_values:
                insert_cols.append(connection.ops.quote_name(col_name))
                insert_vals.append(known_values[col_name])
            elif str(is_null).upper() == "NO" and default_val is None:
                lower_type = str(col_type).lower()
                if any(t in lower_type for t in ("int", "decimal", "float", "double", "bit", "bool")):
                    fallback = 0
                elif any(t in lower_type for t in ("datetime", "timestamp", "date", "time")):
                    fallback = now_utc
                elif "json" in lower_type:
                    fallback = "{}"
                else:
                    fallback = ""
                insert_cols.append(connection.ops.quote_name(col_name))
                insert_vals.append(fallback)

        placeholders = ", ".join(["%s"] * len(insert_cols))
        cols_sql = ", ".join(insert_cols)
        cursor.execute(
            f"INSERT INTO {quoted_table} ({cols_sql}) VALUES ({placeholders})",
            insert_vals,
        )

    return UserProfile.objects.get(user=user)


def valid_image(image, max_size):
    if not image:
        return None

    content_type = getattr(image, "content_type", "") or ""

    if not content_type.startswith("image/"):
        return "Please upload a valid image."

    if image.size > max_size:
        return "Image must be smaller than 5 MB."

    return None


def serialize_notification(notification, request):
    return {
        "id": notification.id,
        "title": notification.title,
        "message": notification.message,
        "type": notification.notification_type,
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


def get_recipient_ids(request):
    if hasattr(request.data, "getlist"):
        recipient_ids = request.data.getlist("recipient_ids")
    else:
        recipient_ids = request.data.get("recipient_ids")

    if recipient_ids in (None, "", []):
        return None

    if isinstance(recipient_ids, str):
        try:
            recipient_ids = json.loads(recipient_ids)
        except (ValueError, TypeError):
            recipient_ids = [recipient_ids]

    if not isinstance(recipient_ids, list):
        raise ValueError("recipient_ids must be a list.")

    cleaned_ids = []

    for recipient_id in recipient_ids:
        try:
            cleaned_ids.append(int(recipient_id))
        except (ValueError, TypeError):
            raise ValueError("Invalid recipient ID.")

    return list(set(cleaned_ids))


# =========================================
# USER SIGNUP
# =========================================

@api_view(["POST"])
def signup(request):
    data = request.data

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    phone = str(data.get("phone", "")).strip()
    gender = str(data.get("gender", "")).strip()
    password = data.get("password", "")

    language = str(data.get("language", "en")).strip().lower()

    # Normal customer signup remains the default.
    role = str(data.get("role", "customer")).strip().lower()

    if role not in SUPPORTED_ROLES:
        return Response(
            {"error": "Invalid account role."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if language not in SUPPORTED_LANGUAGES:
        language = "en"

    if not name or not email or not phone or not password:
        return Response(
            {"error": "Please fill all required fields."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(phone) != 10 or not phone.isdigit():
        return Response(
            {"error": "Enter a valid 10-digit phone number."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if User.objects.filter(Q(email__iexact=email) | Q(username__iexact=email)).exists():
        return Response(
            {"error": "This email is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if UserProfile.objects.filter(phone=phone).exists():
        return Response(
            {"error": "This phone number is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        validate_password(password)
    except ValidationError as error:
        return Response(
            {"error": list(error.messages)},
            status=status.HTTP_400_BAD_REQUEST
        )

    first_name = name.split()[0][:150]
    last_name = " ".join(name.split()[1:])[:150]

    try:
        with transaction.atomic():
            user = User.objects.create_user(
                username=email[:150],
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name
            )

            create_user_profile_safe(
                user=user,
                phone=phone,
                gender=gender,
                role=role
            )

    except IntegrityError:
        traceback.print_exc()
        return Response(
            {"error": "An account with this email or phone number already exists."},
            status=status.HTTP_400_BAD_REQUEST
        )

    except Exception as exc:
        traceback.print_exc()
        return Response(
            {"error": f"Registration failed: {exc}"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

    # Save language preference and admin notifications without blocking account creation
    try:
        LanguagePreference.objects.get_or_create(
            user=user,
            defaults={"language": language}
        )
    except Exception:
        traceback.print_exc()

    try:
        admin_users = User.objects.filter(
            is_staff=True,
            is_active=True
        )

        if admin_users.exists():
            Notification.objects.bulk_create([
                Notification(
                    recipient=admin,
                    sender=user,
                    title="New Account Registration",
                    message=f"{name} has registered on ZAYLO as a {role}.",
                    notification_type="account"
                )
                for admin in admin_users
            ])
    except Exception:
        traceback.print_exc()

    return Response(
        {
            "message": "Account created successfully.",
            "language": language,
            "user": {
                "id": user.id,
                "name": name,
                "email": user.email,
                "phone": phone,
                "gender": gender,
                "role": role
            }
        },
        status=status.HTTP_201_CREATED
    )


# =========================================
# USER LOGIN
# =========================================

@api_view(["POST"])
def login(request):
    try:
        email = str(request.data.get("email", "")).strip().lower()
        password = request.data.get("password", "")

        if not email or not password:
            return Response(
                {"error": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        user_obj = User.objects.filter(
            email__iexact=email
        ).first()

        if user_obj is None:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user_obj.is_active:
            return Response(
                {"error": "Your account is inactive."},
                status=status.HTTP_403_FORBIDDEN
            )

        user = authenticate(
            request,
            username=user_obj.username,
            password=password
        )

        if user is None:
            return Response(
                {"error": "Invalid email or password."},
                status=status.HTTP_401_UNAUTHORIZED
            )

        role = get_user_role(user)

        saved_language = "en"
        try:
            preference, _created = LanguagePreference.objects.get_or_create(
                user=user,
                defaults={"language": "en"}
            )

            if preference.language in SUPPORTED_LANGUAGES:
                saved_language = preference.language
            else:
                preference.language = "en"
                preference.save()
        except Exception:
            traceback.print_exc()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Login successful.",
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "language": saved_language,
                "user": {
                    "id": user.id,
                    "name": user.get_full_name() or user.username,
                    "email": user.email,
                    "role": role
                }
            },
            status=status.HTTP_200_OK
        )

    except Exception:
        traceback.print_exc()

        return Response(
            {"error": "Login failed due to a server error."},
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
    ).select_related().order_by("-date_joined")

    if role_filter in SUPPORTED_ROLES:
        users = users.filter(profile__role=role_filter)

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
        profile = UserProfile.objects.filter(user=user).first()
        preference = LanguagePreference.objects.filter(user=user).first()

        data.append({
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "first_name": user.first_name,
            "last_name": user.last_name,
            "username": user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "language": preference.language if preference else "en",
            "date_joined": user.date_joined,
            "is_active": user.is_active,
            "role": profile.role if profile else "customer"
        })

    return Response(
        {
            "total_users": len(data),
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
        recipient_ids = get_recipient_ids(request)
    except ValueError as error:
        return Response(
            {"error": str(error)},
            status=status.HTTP_400_BAD_REQUEST
        )

    image = request.FILES.get("image")
    image_error = valid_image(image, MAX_NOTIFICATION_IMAGE_SIZE)

    if image_error:
        return Response(
            {"error": image_error},
            status=status.HTTP_400_BAD_REQUEST
        )

    recipients = User.objects.filter(
        is_staff=False,
        is_superuser=False,
        is_active=True
    )

    recipient_type = str(
        request.data.get("recipient_type", "")
    ).strip().lower()

    if recipient_type in SUPPORTED_ROLES:
        recipients = recipients.filter(profile__role=recipient_type)

    if recipient_ids is not None:
        recipients = recipients.filter(id__in=recipient_ids)

    recipient_list = list(recipients.distinct())

    if not recipient_list:
        return Response(
            {"error": "No active recipients found."},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        image_content = image.read() if image else None
        extension = Path(image.name).suffix if image else ""

        with transaction.atomic():
            created_notifications = []

            for recipient in recipient_list:
                notification = Notification(
                    recipient=recipient,
                    sender=request.user,
                    title=title,
                    message=message,
                    notification_type="announcement"
                )

                if image_content is not None:
                    image_name = (
                        f"notification_{uuid.uuid4().hex}{extension}"
                    )

                    notification.image.save(
                        image_name,
                        ContentFile(image_content),
                        save=False
                    )

                notification.save()
                created_notifications.append(notification)

        return Response(
            {
                "message": "Notification sent successfully.",
                "recipients_count": len(created_notifications)
            },
            status=status.HTTP_201_CREATED
        )

    except Exception:
        traceback.print_exc()

        return Response(
            {"error": "Unable to send notification."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================
# ADMIN - SENT ANNOUNCEMENTS HISTORY
# =========================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def sent_announcements(request):
    announcements = Notification.objects.filter(
        sender=request.user,
        notification_type="announcement"
    ).select_related(
        "recipient",
        "sender"
    ).order_by("-created_at")

    data = []

    for item in announcements:
        profile = UserProfile.objects.filter(
            user=item.recipient
        ).first()

        data.append({
            "id": item.id,
            "title": item.title,
            "message": item.message,
            "recipient_id": item.recipient_id,
            "recipient_name": (
                item.recipient.get_full_name()
                or item.recipient.username
            ),
            "recipient_email": item.recipient.email,
            "recipient_role": (
                profile.role if profile else "customer"
            ),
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
        sender=request.user,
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
# MARK NOTIFICATION READ / UNREAD
# =========================================

@api_view(["PATCH"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_update_enquiry(request, enquiry_id):
    try:
        enquiry = CustomerEnquiry.objects.get(id=enquiry_id)
    except CustomerEnquiry.DoesNotExist:
        return Response(
            {"error": "Customer enquiry not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    if "status" in request.data:
        enquiry.status = request.data.get("status")

    reply_submitted = "admin_reply" in request.data
    new_reply = str(request.data.get("admin_reply", "")).strip()

    with transaction.atomic():
        if reply_submitted:
            enquiry.admin_reply = new_reply

        enquiry.save()

        notification_created = False

        if reply_submitted and new_reply:
            notification_message = (
                f"Our support team has replied to your enquiry "
                f"'{enquiry.subject}'.\n\n"
                f"Admin Reply: {new_reply}"
            )

            notification_exists = Notification.objects.filter(
                recipient=enquiry.user,
                title="Reply to Your Customer Enquiry",
                message=notification_message
            ).exists()

            if not notification_exists:
                Notification.objects.create(
                    recipient=enquiry.user,
                    sender=request.user,
                    title="Reply to Your Customer Enquiry",
                    message=notification_message,
                    notification_type="system"
                )
                notification_created = True

    return Response(
        {
            "message": "Customer enquiry updated successfully.",
            "enquiry_id": enquiry.id,
            "status": enquiry.status,
            "admin_reply": enquiry.admin_reply,
            "notification_created": notification_created,
        },
        status=status.HTTP_200_OK
    )


# =========================================
# UPDATE OWN NOTIFICATION - MARK READ/UNREAD
# PATCH /api/users/notifications/<id>/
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
        return Response(
            {"error": "Unable to connect to Gemini API."},
            status=status.HTTP_502_BAD_GATEWAY
        )

    except (KeyError, IndexError, TypeError, ValueError):
        return Response(
            {"error": "Gemini returned an invalid response."},
            status=status.HTTP_502_BAD_GATEWAY
        )

# =========================================
# CUSTOMER - SUBMIT ENQUIRY
# POST /api/users/enquiries/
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
# GET /api/users/admin/enquiries/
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
# PATCH /api/users/admin/enquiries/<id>/
# =========================================



@api_view(["PATCH"])
@permission_classes([IsAuthenticated, IsAdminUser])
def admin_update_enquiry(request, enquiry_id):
    print("========== UPDATED ADMIN_UPDATE_ENQUIRY IS RUNNING ==========")
    try:
        enquiry = CustomerEnquiry.objects.select_related("user").get(
            id=enquiry_id
        )
    except CustomerEnquiry.DoesNotExist:
        return Response(
            {"error": "Customer enquiry not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    previous_reply = enquiry.admin_reply or ""
    reply_submitted = "admin_reply" in request.data
    new_reply = str(request.data.get("admin_reply", "")).strip()

    if "status" in request.data:
        enquiry.status = request.data.get("status")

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
    profile = UserProfile.objects.filter(user=user).first()

    if request.method == "GET":
        return Response({
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "role": get_user_role(user),
        }, status=status.HTTP_200_OK)

    data = request.data
    name = str(data.get("name", user.get_full_name() or user.username)).strip()
    email = str(data.get("email", user.email)).strip().lower()
    phone = str(data.get("phone", profile.phone if profile else "")).strip()
    gender = str(data.get("gender", profile.gender if profile else "")).strip()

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

    if User.objects.filter(email__iexact=email).exclude(id=user.id).exists():
        return Response(
            {"error": "This email is already registered to another account."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    if phone and UserProfile.objects.filter(phone=phone).exclude(user=user).exists():
        return Response(
            {"error": "This phone number is already registered to another account."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    valid_genders = [choice[0] for choice in UserProfile.GENDER_CHOICES] + [""]
    if gender not in valid_genders:
        gender = profile.gender if profile else ""

    parts = name.split()
    user.first_name = parts[0]
    user.last_name = " ".join(parts[1:])
    user.email = email
    user.username = email

    with transaction.atomic():
        user.save(update_fields=["first_name", "last_name", "email", "username"])
        if profile:
            if phone:
                profile.phone = phone
            profile.gender = gender
            profile.save(update_fields=["phone", "gender", "updated_at"])
        elif phone:
            profile = create_user_profile_safe(
                user=user,
                phone=phone,
                gender=gender,
                role=get_user_role(user),
            )

    return Response({
        "message": "Account details updated successfully.",
        "user": {
            "id": user.id,
            "name": user.get_full_name() or user.username,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "gender": profile.gender if profile else "",
            "role": get_user_role(user),
        },
    }, status=status.HTTP_200_OK)


# =========================================
# FORGOT PASSWORD & RESET PASSWORD
# =========================================

@api_view(["POST"])
def forgot_password(request):
    email = str(request.data.get("email", "")).strip().lower()

    if not email:
        return Response(
            {"error": "Please enter your registered email address."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if not user:
        return Response(
            {"error": "No active account found with this email address."},
            status=status.HTTP_404_NOT_FOUND,
        )

    code = f"{secrets.randbelow(900000) + 100000}"
    cache.set(f"zaylo_reset_otp:{email}", code, timeout=600)

    try:
        send_mail(
            subject="ZAYLO Password Reset Code",
            message=f"Your ZAYLO password reset code is: {code} (valid for 10 minutes).",
            from_email="noreply@zaylo.com",
            recipient_list=[email],
            fail_silently=True,
        )
    except Exception:
        pass

    payload = {
        "message": "Verification code generated. Check your email or verify with your registered phone number.",
    }
    if settings.DEBUG:
        payload["dev_reset_code"] = code

    return Response(payload, status=status.HTTP_200_OK)


@api_view(["POST"])
def reset_password(request):
    email = str(request.data.get("email", "")).strip().lower()
    otp = str(request.data.get("otp", "")).strip()
    phone = str(request.data.get("phone", "")).strip()
    new_password = request.data.get("new_password", "")

    if not email or not new_password:
        return Response(
            {"error": "Email and new password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user = User.objects.filter(email__iexact=email, is_active=True).first()
    if not user:
        return Response(
            {"error": "Account not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    cached_otp = cache.get(f"zaylo_reset_otp:{email}")
    profile = UserProfile.objects.filter(user=user).first()

    otp_valid = bool(otp and cached_otp and hmac.compare_digest(str(cached_otp), otp))
    phone_valid = bool(phone and profile and profile.phone == phone)

    if not otp_valid and not phone_valid:
        return Response(
            {"error": "Invalid verification code or registered phone number."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        validate_password(new_password, user=user)
    except ValidationError as error:
        return Response(
            {"error": " ".join(error.messages)},
            status=status.HTTP_400_BAD_REQUEST,
        )

    user.set_password(new_password)
    user.save(update_fields=["password"])
    cache.delete(f"zaylo_reset_otp:{email}")

    return Response(
        {"message": "Password reset successfully. You can now log in."},
        status=status.HTTP_200_OK,
    )


# =========================================
# ORDERS & SHIPMENT PROCESSING
# =========================================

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
        "created_at": order.created_at,
        "updated_at": order.updated_at,
    }


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def razorpay_config(request):
    key_id = os.getenv("RAZORPAY_KEY_ID", "rzp_test_U4J3AxNl1vLyC8").strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()

    if request.method == "GET":
        return Response({
            "razorpay_key_id": key_id,
            "test_mode": key_id.startswith("rzp_test_"),
        }, status=status.HTTP_200_OK)

    amount_inr = Decimal(str(request.data.get("amount", "0") or "0"))
    amount_paise = int(amount_inr * 100)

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
                    or "Razorpay authentication failed. Check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
                )
                return Response(
                    {"error": err_desc},
                    status=rp_resp.status_code,
                )

            razorpay_order_id = rp_data.get("id", "")
            real_razorpay_order = bool(razorpay_order_id)
        except requests.exceptions.RequestException as exc:
            return Response(
                {"error": f"Unable to connect to Razorpay: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

    return Response({
        "razorpay_key_id": key_id,
        "razorpay_order_id": razorpay_order_id,
        "real_razorpay_order": real_razorpay_order,
        "amount": amount_paise,
        "currency": "INR",
    }, status=status.HTTP_200_OK)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def user_orders(request):
    if request.method == "GET":
        orders = Order.objects.filter(user=request.user).select_related("user")
        return Response({
            "total": orders.count(),
            "orders": [serialize_order(o) for o in orders],
        }, status=status.HTTP_200_OK)

    data = request.data
    order_for = str(data.get("order_for", "myself")).strip().lower()
    if order_for not in ("myself", "someone_else"):
        order_for = "myself"

    recipient_name = str(data.get("recipient_name", "")).strip()
    recipient_email = str(data.get("recipient_email", "")).strip()
    recipient_phone = str(data.get("recipient_phone", "")).strip()
    alternate_phone = str(data.get("alternate_phone", "")).strip()
    delivery_address = str(data.get("delivery_address", "")).strip()
    items = data.get("items", [])

    if not recipient_name or not recipient_phone or not delivery_address:
        return Response(
            {"error": "Recipient name, phone number, and delivery address are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if not isinstance(items, list) or len(items) == 0:
        return Response(
            {"error": "At least one product item is required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    razorpay_order_id = str(data.get("razorpay_order_id", "")).strip()
    razorpay_payment_id = str(data.get("razorpay_payment_id", "")).strip()
    razorpay_signature = str(data.get("razorpay_signature", "")).strip()
    key_secret = os.getenv("RAZORPAY_KEY_SECRET", "").strip()

    if razorpay_order_id and razorpay_payment_id and razorpay_signature and key_secret:
        expected_signature = hmac.new(
            key_secret.encode("utf-8"),
            f"{razorpay_order_id}|{razorpay_payment_id}".encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()
        if not hmac.compare_digest(expected_signature, razorpay_signature):
            return Response(
                {"error": "Razorpay payment signature verification failed."},
                status=status.HTTP_400_BAD_REQUEST,
            )

    order_number = f"ZYL-{timezone.now().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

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
        subtotal=Decimal(str(data.get("subtotal", 0) or 0)),
        coupon_code=str(data.get("coupon_code", "")).strip().upper(),
        discount_amount=Decimal(str(data.get("discount_amount", 0) or 0)),
        shipping_fee=Decimal(str(data.get("shipping_fee", 0) or 0)),
        total_amount=Decimal(str(data.get("total_amount", 0) or 0)),
        payment_method=str(data.get("payment_method", "Razorpay Test")),
        razorpay_order_id=str(data.get("razorpay_order_id", "")),
        razorpay_payment_id=str(data.get("razorpay_payment_id", "")),
        payment_status=str(data.get("payment_status", "Paid")),
        shipment_status="Order Placed",
    )

    admin_users = User.objects.filter(is_staff=True, is_active=True)
    Notification.objects.bulk_create([
        Notification(
            recipient=admin,
            sender=request.user,
            title=f"New Order {order.order_number}",
            message=(
                f"{recipient_name} placed an order of ₹{order.total_amount} "
                f"({len(items)} item(s))."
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
    order = Order.objects.select_related("user").filter(id=order_id).first()
    if not order:
        return Response(
            {"error": "Order not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    valid_statuses = [choice[0] for choice in Order.SHIPMENT_STATUS_CHOICES]

    if "shipment_status" in request.data:
        new_status = str(request.data.get("shipment_status", "")).strip()
        if new_status not in valid_statuses:
            return Response(
                {"error": "Invalid shipment status."},
                status=status.HTTP_400_BAD_REQUEST
            )
        order.shipment_status = new_status

    if "courier_name" in request.data:
        order.courier_name = str(request.data.get("courier_name", "")).strip()

    if "tracking_number" in request.data:
        order.tracking_number = str(request.data.get("tracking_number", "")).strip()

    if "estimated_delivery" in request.data:
        order.estimated_delivery = str(request.data.get("estimated_delivery", "")).strip()

    if "shipment_notes" in request.data:
        order.shipment_notes = str(request.data.get("shipment_notes", "")).strip()

    order.save()

    Notification.objects.create(
        recipient=order.user,
        sender=request.user,
        title=f"Order {order.order_number} Update: {order.shipment_status}",
        message=(
            f"Your order {order.order_number} is now '{order.shipment_status}'."
            + (f" Courier: {order.courier_name}." if order.courier_name else "")
            + (f" Tracking ID: {order.tracking_number}." if order.tracking_number else "")
        ),
        notification_type="order",
    )

    return Response({
        "message": "Shipment details updated successfully.",
        "order": serialize_order(order),
    }, status=status.HTTP_200_OK)

