
from rest_framework import serializers
from .models import AffiliateMember


class AffiliateMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = AffiliateMember
        fields = [
            "id",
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
        ]
        read_only_fields = fields
