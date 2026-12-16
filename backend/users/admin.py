
from django.contrib import admin
from .models import (
    UserProfile,
    LanguagePreference,
    Notification,
    CustomerEnquiry,
)


@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "phone",
        "gender",
        "created_at",
    )
    search_fields = (
        "user__username",
        "user__email",
        "phone",
    )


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


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "recipient",
        "sender",
        "notification_type",
        "is_read",
        "created_at",
    )
    list_filter = (
        "notification_type",
        "is_read",
    )
    search_fields = (
        "title",
        "message",
        "recipient__username",
        "recipient__email",
    )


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
