
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework import status

from .models import AffiliateMember
from .serializers import AffiliateMemberSerializer
from .services import (
    sync_affiliate_members,
    sync_affiliate_members_safely,
    AffiliateSyncError,
)


@api_view(["GET"])
@permission_classes([IsAdminUser])
def affiliate_members_list(request):
    sync_param = str(request.GET.get("sync", "1")).strip().lower()
    should_sync = sync_param not in {"0", "false", "no"}

    sync_status = (
        sync_affiliate_members_safely()
        if should_sync
        else {"synced": False, "skipped": True, "error": ""}
    )

    members = AffiliateMember.objects.filter(
        role__iexact="ZP-Affiliate"
    ).order_by("-source_created_at")
    serializer = AffiliateMemberSerializer(members, many=True)
    count = members.count()

    return Response({
        "total": count,
        "zp_affiliates_count": count,
        "affiliates": serializer.data,
        "sync": sync_status,
    })


@api_view(["POST"])
@permission_classes([IsAdminUser])
def sync_affiliates(request):
    try:
        result = sync_affiliate_members()
        members = AffiliateMember.objects.filter(
            role__iexact="ZP-Affiliate"
        ).order_by("-source_created_at")
        serializer = AffiliateMemberSerializer(members, many=True)
        count = members.count()

        return Response({
            "message": "Affiliate members synced successfully.",
            "data": result,
            "total": count,
            "zp_affiliates_count": count,
            "affiliates": serializer.data,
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
