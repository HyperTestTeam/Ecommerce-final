
from django.contrib.auth.models import User
from django.contrib.auth import authenticate
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models import Q

from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAdminUser, IsAuthenticated

from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    UserProfile,
    LanguagePreference,
    Notification,
    CustomerEnquiry,
)


SUPPORTED_LANGUAGES = ["en", "te", "hi"]


# =========================================
# USER SIGNUP API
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

    if User.objects.filter(email__iexact=email).exists():
        return Response(
            {"error": "This email is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if UserProfile.objects.filter(phone=phone).exists():
        return Response(
            {"error": "This phone number is already registered."},
            status=status.HTTP_400_BAD_REQUEST
        )

    first_name = name.split()[0]
    last_name = " ".join(name.split()[1:])

    try:
        validate_password(password)

    except ValidationError as error:
        return Response(
            {"error": list(error.messages)},
            status=status.HTTP_400_BAD_REQUEST
        )

    try:
        with transaction.atomic():

            user = User.objects.create_user(
                username=email,
                email=email,
                password=password,
                first_name=first_name,
                last_name=last_name
            )

            UserProfile.objects.create(
                user=user,
                phone=phone,
                gender=gender
            )

            LanguagePreference.objects.create(
                user=user,
                language=language
            )

            admin_users = User.objects.filter(is_staff=True)

            Notification.objects.bulk_create([
                Notification(
                    recipient=admin,
                    sender=user,
                    title="New Customer Registration",
                    message=f"{name} has registered on ZAYLO.",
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
                    "gender": gender
                }
            },
            status=status.HTTP_201_CREATED
        )

    except Exception as error:
        print("Registration Error:", error)

        return Response(
            {
                "error": "Registration failed. Please try again."
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================
# USER LOGIN API WITH JWT AUTHENTICATION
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

        role = "admin" if user.is_staff else "customer"

        preference, created = LanguagePreference.objects.get_or_create(
            user=user,
            defaults={"language": "en"}
        )

        saved_language = preference.language

        if saved_language not in SUPPORTED_LANGUAGES:
            saved_language = "en"
            preference.language = saved_language
            preference.save()

        refresh = RefreshToken.for_user(user)
        access = refresh.access_token

        return Response(
            {
                "message": "Login successful.",
                "access": str(access),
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

    except Exception as error:

        import traceback

        print("\n========== LOGIN API ERROR ==========")
        traceback.print_exc()
        print("=====================================\n")

        return Response(
            {
                "error": "Login failed due to a server error.",
                "debug_error": str(error)
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )


# =========================================
# ADMIN - DYNAMIC REGISTERED USERS SEARCH API
# =========================================

@api_view(["GET"])
@permission_classes([IsAdminUser])
def admin_users_list(request):

    search_query = request.GET.get("search", "").strip()

    users = User.objects.filter(
        is_staff=False,
        is_superuser=False
    ).order_by("-date_joined")

    if search_query:

        users = users.filter(
            Q(first_name__icontains=search_query) |
            Q(last_name__icontains=search_query) |
            Q(username__icontains=search_query) |
            Q(email__icontains=search_query) |
            Q(userprofile__phone__icontains=search_query)
        ).distinct()

    data = []

    for user in users:

        profile = UserProfile.objects.filter(
            user=user
        ).first()

        preference = LanguagePreference.objects.filter(
            user=user
        ).first()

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
            "role": "customer"
        })

    return Response(
        {
            "total_users": len(data),
            "users": data
        },
        status=status.HTTP_200_OK
    )


# =========================================
# USER LANGUAGE PREFERENCE API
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
# NOTIFICATIONS - VIEW OWN NOTIFICATIONS
# =========================================

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def notifications_list(request):

    notifications = Notification.objects.filter(
        recipient=request.user
    )

    unread_count = notifications.filter(is_read=False).count()

    filter_type = request.GET.get("filter", "all").lower()

    if filter_type == "read":
        notifications = notifications.filter(is_read=True)

    elif filter_type == "unread":
        notifications = notifications.filter(is_read=False)

    data = []

    for notification in notifications:

        data.append({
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
        })

    return Response({
        "total": len(data),
        "unread_count": unread_count,
        "notifications": data
    })


# =========================================
# ADMIN - SEND NOTIFICATIONS TO USERS
# =========================================

@api_view(["POST"])
@permission_classes([IsAdminUser])
def send_notification(request):

    title = str(request.data.get("title", "")).strip()
    message = str(request.data.get("message", "")).strip()
    recipient_ids = request.data.get("recipient_ids")

    if not title or not message:
        return Response(
            {"error": "Title and message are required."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if recipient_ids is not None and not isinstance(recipient_ids, list):
        return Response(
            {"error": "recipient_ids must be a list."},
            status=status.HTTP_400_BAD_REQUEST
        )

    recipients = User.objects.filter(
        is_staff=False,
        is_superuser=False,
        is_active=True
    )

    if recipient_ids is not None:
        recipients = recipients.filter(id__in=recipient_ids)

    if not recipients.exists():
        return Response(
            {"error": "No active customers found."},
            status=status.HTTP_400_BAD_REQUEST
        )

    created_notifications = [
        Notification(
            recipient=customer,
            sender=request.user,
            title=title,
            message=message,
            notification_type="announcement"
        )
        for customer in recipients
    ]

    Notification.objects.bulk_create(created_notifications)

    return Response({
        "message": "Notification sent successfully.",
        "recipients_count": len(created_notifications)
    }, status=status.HTTP_201_CREATED)


# =========================================
# MARK NOTIFICATION READ / UNREAD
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

    is_read = request.data.get("is_read")

    if not isinstance(is_read, bool):
        return Response(
            {"error": "is_read must be true or false."},
            status=status.HTTP_400_BAD_REQUEST
        )

    notification.is_read = is_read
    notification.save(update_fields=["is_read"])

    return Response({
        "message": "Notification status updated.",
        "is_read": notification.is_read
    })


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

    if len(subject) > 200:
        return Response(
            {"error": "Subject cannot exceed 200 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    if len(message) > 5000:
        return Response(
            {"error": "Message cannot exceed 5000 characters."},
            status=status.HTTP_400_BAD_REQUEST
        )

    customer_name = (
        user.get_full_name().strip()
        or user.username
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
                "created_at": enquiry.created_at,
            }
        },
        status=status.HTTP_201_CREATED
    )


# =========================================
# ADMIN - VIEW ALL CUSTOMER ENQUIRIES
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
# ADMIN - UPDATE ENQUIRY STATUS / REPLY
# PATCH /api/users/admin/enquiries/<id>/
# =========================================

@api_view(["PATCH"])
@permission_classes([IsAdminUser])
def admin_update_enquiry(request, enquiry_id):

    enquiry = CustomerEnquiry.objects.filter(
        id=enquiry_id
    ).first()

    if not enquiry:
        return Response(
            {"error": "Enquiry not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    updated_fields = []

    if "status" in request.data:

        new_status = str(
            request.data.get("status", "")
        ).strip()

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
        updated_fields.append("status")

    if "admin_reply" in request.data:

        admin_reply = str(
            request.data.get("admin_reply", "")
        ).strip()

        if len(admin_reply) > 5000:
            return Response(
                {"error": "Admin reply cannot exceed 5000 characters."},
                status=status.HTTP_400_BAD_REQUEST
            )

        enquiry.admin_reply = admin_reply
        updated_fields.append("admin_reply")

    if not updated_fields:
        return Response(
            {"error": "Provide status or admin_reply to update."},
            status=status.HTTP_400_BAD_REQUEST
        )

    updated_fields.append("updated_at")

    enquiry.save(update_fields=updated_fields)

    return Response(
        {
            "message": "Enquiry updated successfully.",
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
                "updated_at": enquiry.updated_at,
            }
        },
        status=status.HTTP_200_OK
    )
