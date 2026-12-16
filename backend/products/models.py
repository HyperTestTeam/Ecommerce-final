
from decimal import Decimal

from django.db import models
from django.utils.text import slugify
from django.core.validators import MinValueValidator
from django.core.exceptions import ValidationError


class Product(models.Model):

    # =====================================
    # PRODUCT TYPES
    # =====================================

    PRODUCT_TYPE_CHOICES = [
        ("Regular Product", "Regular Product"),
        ("New Arrival", "New Arrival"),
        ("Trending", "Trending"),
        ("Flash Deal", "Flash Deal"),
        ("Top Deals Today", "Top Deals Today"),
        ("Best Seller", "Best Seller"),
    ]

    # =====================================
    # BASIC INFORMATION
    # =====================================

    product_id = models.CharField(max_length=50, unique=True)

    product_type = models.CharField(
        max_length=50,
        choices=PRODUCT_TYPE_CHOICES,
        default="Regular Product"
    )

    product_name = models.CharField(max_length=200)

    slug = models.SlugField(
        max_length=220,
        unique=True,
        blank=True
    )

    brand = models.CharField(max_length=100, blank=True)

    category = models.CharField(max_length=100)

    subcategory = models.CharField(max_length=100, blank=True)

    description = models.TextField(blank=True)

    # =====================================
    # PRODUCT DETAILS
    # =====================================

    quality_fabric_type = models.CharField(
        max_length=100,
        blank=True
    )

    sizes = models.CharField(
        max_length=200,
        blank=True,
        help_text="Example: XS, S, M, L, XL, XXL"
    )

    # =====================================
    # PRICING
    # =====================================

    mrp = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    selling_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    discount_percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0
    )

    # =====================================
    # PRODUCT IMAGE URLS
    # =====================================

    images = models.TextField(
        blank=True,
        help_text="Optional image URLs separated by commas"
    )

    # =====================================
    # STOCK DETAILS
    # =====================================

    stock_quantity = models.PositiveIntegerField(default=0)

    in_stock = models.BooleanField(default=False)

    # =====================================
    # AFFILIATE DETAILS
    # =====================================

    affiliate_enabled = models.BooleanField(default=False)

    product_url = models.URLField(
        blank=True,
        null=True,
        default="",
    )


    affiliate_platform = models.CharField(
        max_length=100,
        blank=True,
        verbose_name="Affiliate Platform"
    )

    COMMISSION_TYPE_CHOICES = [
        ("Percentage", "Percentage (%)"),
        ("Fixed", "Fixed Amount (₹)"),
    ]

    commission_type = models.CharField(
        max_length=20,
        choices=COMMISSION_TYPE_CHOICES,
        default="Percentage",
        verbose_name="Commission Type"
    )

    commission_value = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        validators=[
            MinValueValidator(Decimal("0")),
        ],
        verbose_name="Commission Value"
    )

    # =====================================
    # PRODUCT STATUS
    # =====================================

    status = models.BooleanField(default=True)

    # =====================================
    # TRENDING NOW
    # =====================================

    is_trending = models.BooleanField(
        default=False,
        verbose_name="Show in Trending Now"
    )

    # =====================================
    # FLASH DEALS
    # =====================================

    is_flash_deal = models.BooleanField(
        default=False,
        verbose_name="Enable Flash Deal"
    )

    flash_deal_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )

    flash_deal_start = models.DateTimeField(
        null=True,
        blank=True
    )

    flash_deal_end = models.DateTimeField(
        null=True,
        blank=True
    )

    # =====================================
    # MOST SHARED DEALS
    # =====================================

    share_count = models.PositiveIntegerField(default=0)

    # =====================================
    # TODAY'S TOP DEALS
    # =====================================

    is_today_top_deal = models.BooleanField(
        default=False,
        verbose_name="Show in Today's Top Deals"
    )

    # =====================================
    # BEST SELLERS
    # =====================================

    is_best_seller = models.BooleanField(
        default=False,
        verbose_name="Show in Best Sellers"
    )

    # =====================================
    # TIMESTAMPS
    # =====================================

    created_at = models.DateTimeField(auto_now_add=True)

    updated_at = models.DateTimeField(auto_now=True)

    # =====================================
    # MODEL VALIDATION
    # =====================================

    def clean(self):

        super().clean()

        if self.product_url is None:
            self.product_url = ""

        # Commission must not be negative
        if self.commission_value is not None:

            if self.commission_value < Decimal("0"):

                raise ValidationError({
                    "commission_value": (
                        "Commission value cannot be negative."
                    )
                })

        # Percentage commission must be between 0 and 100
        if self.commission_type == "Percentage":

            if self.commission_value > Decimal("100"):

                raise ValidationError({
                    "commission_value": (
                        "Percentage commission cannot exceed 100%."
                    )
                })

        # Validate commission type
        valid_commission_types = [
            choice[0]
            for choice in self.COMMISSION_TYPE_CHOICES
        ]

        if self.commission_type not in valid_commission_types:

            raise ValidationError({
                "commission_type": "Please select a valid commission type."
            })

    # =====================================
    # SAVE METHOD
    # =====================================

    def save(self, *args, **kwargs):

        # Validate model fields before saving
        self.full_clean()

        # Generate unique slug
        if not self.slug:

            base_slug = slugify(self.product_name) or "product"
            unique_slug = base_slug
            counter = 1

            while Product.objects.filter(
                slug=unique_slug
            ).exclude(pk=self.pk).exists():

                unique_slug = f"{base_slug}-{counter}"
                counter += 1

            self.slug = unique_slug

        # Calculate discount automatically
        if self.mrp and self.mrp > 0:

            discount = (
                (self.mrp - self.selling_price) / self.mrp
            ) * Decimal("100")

            self.discount_percentage = max(
                Decimal("0"),
                min(Decimal("100"), discount)
            )

        # Update stock status
        self.in_stock = self.stock_quantity > 0

        super().save(*args, **kwargs)

    def __str__(self):
        return self.product_name

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Product"
        verbose_name_plural = "Products"


# =========================================
# AFFILIATE PLATFORMS
# =========================================

class AffiliatePlatform(models.Model):

    name = models.CharField(
        max_length=100,
        unique=True
    )

    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["name"]
        verbose_name = "Affiliate Platform"
        verbose_name_plural = "Affiliate Platforms"

    def __str__(self):
        return self.name


# =========================================
# PROXY MODELS FOR ADMIN SECTIONS
# =========================================

class TrendingNow(Product):

    class Meta:
        proxy = True
        verbose_name = "Trending Now"
        verbose_name_plural = "Trending Now"


class FlashDeals(Product):

    class Meta:
        proxy = True
        verbose_name = "Flash Deal"
        verbose_name_plural = "Flash Deals"


class MostSharedDeals(Product):

    class Meta:
        proxy = True
        verbose_name = "Most Shared Deal"
        verbose_name_plural = "Most Shared Deals"


class TodayTopDeals(Product):

    class Meta:
        proxy = True
        verbose_name = "Today's Top Deal"
        verbose_name_plural = "Today's Top Deals"


class BestSellers(Product):

    class Meta:
        proxy = True
        verbose_name = "Best Seller"
        verbose_name_plural = "Best Sellers"


# =========================================
# MULTIPLE PRODUCT IMAGES
# =========================================

class ProductImage(models.Model):

    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="product_images"
    )

    image = models.ImageField(
        upload_to="products/"
    )

    def __str__(self):
        return f"{self.product.product_name} Image"

    class Meta:
        verbose_name = "Product Image"
        verbose_name_plural = "Product Images"
