
from django.db import transaction

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated

from .models import CustomerLocation
from .serializers import CustomerLocationSerializer


class CustomerLocationAPIView(APIView):

    permission_classes = [IsAuthenticated]

    # GET: Retrieve logged-in user's saved location
    def get(self, request):

        try:
            location = CustomerLocation.objects.get(
                user=request.user
            )

            serializer = CustomerLocationSerializer(location)

            return Response({
                "success": True,
                "message": "Location retrieved successfully.",
                "location": serializer.data
            }, status=status.HTTP_200_OK)

        except CustomerLocation.DoesNotExist:

            return Response({
                "success": True,
                "message": "No saved location found.",
                "location": None
            }, status=status.HTTP_200_OK)

    # POST: Create or update user's location
    def post(self, request):

        serializer = CustomerLocationSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return Response({
                "success": False,
                "errors": serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():

            location, created = CustomerLocation.objects.update_or_create(
                user=request.user,
                defaults=serializer.validated_data
            )

        response_serializer = CustomerLocationSerializer(location)

        return Response({
            "success": True,
            "message": (
                "Location saved successfully."
                if created
                else "Location updated successfully."
            ),
            "location": response_serializer.data
        }, status=(
            status.HTTP_201_CREATED
            if created
            else status.HTTP_200_OK
        ))

    # PATCH: Partially update saved location
    def patch(self, request):

        try:
            location = CustomerLocation.objects.get(
                user=request.user
            )

        except CustomerLocation.DoesNotExist:

            return Response({
                "success": False,
                "message": "No saved location found."
            }, status=status.HTTP_404_NOT_FOUND)

        serializer = CustomerLocationSerializer(
            location,
            data=request.data,
            partial=True
        )

        if not serializer.is_valid():

            return Response({
                "success": False,
                "errors": serializer.errors
            }, status=status.HTTP_400_BAD_REQUEST)

        serializer.save()

        return Response({
            "success": True,
            "message": "Location updated successfully.",
            "location": serializer.data
        }, status=status.HTTP_200_OK)

    # DELETE: Delete saved location
    def delete(self, request):

        try:
            location = CustomerLocation.objects.get(
                user=request.user
            )

            location.delete()

            return Response({
                "success": True,
                "message": "Location deleted successfully."
            }, status=status.HTTP_200_OK)

        except CustomerLocation.DoesNotExist:

            return Response({
                "success": False,
                "message": "No saved location found."
            }, status=status.HTTP_404_NOT_FOUND)
