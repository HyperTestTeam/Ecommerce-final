
from decimal import Decimal

from rest_framework import serializers

from .models import Product, ProductImage


# ==========================================
# PRODUCT IMAGE SERIALIZER
# ==========================================

class ProductImageSerializer(serializers.ModelSerializer):

    image = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "image"]

    def get_image(self, obj):

        if not obj.image:
            return None

        request = self.context.get("request")
        image_url = obj.image.url

        if request:
            return request.build_absolute_uri(image_url)

        return image_url


# ==========================================
# PRODUCT SERIALIZER
# ==========================================

class ProductSerializer(serializers.ModelSerializer):

    product_images = ProductImageSerializer(
        many=True,
        read_only=True
    )

    # Original uploaded image files
    image_files = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        allow_empty=True
    )

    # Image URLs
    image_urls = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True
    )

    class Meta:
        model = Product
        fields = "__all__"

        read_only_fields = [
            "id",
            "slug",
            "discount_percentage",
            "in_stock",
            "created_at",
            "updated_at",
        ]

    # ======================================
    # VALIDATE PRODUCT DATA
    # ======================================

    def validate(self, attrs):

        # ==================================
        # PRICE VALIDATION
        # ==================================

        mrp = attrs.get(
            "mrp",
            getattr(self.instance, "mrp", None)
        )

        selling_price = attrs.get(
            "selling_price",
            getattr(self.instance, "selling_price", None)
        )

        if mrp is not None and selling_price is not None:

            if mrp <= 0:
                raise serializers.ValidationError({
                    "mrp": "Actual price must be greater than zero."
                })

            if selling_price < 0:
                raise serializers.ValidationError({
                    "selling_price": "Selling price cannot be negative."
                })

            if selling_price > mrp:
                raise serializers.ValidationError({
                    "selling_price": (
                        "Selling price cannot be greater than actual price."
                    )
                })

        # ==================================
        # AFFILIATE VALIDATION
        # ==================================

        affiliate_enabled = attrs.get(
            "affiliate_enabled",
            getattr(self.instance, "affiliate_enabled", False)
        )

        product_url = attrs.get(
            "product_url",
            getattr(self.instance, "product_url", "")
        )

        affiliate_platform = attrs.get(
            "affiliate_platform",
            getattr(self.instance, "affiliate_platform", "")
        )

        commission_type = attrs.get(
            "commission_type",
            getattr(self.instance, "commission_type", "Percentage")
        )

        commission_value = attrs.get(
            "commission_value",
            getattr(self.instance, "commission_value", Decimal("0"))
        )

        errors = {}

        # Validate commission type and amount
        if commission_value is not None:

            if commission_value < Decimal("0"):
                errors["commission_value"] = (
                    "Commission value cannot be negative."
                )

            elif (
                commission_type == "Percentage"
                and commission_value > Decimal("100")
            ):
                errors["commission_value"] = (
                    "Percentage commission cannot exceed 100%."
                )

        # Affiliate-specific required fields
        if affiliate_enabled:

            if not product_url:
                errors["product_url"] = (
                    "Affiliate product URL is required."
                )

            if not affiliate_platform:
                errors["affiliate_platform"] = (
                    "Please select an affiliate platform."
                )

            if commission_value is None:
                errors["commission_value"] = (
                    "Commission value is required."
                )

        if errors:
            raise serializers.ValidationError(errors)

        # ==================================
        # IMAGE VALIDATION
        # ==================================

        image_files = attrs.get("image_files", [])

        image_urls_provided = "image_urls" in attrs
        image_urls = attrs.get("image_urls", None)

        # Convert URLs into a list
        if image_urls_provided:

            image_urls = [
                url.strip()
                for url in image_urls.replace("\n", ",").split(",")
                if url.strip()
            ]

            attrs["image_urls"] = image_urls

        existing_uploaded_count = 0
        existing_url_count = 0

        if self.instance:

            existing_uploaded_count = (
                self.instance.product_images.count()
            )

            existing_url_count = len([
                url.strip()
                for url in (self.instance.images or "").split(",")
                if url.strip()
            ])

        total_images = (
            existing_uploaded_count
            + existing_url_count
            + len(image_files)
        )

        # If new URLs are provided, replace old URL count
        if image_urls_provided:

            total_images -= existing_url_count
            total_images += len(image_urls)

        # Minimum 3 images for new products
        if not self.instance and total_images < 3:

            raise serializers.ValidationError({
                "images": "At least 3 product images are required."
            })

        # Maximum 6 images
        if total_images > 6:

            raise serializers.ValidationError({
                "images": "Maximum 6 product images are allowed."
            })

        return attrs

    # ======================================
    # CREATE PRODUCT
    # ======================================

    def create(self, validated_data):

        image_files = validated_data.pop(
            "image_files",
            []
        )

        image_urls = validated_data.pop(
            "image_urls",
            []
        )

        # Store URLs in existing images field
        validated_data["images"] = ",".join(image_urls)

        # Create product
        product = Product.objects.create(**validated_data)

        # Save original uploaded image files
        for image_file in image_files:

            ProductImage.objects.create(
                product=product,
                image=image_file
            )

        return product

    # ======================================
    # UPDATE PRODUCT
    # ======================================

    def update(self, instance, validated_data):

        image_files = validated_data.pop(
            "image_files",
            []
        )

        image_urls = validated_data.pop(
            "image_urls",
            None
        )

        # Update normal product fields
        for attr, value in validated_data.items():

            setattr(instance, attr, value)

        # Update image URLs only if provided
        if image_urls is not None:

            instance.images = ",".join(image_urls)

        instance.save()

        # Add new uploaded images
        # Existing uploaded images are preserved
        for image_file in image_files:

            ProductImage.objects.create(
                product=instance,
                image=image_file
            )

        return instance
