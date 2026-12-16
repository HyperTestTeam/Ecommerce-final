
from django.contrib import admin
from .models import AffiliateMember


@admin.register(AffiliateMember)
class AffiliateMemberAdmin(admin.ModelAdmin):

    list_display = (
        "source_applicant_id",
        "full_name",
        "email",
        "mobile_number",
        "gender",
        "email_verified",
        "mobile_verified",
        "source_created_at",
        "synced_at",
    )

    search_fields = (
        "full_name",
        "email",
        "mobile_number",
    )

    list_filter = (
        "gender",
        "email_verified",
        "mobile_verified",
    )

    ordering = ("-source_created_at",)

    readonly_fields = (
        "source_applicant_id",
        "full_name",
        "email",
        "mobile_number",
        "gender",
        "whatsapp_link",
        "email_verified",
        "mobile_verified",
        "source_created_at",
        "synced_at",
    )

    list_per_page = 25

    # Affiliate records are managed in the original ZayloPe system.
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
