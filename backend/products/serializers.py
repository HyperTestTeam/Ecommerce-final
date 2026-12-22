
import ipaddress
import socket
import uuid
from io import BytesIO
from urllib.parse import urlparse

import requests
from PIL import Image as PILImage

from django.core.files.base import ContentFile
from django.db import transaction

from decimal import Decimal

from rest_framework import serializers

from .models import Product, ProductImage


# ==========================================
# IMAGE CONFIGURATION
# ==========================================

MIN_PRODUCT_IMAGES = 3
MAX_PRODUCT_IMAGES = 6

MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB
IMAGE_DOWNLOAD_TIMEOUT = 20

ALLOWED_IMAGE_FORMATS = {
    "JPEG": "jpg",
    "PNG": "png",
    "WEBP": "webp",
    "GIF": "gif",
}


# ==========================================
# IMAGE URL SECURITY
# ==========================================

def validate_image_url(url):

    try:

        parsed = urlparse(url)

        if parsed.scheme not in ("http", "https"):
            raise ValueError

        if not parsed.hostname:
            raise ValueError

        hostname = parsed.hostname.lower()

        if hostname in ("localhost", "localhost.localdomain"):
            raise ValueError

        if hostname.endswith(".local"):
            raise ValueError

        # Block private and reserved IP addresses.
        try:

            ip_addresses = [
                ipaddress.ip_address(hostname)
            ]

        except ValueError:

            ip_addresses = [
                ipaddress.ip_address(result[4][0])
                for result in socket.getaddrinfo(
                    hostname,
                    None,
                    type=socket.SOCK_STREAM
                )
            ]

        for ip in ip_addresses:

            if (
                ip.is_private
                or ip.is_loopback
                or ip.is_link_local
                or ip.is_reserved
                or ip.is_unspecified
            ):

                raise ValueError

        return True

    except Exception:

        raise serializers.ValidationError(
            f"Invalid or unsafe image URL: {url}"
        )


# ==========================================
# DOWNLOAD IMAGE FROM URL
# ==========================================

def download_product_image(image_url):

    validate_image_url(image_url)

    try:

        response = requests.get(
            image_url,
            timeout=IMAGE_DOWNLOAD_TIMEOUT,
            stream=True,
            allow_redirects=False,
            headers={
                "User-Agent": "ZAYLO-Product-Image-Downloader/1.0"
            }
        )

        try:

            # Do not follow redirects to potentially unsafe hosts.
            if response.status_code in (301, 302, 303, 307, 308):

                raise serializers.ValidationError(
                    "Image URL redirects are not supported. "
                    "Please provide the direct image URL."
                )

            response.raise_for_status()

            content_length = response.headers.get(
                "Content-Length"
            )

            if content_length:

                if int(content_length) > MAX_IMAGE_SIZE:

                    raise serializers.ValidationError(
                        "Image size cannot exceed 10 MB."
                    )

            image_content = bytearray()

            for chunk in response.iter_content(
                chunk_size=8192
            ):

                if not chunk:
                    continue

                image_content.extend(chunk)

                if len(image_content) > MAX_IMAGE_SIZE:

                    raise serializers.ValidationError(
                        "Image size cannot exceed 10 MB."
                    )

            if not image_content:

                raise serializers.ValidationError(
                    "Downloaded image is empty."
                )

        finally:

            response.close()

        # Verify downloaded content.
        try:

            image = PILImage.open(
                BytesIO(image_content)
            )

            image_format = image.format

            image.verify()

        except Exception:

            raise serializers.ValidationError(
                "The provided URL does not contain a valid image."
            )

        if image_format not in ALLOWED_IMAGE_FORMATS:

            raise serializers.ValidationError(
                "Only JPEG, PNG, WEBP and GIF images are allowed."
            )

        extension = ALLOWED_IMAGE_FORMATS[image_format]

        filename = f"{uuid.uuid4().hex}.{extension}"

        return ContentFile(
            bytes(image_content),
            name=filename
        )

    except serializers.ValidationError:

        raise

    except requests.RequestException:

        raise serializers.ValidationError(
            f"Unable to download image from URL: {image_url}"
        )

    except Exception:

        raise serializers.ValidationError(
            f"Unable to process image URL: {image_url}"
        )


# ==========================================
# PRODUCT IMAGE SERIALIZER
# ==========================================

class ProductImageSerializer(serializers.ModelSerializer):

    image = serializers.SerializerMethodField()

    class Meta:

        model = ProductImage

        fields = [
            "id",
            "image"
        ]

    def get_image(self, obj):

        if not obj.image:
            return None

        request = self.context.get("request")

        image_url = obj.image.url

        if request:

            return request.build_absolute_uri(
                image_url
            )

        return image_url


# ==========================================
# PRODUCT SERIALIZER
# ==========================================

