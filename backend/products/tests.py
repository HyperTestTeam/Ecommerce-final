from decimal import Decimal
from django.contrib.auth import get_user_model
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient

from .models import Product


User = get_user_model()


@override_settings(ALLOWED_HOSTS=["localhost", "127.0.0.1", "testserver"])
class ProductAffiliateUrlTests(TestCase):
    """Tests ensuring affiliate product_url is optional on create and update."""

    def setUp(self):
        self.admin = User.objects.create_user(
            username="admin_test",
            email="admin_test@example.com",
            password="StrongPassword123!",
            is_staff=True,
            is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.admin)

    def _base_payload(self, product_id="TEST-PROD-1"):
        return {
            "product_id": product_id,
            "product_name": "Cotton Kurta",
            "description": "Soft cotton kurta",
            "category": "Fashion",
            "subcategory": "Men",
            "mrp": "1200",
            "selling_price": "899",
            "stock_quantity": "15",
            "quality_fabric_type": "Cotton",
            "sizes": "M, L, XL",
            "product_type": "Regular Product",
            "affiliate_enabled": "true",
            "affiliate_platform": "ZayloPe",
            "commission_type": "Percentage",
            "commission_value": "10",
            "status": "true",
            "is_trending": "false",
            "is_flash_deal": "false",
            "is_today_top_deal": "false",
            "is_best_seller": "false",
            "images": (
                "https://example.com/1.jpg,"
                "https://example.com/2.jpg,"
                "https://example.com/3.jpg"
            ),
        }

    def test_create_affiliate_product_without_product_url(self):
        response = self.client.post(
            "/api/products/",
            self._base_payload("TEST-NO-URL"),
            format="multipart",
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["product_url"], "")
        self.assertTrue(response.data["affiliate_enabled"])

    def test_create_affiliate_product_with_blank_product_url(self):
        payload = self._base_payload("TEST-BLANK-URL")
        payload["product_url"] = ""
        response = self.client.post("/api/products/", payload, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data["product_url"], "")

    def test_create_affiliate_product_with_valid_product_url(self):
        payload = self._base_payload("TEST-VALID-URL")
        payload["product_url"] = "https://example.com/affiliate/item"
        response = self.client.post("/api/products/", payload, format="multipart")
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            response.data["product_url"],
            "https://example.com/affiliate/item",
        )

    def test_update_product_when_db_product_url_is_null(self):
        product = Product.objects.create(
            product_id="TEST-NULL-URL",
            product_name="Null URL Product",
            category="Fashion",
            mrp=Decimal("1000.00"),
            selling_price=Decimal("700.00"),
            stock_quantity=5,
            images="https://example.com/1.jpg,https://example.com/2.jpg,https://example.com/3.jpg",
            affiliate_enabled=True,
            affiliate_platform="ZayloPe",
            commission_type="Percentage",
            commission_value=Decimal("10.00"),
            product_url=None,
        )
        Product.objects.filter(pk=product.pk).update(product_url=None)

        response = self.client.patch(
            f"/api/products/{product.product_id}/",
            {"product_name": "Updated Product Name"},
            format="multipart",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["product_name"], "Updated Product Name")
