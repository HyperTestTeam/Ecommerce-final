
from django.db import transaction, connection
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import generics, status
from rest_framework.parsers import (
    MultiPartParser,
    FormParser,
    JSONParser,
)
from rest_framework.permissions import (
    AllowAny,
    IsAdminUser,
)
from rest_framework.response import Response

from .models import Product, ProductImage
from .serializers import (
    ProductSerializer,
    ProductImageSerializer,
)


# ==========================================
# IMAGE CONFIGURATION
# ==========================================

MIN_PRODUCT_IMAGES = 3
MAX_PRODUCT_IMAGES = 6


# ==========================================
# COMMON IMAGE HELPERS
# ==========================================

def get_image_urls(value):

    if not value:
        return []

    if isinstance(value, list):
        values = value

    else:
        values = str(value).replace("\n", ",").split(",")

    return [
        str(url).strip()
        for url in values
        if str(url).strip()
    ]


def get_uploaded_images(request):
    """
    Frontend FormData key:
    uploaded_images
    """

    if hasattr(request.FILES, "getlist"):
        return request.FILES.getlist("uploaded_images")

    return []


def get_delete_image_ids(request):
    """
    Optional image IDs to delete during product update.
    Supports comma-separated IDs and lists.
    """

    value = request.data.get("delete_image_ids", [])

    if isinstance(value, str):

        return [
            item.strip()
            for item in value.split(",")
            if item.strip()
        ]

    if isinstance(value, (list, tuple)):

        return [
            str(item).strip()
            for item in value
            if str(item).strip()
        ]

    return []