class ProductSerializer(serializers.ModelSerializer):

    product_images = ProductImageSerializer(
        many=True,
        read_only=True
    )

    # Affiliate Product URL is optional.
    product_url = serializers.URLField(
        required=False,
        allow_blank=True,
        default=""
    )

    # Uploaded image files.
    image_files = serializers.ListField(
        child=serializers.ImageField(),
        write_only=True,
        required=False,
        allow_empty=True
    )

    # Accept comma-separated string or list of URLs.
    image_urls = serializers.JSONField(
        write_only=True,
        required=False
    )

    class Meta:

        model = Product

        # Exclude legacy images field.
        # All images are returned through product_images.
        exclude = ["images"]

        read_only_fields = [
            "id",
            "slug",
            "discount_percentage",
            "in_stock",
            "created_at",
            "updated_at",

            # ==================================
            # TODAY'S TOP DEAL - 24 HOURS
            # ==================================

            "today_top_deal_start",
            "today_top_deal_end",
        ]

    # ======================================
    # NORMALIZE IMAGE URL INPUT
    # ======================================

    def normalize_image_urls(self, raw_urls):

        if raw_urls is None:
            return []

        if isinstance(raw_urls, str):

            raw_urls = raw_urls.replace(
                "\n",
                ","
            ).split(",")

        if not isinstance(raw_urls, list):

            raise serializers.ValidationError(
                "Image URLs must be a list or comma-separated string."
            )

        image_urls = []

        for url in raw_urls:

            if not isinstance(url, str):

                raise serializers.ValidationError(
                    "Each image URL must be a string."
                )

            url = url.strip()

            if not url:
                continue

            if len(url) > 2048:

                raise serializers.ValidationError(
                    "Image URL is too long."
                )

            validate_image_url(url)

            image_urls.append(url)

        return image_urls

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
                    "mrp": (
                        "Actual price must be greater than zero."
                    )
                })

            if selling_price < 0:

                raise serializers.ValidationError({
                    "selling_price": (
                        "Selling price cannot be negative."
                    )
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
            getattr(
                self.instance,
                "affiliate_enabled",
                False
            )
        )

        affiliate_platform = attrs.get(
            "affiliate_platform",
            getattr(
                self.instance,
                "affiliate_platform",
                ""
            )
        )

        commission_type = attrs.get(
            "commission_type",
            getattr(
                self.instance,
                "commission_type",
                "Percentage"
            )
        )

        commission_value = attrs.get(
            "commission_value",
            getattr(
                self.instance,
                "commission_value",
                Decimal("0")
            )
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

            if not affiliate_platform:

                errors["affiliate_platform"] = (
                    "Please select an affiliate platform."
                )

            if commission_value is None:

                errors["commission_value"] = (
                    "Commission value is required."
                )

        if errors:

            raise serializers.ValidationError(
                errors
            )

        # ----------------------------------
        # IMAGE VALIDATION
        # ----------------------------------

        image_files = attrs.get(
            "image_files",
            []
        )

        image_urls_provided = (
            "image_urls" in attrs
        )

        if image_urls_provided:

            image_urls = self.normalize_image_urls(
                attrs["image_urls"]
            )

            attrs["image_urls"] = image_urls

        else:

            image_urls = []

        # Existing ProductImage records.
        existing_image_count = 0

        if self.instance:

            existing_image_count = (
                self.instance.product_images.count()
            )

        total_images = (
            existing_image_count
            + len(image_files)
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
    # SAVE URL IMAGES TO PRODUCTIMAGE
    # ======================================

    def save_url_images(self, product, image_urls):

        for image_url in image_urls:

            image_file = download_product_image(
                image_url
            )

            ProductImage.objects.create(
                product=product,
                image=image_file
            )

    # ======================================
    # CREATE PRODUCT
    # ======================================

    @transaction.atomic
    def create(self, validated_data):

        image_files = validated_data.pop(
            "image_files",
            []
        )

        image_urls = validated_data.pop(
            "image_urls",
            []
        )

        # Never save image URLs in Product.images.
        validated_data.pop(
            "images",
            None
        )

        validated_data.setdefault(
            "product_url",
            ""
        )

        product = Product.objects.create(
            **validated_data
        )

        # Save uploaded files.
        for image_file in image_files:

            ProductImage.objects.create(
                product=product,
                image=image_file
            )

        # Download and save URL images.
        self.save_url_images(
            product,
            image_urls
        )

        return product

    # ======================================
    # UPDATE PRODUCT
    # ======================================

    @transaction.atomic
    def update(self, instance, validated_data):

        image_files = validated_data.pop(
            "image_files",
            []
        )

        image_urls = validated_data.pop(
            "image_urls",
            []
        )

        # Never update legacy images field.
        validated_data.pop(
            "images",
            None
        )

        for attr, value in validated_data.items():

            setattr(
                instance,
                attr,
                value
            )

        # Model save automatically initializes
        # the 24-hour timer when newly enabled.
        instance.save()

        # Add uploaded images.
        for image_file in image_files:

            ProductImage.objects.create(
                product=instance,
                image=image_file
            )

        # Download and add URL images.
        self.save_url_images(
            instance,
            image_urls
        )

        return instance
