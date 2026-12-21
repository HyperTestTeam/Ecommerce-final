
from django.contrib import admin, messages
from .models import AffiliateMember
from .services import sync_affiliate_members_safely


@admin.register(AffiliateMember)
class AffiliateMemberAdmin(admin.ModelAdmin):

    list_display = (
        "source_applicant_id",
        "full_name",
        "email",
        "mobile_number",
        "role",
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
        "role",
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
        "role",
        "gender",
        "whatsapp_link",
        "email_verified",
        "mobile_verified",
        "source_created_at",
        "synced_at",
    )

    list_per_page = 25

    def changelist_view(self, request, extra_context=None):
        sync_status = sync_affiliate_members_safely()
        if not sync_status.get("synced") and sync_status.get("error"):
            self.message_user(
                request,
                f"Live ZayloPe sync skipped: {sync_status['error']}",
                level=messages.WARNING,
            )
        return super().changelist_view(request, extra_context=extra_context)

    # Affiliate records are managed in the original ZayloPe system.
    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
