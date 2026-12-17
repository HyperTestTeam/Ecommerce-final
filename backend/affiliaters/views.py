
import secrets

from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from .models import AffiliateMember
from .serializers import AffiliateMemberSerializer
from .services import sync_affiliate_members, AffiliateSyncError


@api_view(["GET"])
@permission_classes([IsAdminUser])
def affiliate_members_list(request):
    members = AffiliateMember.objects.all().order_by("-source_created_at")
    serializer = AffiliateMemberSerializer(members, many=True)

    return Response({
        "total": members.count(),
        "affiliates": serializer.data,
    })


@api_view(["POST"])
@permission_classes([IsAdminUser])
def sync_affiliates(request):
    try:
        result = sync_affiliate_members()

        return Response({
            "message": "Affiliate members synced successfully.",
            "data": result,
        }, status=status.HTTP_200_OK)

    except AffiliateSyncError as exc:
        return Response(
            {"error": str(exc)},
            status=status.HTTP_502_BAD_GATEWAY
        )

    except Exception:
        return Response(
            {"error": "Unexpected error while syncing affiliates."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
