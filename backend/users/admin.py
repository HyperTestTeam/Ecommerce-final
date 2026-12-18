
from django.contrib import admin
from django.contrib.auth.models import User
from django.contrib.auth.admin import UserAdmin

from .models import (
    UserProfile,
    LanguagePreference,
    Notification,
    CustomerEnquiry,
)


# =========================================
# USER ADMIN - CUSTOMER / AFFILIATE ROLE
# =========================================

class CustomUserAdmin(UserAdmin):

    list_display = (
        "username",
        "email",
        "first_name",
        "last_name",
        "get_role",
        "is_staff",
        "is_active",
    )

    list_filter = (
        "is_staff",
        "is_superuser",
        "is_active",
        "profile__role",
    )

    search_fields = (
        "username",
        "email",
        "first_name",
        "last_name",
        "profile__phone",
    )

    ordering = ("username",)

    def get_role(self, obj):
        try:
            profile = obj.profile
            role = profile.role

            if role == "customer":
                return "Customer"

            elif role == "affiliate":
                return "Affiliate"

            return role.title()

        except UserProfile.DoesNotExist:
            return "Customer"

    get_role.short_description = "Role"
    get_role.admin_order_field = "profile__role"


# Replace default Django User admin
if admin.site.is_registered(User):
    admin.site.unregister(User)

admin.site.register(User, CustomUserAdmin)


# =========================================
# USER PROFILE ADMIN
# =========================================

@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "get_email",
        "role",
        "phone",
        "gender",
        "created_at",
    )

    list_filter = (
        "role",
        "gender",
    )

    search_fields = (
        "user__username",
        "user__email",
        "phone",
    )

    def get_email(self, obj):
        return obj.user.email

    get_email.short_description = "Email"


# =========================================
# LANGUAGE PREFERENCE ADMIN
# =========================================

@admin.register(LanguagePreference)
class LanguagePreferenceAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "language",
        "updated_at",
    )

    list_filter = ("language",)

    search_fields = (
        "user__username",
        "user__email",
    )


# =========================================
# NOTIFICATION ADMIN
# ========================================

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):

    list_display = (
        "title",
        "recipient",
        "recipient_affiliate",
        "target_audience",
        "sender",
        "notification_type",
        "is_read",
        "created_at",
    )

    list_filter = (
        "notification_type",
        "target_audience",
        "is_read",
    )

    search_fields = (
        "title",
        "message",
        "recipient__username",
        "recipient__email",
        "recipient_affiliate__full_name",
        "recipient_affiliate__email",
    )


# =========================================
# CUSTOMER ENQUIRY ADMIN
# =========================================

@admin.register(CustomerEnquiry)
class CustomerEnquiryAdmin(admin.ModelAdmin):

    list_display = (
        "customer_name",
        "customer_email",
        "enquiry_type",
        "status",
        "created_at",
    )

    list_filter = (
        "enquiry_type",
        "status",
    )

    search_fields = (
        "customer_name",
        "customer_email",
        "subject",
        "message",
    )
