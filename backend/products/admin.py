
from django.contrib import admin

from .models import (
    Product,
    ProductImage,
    AffiliatePlatform,
    TrendingNow,
    FlashDeals,
    MostSharedDeals,
    TodayTopDeals,
    BestSellers,
)


# =========================================
# MULTIPLE PRODUCT IMAGE UPLOAD
# =========================================

class ProductImageInline(admin.TabularInline):

    model = ProductImage

    extra = 3
    min_num = 3
    max_num = 6

    validate_min = True
    validate_max = True

    fields = ("image",)

    verbose_name = "Product Image"
    verbose_name_plural = "Product Images"


# =========================================
# COMMON PRODUCT ADMIN
# =========================================

class BaseProductAdmin(admin.ModelAdmin):

    inlines = [ProductImageInline]

    list_display = (
        "product_id",
        "product_name",
        "product_type",
        "category",
        "mrp",
        "selling_price",
        "discount_percentage",
        "stock_quantity",
        "in_stock",
        "affiliate_enabled",
        "commission_display",
        "status",
    )

    search_fields = (
        "product_id",
        "product_name",
        "brand",
        "category",
        "affiliate_platform",
    )

    list_per_page = 20

    readonly_fields = (
        "discount_percentage",
        "in_stock",
        "created_at",
        "updated_at",
    )

    fieldsets = (

        # =================================
        # BASIC INFORMATION
        # =================================

        ("Basic Information", {
            "fields": (
                "product_id",
                "product_type",
                "product_name",
                "slug",
                "brand",
                "category",
                "subcategory",
                "description",
            )
        }),

        # =================================
        # PRODUCT DETAILS
        # =================================

        ("Product Details", {
            "fields": (
                "quality_fabric_type",
                "sizes",
                "images",
            )
        }),

        # =================================
        # PRICING DETAILS
        # =================================

        ("Pricing Details", {
            "fields": (
                "mrp",
                "selling_price",
                "discount_percentage",
            )
        }),

        # =================================
        # STOCK DETAILS
        # =================================

        ("Stock Details", {
            "fields": (
                "stock_quantity",
                "in_stock",
            )
        }),

        # =================================
        # AFFILIATE DETAILS
        # =================================

        ("Affiliate Details", {
            "classes": ("collapse",),
            "fields": (
                "affiliate_enabled",
                "product_url",
                "affiliate_platform",
                "commission_type",
                "commission_value",
            )
        }),

        # =================================
        # PRODUCT STATUS
        # =================================

        ("Product Status", {
            "fields": (
                "status",
                "created_at",
                "updated_at",
            )
        }),

        # =================================
        # DEALS & PROMOTIONS
        # =================================

        ("Deals & Promotions", {
            "fields": (
                "is_trending",
                "is_flash_deal",
                "flash_deal_price",
                "flash_deal_start",
                "flash_deal_end",
                "share_count",
                "is_today_top_deal",
                "is_best_seller",
            )
        }),
    )

    # =====================================
    # COMMISSION DISPLAY
    # =====================================

    @admin.display(description="Commission")
    def commission_display(self, obj):

        if not obj.affiliate_enabled:
            return "Not Enabled"

        if obj.commission_type == "Percentage":
            return f"{obj.commission_value}%"

        return f"₹{obj.commission_value}"


# =========================================
# MAIN PRODUCTS
# =========================================

@admin.register(Product)
class ProductAdmin(BaseProductAdmin):

    list_filter = (
        "product_type",
        "category",
        "in_stock",
        "affiliate_enabled",
        "affiliate_platform",
        "commission_type",
        "status",
        "is_trending",
        "is_flash_deal",
        "is_today_top_deal",
        "is_best_seller",
    )


# =========================================
# AFFILIATE PLATFORMS
# =========================================

@admin.register(AffiliatePlatform)
class AffiliatePlatformAdmin(admin.ModelAdmin):

    list_display = (
        "name",
        "is_active",
        "created_at",
    )

    search_fields = (
        "name",
    )

    list_filter = (
        "is_active",
    )

    list_editable = (
        "is_active",
    )

    readonly_fields = (
        "created_at",
    )


# =========================================
# TRENDING NOW
# =========================================

@admin.register(TrendingNow)
class TrendingNowAdmin(BaseProductAdmin):

    list_display = (
        "product_id",
        "product_name",
        "category",
        "selling_price",
        "in_stock",
        "status",
    )

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            is_trending=True
        )


# =========================================
# FLASH DEALS
# =========================================

@admin.register(FlashDeals)
class FlashDealsAdmin(BaseProductAdmin):

    list_display = (
        "product_id",
        "product_name",
        "selling_price",
        "flash_deal_price",
        "flash_deal_start",
        "flash_deal_end",
        "status",
    )

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            is_flash_deal=True
        )


# =========================================
# MOST SHARED DEALS
# =========================================

@admin.register(MostSharedDeals)
class MostSharedDealsAdmin(BaseProductAdmin):

    list_display = (
        "product_id",
        "product_name",
        "category",
        "selling_price",
        "share_count",
        "status",
    )

    ordering = ("-share_count",)

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            share_count__gt=0
        )


# =========================================
# TODAY'S TOP DEALS
# =========================================

@admin.register(TodayTopDeals)
class TodayTopDealsAdmin(BaseProductAdmin):

    list_display = (
        "product_id",
        "product_name",
        "category",
        "selling_price",
        "is_today_top_deal",
        "status",
    )

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            is_today_top_deal=True
        )


# =========================================
# BEST SELLERS
# =========================================

@admin.register(BestSellers)
class BestSellersAdmin(BaseProductAdmin):

    list_display = (
        "product_id",
        "product_name",
        "category",
        "selling_price",
        "is_best_seller",
        "status",
    )

    list_filter = (
        "category",
        "status",
        "in_stock",
        "is_best_seller",
    )

    def get_queryset(self, request):

        return super().get_queryset(request).filter(
            is_best_seller=True
        )


# =========================================
# PRODUCT IMAGE ADMIN
# =========================================

@admin.register(ProductImage)
class ProductImageAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "product",
        "image",
    )

    search_fields = (
        "product__product_name",
        "product__product_id",
    )
