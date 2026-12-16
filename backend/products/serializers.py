
from decimal import Decimal

from rest_framework import serializers

from .models import Product, ProductImage


# ==========================================
# IMAGE CONFIGURATION
# ==========================================

MIN_PRODUCT_IMAGES = 3
MAX_PRODUCT_IMAGES = 6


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

    # Affiliate Product URL is OPTIONAL.
    # ZayloPe can generate and save this URL later.
    product_url = serializers.URLField(
        required=False,
        allow_blank=True,
        allow_null=True,
        default="",
    )

    image_files = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        allow_empty=True
    )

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

        # ----------------------------------
        # PRICE VALIDATION
        # ----------------------------------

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

        # ----------------------------------
        # AFFILIATE VALIDATION
        # ----------------------------------

        affiliate_enabled = attrs.get(
            "affiliate_enabled",
            getattr(self.instance, "affiliate_enabled", False)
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

        if affiliate_enabled:

            # Product URL is optional.
            # No URL validation is required during product creation.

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

        # ----------------------------------
        # IMAGE VALIDATION
        # ----------------------------------

        image_files = attrs.get("image_files", [])

        image_urls_provided = "image_urls" in attrs

        raw_image_urls = attrs.get("image_urls", None)

        if image_urls_provided:

            if isinstance(raw_image_urls, list):
                image_urls = raw_image_urls

            else:
                image_urls = str(
                    raw_image_urls or ""
                ).replace("\n", ",").split(",")

            image_urls = [
                str(url).strip()
                for url in image_urls
                if str(url).strip()
            ]

            attrs["image_urls"] = image_urls

        else:

            image_urls = []

        # Existing image counts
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

        # Calculate final image count
        if self.instance:

            total_images = (
                existing_uploaded_count
                + len(image_files)
                + (
                    len(image_urls)
                    if image_urls_provided
                    else existing_url_count
                )
            )

        else:

            total_images = (
                len(image_files)
                + len(image_urls)
            )

        if total_images < MIN_PRODUCT_IMAGES:

            raise serializers.ValidationError({
                "images": (
                    f"At least {MIN_PRODUCT_IMAGES} "
                    "product images are required."
                )
            })

        if total_images > MAX_PRODUCT_IMAGES:

            raise serializers.ValidationError({
                "images": (
                    f"Maximum {MAX_PRODUCT_IMAGES} "
                    "product images are allowed."
                )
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

        # Ensure empty URL when no affiliate URL is provided.
        validated_data["product_url"] = validated_data.get("product_url") or ""

        validated_data["images"] = ",".join(image_urls)

        product = Product.objects.create(
            **validated_data
        )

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

        if "product_url" in validated_data and validated_data["product_url"] is None:
            validated_data["product_url"] = ""

        for attr, value in validated_data.items():

            setattr(instance, attr, value)

        if image_urls is not None:

            instance.images = ",".join(image_urls)

        instance.save()

        for image_file in image_files:

            ProductImage.objects.create(
                product=instance,
                image=image_file
            )

        return instance