def validate_product_image_count(total):

    if total < MIN_PRODUCT_IMAGES:

        return Response(
            {
                "error": (
                    f"Please add at least {MIN_PRODUCT_IMAGES} "
                    f"product images. Currently provided: {total}."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    if total > MAX_PRODUCT_IMAGES:

        return Response(
            {
                "error": (
                    f"You can upload a maximum of {MAX_PRODUCT_IMAGES} "
                    f"product images. Currently provided: {total}."
                )
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    return None


# ==========================================
# PREPARE SERIALIZER DATA
# ==========================================

def prepare_product_data(request):
    """
    Prepares serializer data for JSON and multipart requests.

    Frontend image fields:
    uploaded_images
    image_urls
    delete_image_ids

    Legacy frontend key 'images' is also accepted temporarily.
    It is converted to image_urls and never saved in Product.images.
    """

    data = {
        key: request.data.get(key)
        for key in request.data
    }

    # Uploaded files
    data["image_files"] = get_uploaded_images(request)

    # Support new frontend key.
    # Keep temporary compatibility with old frontend key.
    if "image_urls" in request.data:

        data["image_urls"] = request.data.get("image_urls")

    elif "images" in request.data:

        data["image_urls"] = request.data.get("images")

    # Never pass the legacy database field to the serializer.
    data.pop("images", None)

    return data


# ==========================================
# GET IMAGE URLS FROM REQUEST
# ==========================================

def get_request_image_urls(request):

    if "image_urls" in request.data:

        return get_image_urls(
            request.data.get("image_urls")
        )

    # Temporary compatibility for older frontend requests.
    if "images" in request.data:

        return get_image_urls(
            request.data.get("images")
        )

    return []


# ==========================================
# SHOP ALL - GET PRODUCTS + ADD PRODUCT
# ==========================================

class ProductListCreateAPIView(generics.ListCreateAPIView):

    serializer_class = ProductSerializer

    parser_classes = [
        JSONParser,
        MultiPartParser,
        FormParser,
    ]

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAdminUser()]

        return [AllowAny()]

    def get_queryset(self):

        queryset = Product.objects.prefetch_related(
            "product_images"
        ).order_by("-created_at")

        if (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            return queryset

        return queryset.filter(status=True)

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        uploaded_images = get_uploaded_images(request)

        image_urls = get_request_image_urls(request)

        total_images = (
            len(uploaded_images)
            + len(image_urls)
        )

        image_error = validate_product_image_count(
            total_images
        )

        if image_error:
            return image_error

        serializer = self.get_serializer(
            data=prepare_product_data(request)
        )

        serializer.is_valid(raise_exception=True)

        product = serializer.save()

        return Response(
            ProductSerializer(
                product,
                context={"request": request},
            ).data,
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# SINGLE PRODUCT - GET + UPDATE + DELETE
# ==========================================

class ProductDetailAPIView(generics.RetrieveUpdateDestroyAPIView):

    serializer_class = ProductSerializer

    lookup_field = "product_id"

    parser_classes = [
        JSONParser,
        MultiPartParser,
        FormParser,
    ]

    def get_permissions(self):

        if self.request.method in ["PUT", "PATCH", "DELETE"]:
            return [IsAdminUser()]

        return [AllowAny()]

    def get_queryset(self):

        queryset = Product.objects.prefetch_related(
            "product_images"
        )

        if (
            self.request.user.is_authenticated
            and self.request.user.is_staff
        ):
            return queryset

        return queryset.filter(status=True)

    @transaction.atomic
    def update(self, request, *args, **kwargs):

        partial = kwargs.pop("partial", False)

        instance = self.get_object()

        uploaded_images = get_uploaded_images(request)

        image_urls = get_request_image_urls(request)

        delete_ids = get_delete_image_ids(request)

        # ----------------------------------
        # 1. LOCK PRODUCT IMAGE RECORDS
        # ----------------------------------

        existing_images = ProductImage.objects.select_for_update().filter(
            product=instance
        )

        # ----------------------------------
        # 2. IDENTIFY REMAINING IMAGES
        # ----------------------------------

        if delete_ids:

            remaining_images = existing_images.exclude(
                id__in=delete_ids
            )

        else:

            remaining_images = existing_images

        remaining_uploaded_count = remaining_images.count()

        # ----------------------------------
        # 3. CALCULATE FINAL IMAGE COUNT
        # ----------------------------------

        total_images = (
            remaining_uploaded_count
            + len(uploaded_images)
            + len(image_urls)
        )

        image_error = validate_product_image_count(
            total_images
        )

        if image_error:
            return image_error

        # ----------------------------------
        # 4. DELETE SELECTED OLD IMAGES
        # ----------------------------------

        if delete_ids:

            ProductImage.objects.filter(
                product=instance,
                id__in=delete_ids,
            ).delete()

        # ----------------------------------
        # 5. VALIDATE UPDATED PRODUCT DATA
        # ----------------------------------

        serializer = self.get_serializer(
            instance,
            data=prepare_product_data(request),
            partial=partial,
        )

        serializer.is_valid(raise_exception=True)

        # ----------------------------------
        # 6. SAVE UPDATED PRODUCT + IMAGES
        # ----------------------------------

        product = serializer.save()

        return Response(
            ProductSerializer(
                product,
                context={"request": request},
            ).data,
            status=status.HTTP_200_OK,
        )

    # --------------------------------------
    # 7. SAFE PRODUCT DELETE
    # --------------------------------------

    @transaction.atomic
    def perform_destroy(self, instance):
        """
        If product has existing orders:
            Deactivate product instead of deleting it.
            Preserve order history, images and variants.

        If product has no existing orders:
            Delete its variants and permanently delete product.
        """

        # Lock product before performing delete/deactivation.
        product = Product.objects.select_for_update().get(
            pk=instance.pk
        )

        with connection.cursor() as cursor:

            # ----------------------------------
            # 1. CHECK EXISTING ORDER REFERENCES
            # ----------------------------------

            cursor.execute(
                """
                SELECT COUNT(*)
                FROM orders_orderitem
                WHERE product_id = %s
                """,
                [product.pk],
            )

            order_count = cursor.fetchone()[0]

            # ----------------------------------
            # 2. PRODUCT HAS EXISTING ORDERS
            # ----------------------------------

            if order_count > 0:

                # Do not delete order-related product data.
                # Preserve ProductImage and ProductVariant records.

                product.status = False

                product.save(
                    update_fields=["status"]
                )

                return

            # ----------------------------------
            # 3. NO ORDERS - DELETE VARIANTS
            # ----------------------------------

            cursor.execute(
                """
                DELETE FROM products_productvariant
                WHERE product_id = %s
                """,
                [product.pk],
            )

        # ----------------------------------
        # 4. PERMANENTLY DELETE PRODUCT
        # ----------------------------------

        # ProductImage records are handled by Django's
        # existing relationship deletion behavior.
        product.delete()


# ==========================================
# TRENDING NOW
# ==========================================

class TrendingProductsAPIView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [AllowAny]

    queryset = Product.objects.filter(
        status=True,
        is_trending=True,
    ).prefetch_related(
        "product_images"
    ).order_by("-created_at")


# ==========================================
# FLASH DEALS
# ==========================================

class FlashDealsAPIView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [AllowAny]

    queryset = Product.objects.filter(
        status=True,
        is_flash_deal=True,
        in_stock=True,
    ).prefetch_related(
        "product_images"
    ).order_by("-created_at")


# ==========================================
# MOST SHARED DEALS
# ==========================================

class MostSharedDealsAPIView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [AllowAny]

    queryset = Product.objects.filter(
        status=True,
        share_count__gt=0,
    ).prefetch_related(
        "product_images"
    ).order_by("-share_count")


# ==========================================
# TODAY'S TOP DEALS - 24 HOURS
# ==========================================

class TodayTopDealsAPIView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [AllowAny]

    def get_queryset(self):

        now = timezone.now()

        return Product.objects.filter(
            status=True,
            is_today_top_deal=True,
            today_top_deal_start__lte=now,
            today_top_deal_end__gt=now,
        ).prefetch_related(
            "product_images"
        ).order_by("-created_at")


# ==========================================
# BEST SELLERS
# ==========================================

class BestSellersAPIView(generics.ListAPIView):

    serializer_class = ProductSerializer

    permission_classes = [AllowAny]

    queryset = Product.objects.filter(
        status=True,
        is_best_seller=True,
    ).prefetch_related(
        "product_images"
    ).order_by("-created_at")


# ==========================================
# PRODUCT IMAGES - GET + UPLOAD
# ==========================================

class ProductImageListCreateAPIView(generics.ListCreateAPIView):

    queryset = ProductImage.objects.select_related(
        "product"
    ).all()

    serializer_class = ProductImageSerializer

    parser_classes = [
        MultiPartParser,
        FormParser,
    ]

    def get_permissions(self):

        if self.request.method == "POST":
            return [IsAdminUser()]

        return [AllowAny()]

    @transaction.atomic
    def create(self, request, *args, **kwargs):

        product_id = request.data.get("product_id")

        image = request.FILES.get("image")

        if not product_id or not image:

            return Response(
                {
                    "error": "Both product_id and image are required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(
            Product.objects.select_for_update(),
            product_id=product_id,
        )

        # Only ProductImage records are counted.
        current_count = ProductImage.objects.filter(
            product=product
        ).count()

        if current_count >= MAX_PRODUCT_IMAGES:

            return Response(
                {
                    "error": (
                        f"A product can have a maximum of "
                        f"{MAX_PRODUCT_IMAGES} images."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        product_image = ProductImage.objects.create(
            product=product,
            image=image,
        )

        serializer = self.get_serializer(
            product_image,
            context={"request": request},
        )

        return Response(
            serializer.data,
            status=status.HTTP_201_CREATED,
        )


# ==========================================
# GET IMAGES BY PRODUCT ID
# ==========================================

class ProductImagesByProductAPIView(generics.ListAPIView):

    serializer_class = ProductImageSerializer

    permission_classes = [AllowAny]

    def get_queryset(self):

        product_id = self.kwargs["product_id"]

        return ProductImage.objects.filter(
            product__product_id=product_id,
            product__status=True,
        ).select_related(
            "product"
        ).order_by("id")
