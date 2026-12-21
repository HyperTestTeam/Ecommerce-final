
from django.urls import path

from .views import (
    ProductListCreateAPIView,
    ProductDetailAPIView,
    ProductImageListCreateAPIView,
    ProductImagesByProductAPIView,
    TrendingProductsAPIView,
    FlashDealsAPIView,
    MostSharedDealsAPIView,
    TodayTopDealsAPIView,
    BestSellersAPIView,
)


urlpatterns = [

    # =====================================
    # SHOP ALL - GET ALL / ADD PRODUCT
    # =====================================

    path(
        "products/",
        ProductListCreateAPIView.as_view(),
        name="product-list-create",
    ),

    # =====================================
    # TRENDING NOW
    # =====================================

    path(
        "products/trending/",
        TrendingProductsAPIView.as_view(),
        name="trending-products",
    ),

    # =====================================
    # FLASH DEALS
    # =====================================

    path(
        "products/flash-deals/",
        FlashDealsAPIView.as_view(),
        name="flash-deals",
    ),

    # =====================================
    # MOST SHARED DEALS
    # =====================================

    path(
        "products/most-shared/",
        MostSharedDealsAPIView.as_view(),
        name="most-shared-deals",
    ),

    # =====================================
    # TODAY'S TOP DEALS
    # =====================================

    path(
        "products/today-top-deals/",
        TodayTopDealsAPIView.as_view(),
        name="today-top-deals",
    ),

    # =====================================
    # BEST SELLERS
    # =====================================

    path(
        "products/best-sellers/",
        BestSellersAPIView.as_view(),
        name="best-sellers",
    ),

    # =====================================
    # PRODUCT IMAGES
    # =====================================

    path(
        "product-images/",
        ProductImageListCreateAPIView.as_view(),
        name="product-image-list-create",
    ),

    # =====================================
    # IMAGES BY PRODUCT ID
    # =====================================

    path(
        "products/<str:product_id>/images/",
        ProductImagesByProductAPIView.as_view(),
        name="product-images-by-product",
    ),

    # =====================================
    # SINGLE PRODUCT - GET / UPDATE / DELETE
    # =====================================

    path(
        "products/<str:product_id>/",
        ProductDetailAPIView.as_view(),
        name="product-detail",
    ),
]
