
from rest_framework import serializers
from .models import CustomerLocation


class CustomerLocationSerializer(serializers.ModelSerializer):

    class Meta:
        model = CustomerLocation

        fields = [
            "id",
            "pincode",
            "city",
            "state",
            "country",
            "latitude",
            "longitude",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "id",
            "created_at",
            "updated_at",
        ]

    def validate_pincode(self, value):
        value = value.strip()

        if not value.isdigit() or len(value) != 6:
            raise serializers.ValidationError(
                "Please enter a valid 6-digit Indian pincode."
            )

        return value

    def validate_city(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "City is required."
            )

        return value

    def validate_state(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "State is required."
            )

        return value

    def validate_country(self, value):
        value = value.strip()

        if not value:
            raise serializers.ValidationError(
                "Country is required."
            )

        return value

    def validate(self, attrs):
        latitude = attrs.get("latitude")
        longitude = attrs.get("longitude")

        if latitude is not None and not -90 <= latitude <= 90:
            raise serializers.ValidationError({
                "latitude": "Invalid latitude value."
            })

        if longitude is not None and not -180 <= longitude <= 180:
            raise serializers.ValidationError({
                "longitude": "Invalid longitude value."
            })

        return attrs
