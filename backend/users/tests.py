from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.contrib.auth.models import User
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from affiliaters.models import AffiliateMember
from products.models import Product
from .models import Notification, Order, UserProfile


class SignupRoleDuplicateTests(APITestCase):
    def setUp(self):
        self.signup_url = reverse("signup")
        self.base_data = {
            "name": "Test Customer",
            "email": "same@example.test",
            "phone": "9876543210",
            "password": "ValidPassword!234",
        }

    def test_same_email_can_register_once_per_role(self):
        customer_res = self.client.post(
            self.signup_url,
            {**self.base_data, "role": "customer"},
            format="json",
        )
        self.assertEqual(customer_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            UserProfile.objects.get(user__email=self.base_data["email"]).role,
            "customer",
        )

        duplicate_customer = self.client.post(
            self.signup_url,
            {
                **self.base_data,
                "phone": "9876543211",
                "role": "customer",
            },
            format="json",
        )
        self.assertEqual(
            duplicate_customer.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            duplicate_customer.data["error"],
            "This email is already registered.",
        )

        affiliate_res = self.client.post(
            self.signup_url,
            {
                **self.base_data,
                "role": "affiliate",
            },
            format="json",
        )
        self.assertEqual(affiliate_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            UserProfile.objects.filter(
                user__email=self.base_data["email"],
                role="affiliate",
            ).count(),
            1,
        )
        duplicate_affiliate = self.client.post(
            self.signup_url,
            {
                **self.base_data,
                "role": "affiliate",
            },
            format="json",
        )
        self.assertEqual(
            duplicate_affiliate.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
        self.assertEqual(
            duplicate_affiliate.data["error"],
            "This email is already registered.",
        )
        self.assertEqual(
            User.objects.filter(email=self.base_data["email"]).count(),
            2,
        )
        self.assertEqual(
            User.objects.filter(email=self.base_data["email"])
            .values_list("username", flat=True)
            .distinct()
            .count(),
            2,
        )


class SeparateAnnouncementTests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username="admin@zaylo.test",
            email="admin@zaylo.test",
            password="StrongPassword123!",
            is_staff=True,
            is_superuser=True,
        )
        self.customer_user = User.objects.create_user(
            username="customer@zaylo.test",
            email="customer@zaylo.test",
            password="StrongPassword123!",
            first_name="Priya",
        )
        UserProfile.objects.create(
            user=self.customer_user,
            phone="9876543210",
            role="customer",
        )
        self.affiliate_member = AffiliateMember.objects.create(
            source_applicant_id=31,
            full_name="radha",
            email="lakshmiradha030@gmail.com",
            mobile_number="9876543211",
            email_verified=True,
        )
        self.send_url = reverse("send-notification")
        self.sent_url = reverse("sent-announcements")
        self.list_url = reverse("notifications-list")

    @patch("users.views.sync_affiliate_members_safely", return_value={"synced": True, "error": ""})
    def test_send_announcement_for_customers_only(self, _mock_sync):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.post(
            self.send_url,
            {
                "title": "Customer Sale",
                "message": "20% off for customers.",
                "recipient_type": "customer",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["target_audience"], "customer")
        self.assertEqual(res.data["customers_count"], 1)
        self.assertEqual(res.data["affiliates_count"], 0)
        self.assertEqual(Notification.objects.filter(recipient=self.customer_user).count(), 1)
        self.assertEqual(Notification.objects.filter(recipient_affiliate=self.affiliate_member).count(), 0)

        sent_res = self.client.get(self.sent_url)
        self.assertEqual(sent_res.status_code, status.HTTP_200_OK)
        self.assertEqual(sent_res.data["announcements"][0]["recipient_role"], "customer")
        self.assertEqual(sent_res.data["announcements"][0]["target_audience"], "customer")

    @patch("users.views.sync_affiliate_members_safely", return_value={"synced": True, "error": ""})
    def test_send_announcement_for_zp_affiliates_only(self, _mock_sync):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.post(
            self.send_url,
            {
                "title": "Affiliate Commission Bonus",
                "message": "Extra commission this weekend.",
                "recipient_type": "zp-affiliate",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["target_audience"], "zp-affiliate")
        self.assertEqual(res.data["customers_count"], 0)
        self.assertEqual(res.data["affiliates_count"], 1)
        self.assertEqual(Notification.objects.filter(recipient=self.customer_user).count(), 0)
        self.assertEqual(Notification.objects.filter(recipient_affiliate=self.affiliate_member).count(), 1)

        # Customer must not receive ZP-Affiliate-only notifications
        self.client.force_authenticate(user=self.customer_user)
        cust_res = self.client.get(self.list_url)
        self.assertEqual(cust_res.status_code, status.HTTP_200_OK)
        self.assertEqual(cust_res.data["total"], 0)

        # Admin sent history exposes recipient_role = zp-affiliate for ZayloPe sync
        self.client.force_authenticate(user=self.admin_user)
        sent_res = self.client.get(self.sent_url)
        self.assertEqual(sent_res.status_code, status.HTTP_200_OK)
        self.assertEqual(sent_res.data["announcements"][0]["recipient_role"], "zp-affiliate")
        self.assertEqual(sent_res.data["announcements"][0]["target_audience"], "zp-affiliate")
        self.assertEqual(sent_res.data["announcements"][0]["recipient_name"], "radha")

    @patch("users.views.sync_affiliate_members_safely", return_value={"synced": True, "error": ""})
    def test_send_announcement_for_all_includes_customers_and_zp_affiliates(self, _mock_sync):
        self.client.force_authenticate(user=self.admin_user)
        res = self.client.post(
            self.send_url,
            {
                "title": "Store Holiday Notice",
                "message": "Shipping resumes Monday.",
                "recipient_type": "all",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data["target_audience"], "all")
        self.assertEqual(res.data["customers_count"], 1)
        self.assertEqual(res.data["affiliates_count"], 1)
        self.assertEqual(res.data["recipients_count"], 2)

    @patch("users.views.sync_affiliate_members_safely", return_value={"synced": True, "error": ""})
    def test_sent_announcements_visible_to_all_admins(self, _mock_sync):
        second_admin = User.objects.create_user(
            username="admin2@zaylo.test",
            email="admin2@zaylo.test",
            password="StrongPassword123!",
            is_staff=True,
            is_superuser=True,
        )
        self.client.force_authenticate(user=self.admin_user)
        send_res = self.client.post(
            self.send_url,
            {
                "title": "Cross-Admin Notice",
                "message": "Visible to every admin.",
                "recipient_type": "customer",
            },
            format="json",
        )
        self.assertEqual(send_res.status_code, status.HTTP_201_CREATED)

        self.client.force_authenticate(user=second_admin)
        sent_res = self.client.get(self.sent_url)
        self.assertEqual(sent_res.status_code, status.HTTP_200_OK)
        self.assertEqual(sent_res.data["total"], 1)
        self.assertEqual(sent_res.data["announcements"][0]["title"], "Cross-Admin Notice")

    @override_settings(ZAYLOPE_AFFILIATE_API_KEY="sync-key-123")
    def test_sent_announcements_allows_valid_zaylope_sync_key(self):
        unauth_res = self.client.get(self.sent_url)
        self.assertEqual(unauth_res.status_code, status.HTTP_401_UNAUTHORIZED)

        Notification.objects.create(
            sender=self.admin_user,
            recipient_affiliate=self.affiliate_member,
            target_audience="zp-affiliate",
            title="Key Auth Notice",
            message="Accessible to ZayloPe sync.",
            notification_type="announcement",
        )
        key_res = self.client.get(self.sent_url, HTTP_X_ZAYLOPE_AFFILIATE_KEY="sync-key-123")
        self.assertEqual(key_res.status_code, status.HTTP_200_OK)
        self.assertEqual(key_res.data["total"], 1)
        self.assertEqual(key_res.data["announcements"][0]["title"], "Key Auth Notice")


class DuplicateEmailAndUsernameLoginTests(APITestCase):
    def setUp(self):
        self.login_url = reverse("login")
        self.customer_user = User.objects.create_user(
            username="shared@zaylo.test",
            email="shared@zaylo.test",
            password="CustomerPassword123!",
            first_name="Customer",
        )
        self.staff_user = User.objects.create_user(
            username="zaylo_admin",
            email="shared@zaylo.test",
            password="AdminPassword123!",
            is_staff=True,
            is_superuser=True,
        )

    def test_login_succeeds_for_secondary_account_with_shared_email(self):
        res = self.client.post(
            self.login_url,
            {"email": "shared@zaylo.test", "password": "AdminPassword123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["id"], self.staff_user.id)
        self.assertEqual(res.data["user"]["role"], "admin")

        customer_res = self.client.post(
            self.login_url,
            {"email": "shared@zaylo.test", "password": "CustomerPassword123!"},
            format="json",
        )
        self.assertEqual(customer_res.status_code, status.HTTP_200_OK)
        self.assertEqual(customer_res.data["user"]["id"], self.customer_user.id)

    def test_login_accepts_username_in_email_field(self):
        res = self.client.post(
            self.login_url,
            {"email": "zaylo_admin", "password": "AdminPassword123!"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["user"]["id"], self.staff_user.id)


@override_settings(
    ZAYLOPE_AFFILIATE_API_URL="https://hypertest-venu.onrender.com/api/v1/applicants/affiliate-members/export/",
    ZAYLOPE_AFFILIATE_API_KEY="sync-key-123",
)
class AffiliateOrderCommissionDispatchTests(APITestCase):
    def setUp(self):
        self.admin_user = User.objects.create_user(
            username="dispatch.admin@zaylo.test",
            email="dispatch.admin@zaylo.test",
            password="StrongPassword123!",
            is_staff=True,
            is_superuser=True,
        )
        self.customer_user = User.objects.create_user(
            username="buyer@zaylo.test",
            email="buyer@zaylo.test",
            password="StrongPassword123!",
            first_name="Buyer",
        )
        self.pct_product = Product.objects.create(
            product_id="PROD-PCT-1",
            product_name="Silk Kurta",
            category="Fashion",
            mrp=Decimal("2000.00"),
            selling_price=Decimal("1000.00"),
            stock_quantity=10,
            in_stock=True,
            affiliate_enabled=True,
            commission_type="Percentage",
            commission_value=Decimal("15.00"),
        )
        self.fixed_product = Product.objects.create(
            product_id="PROD-FIX-2",
            product_name="Watch",
            category="Accessories",
            mrp=Decimal("1500.00"),
            selling_price=Decimal("1200.00"),
            stock_quantity=5,
            in_stock=True,
            affiliate_enabled=True,
            commission_type="Fixed",
            commission_value=Decimal("50.00"),
        )
        self.orders_url = reverse("user-orders")

    @patch("users.views.requests.post")
    def test_affiliate_commission_credited_only_once_on_dispatch(self, mock_post):
        mock_resp = MagicMock()
        mock_resp.status_code = 201
        mock_resp.content = b'{"success": true, "credited": true, "amount": "400.00"}'
        mock_resp.json.return_value = {
            "success": True,
            "credited": True,
            "amount": "400.00",
        }
        mock_post.return_value = mock_resp

        self.client.force_authenticate(user=self.customer_user)
        create_res = self.client.post(
            self.orders_url,
            {
                "order_for": "myself",
                "recipient_name": "Buyer",
                "recipient_email": "buyer@zaylo.test",
                "recipient_phone": "9876543210",
                "delivery_address": "123 Market Road, Hyderabad",
                "items": [
                    {
                        "product_id": "PROD-PCT-1",
                        "product_name": "Silk Kurta",
                        "price": 1000,
                        "quantity": 2,
                    },
                    {
                        "product_id": "PROD-FIX-2",
                        "product_name": "Watch",
                        "price": 1200,
                        "quantity": 2,
                    },
                ],
                "subtotal": "4400.00",
                "total_amount": "4400.00",
                "payment_status": "Paid",
                "affiliate_membership_id": "ZP-MEM-000012",
                "affiliate_link_token": "tok_abc123",
                "affiliate_ref": "tok_abc123",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        order_id = create_res.data["order"]["id"]
        # 2 * (1000 * 15%) + 2 * 50 = 300 + 100 = 400.00
        self.assertEqual(
            Decimal(str(create_res.data["order"]["affiliate_commission_amount"])),
            Decimal("400.00"),
        )
        self.assertFalse(create_res.data["order"]["affiliate_commission_credited"])
        self.assertEqual(mock_post.call_count, 0)

        # Updating to Packed must not credit yet
        self.client.force_authenticate(user=self.admin_user)
        update_url = reverse("admin-update-order", args=[order_id])
        packed_res = self.client.patch(
            update_url,
            {"shipment_status": "Packed"},
            format="json",
        )
        self.assertEqual(packed_res.status_code, status.HTTP_200_OK)
        self.assertFalse(packed_res.data["order"]["affiliate_commission_credited"])
        self.assertEqual(mock_post.call_count, 0)

        # Updating to Dispatched must credit ZayloPe once
        dispatched_res = self.client.patch(
            update_url,
            {"shipment_status": "Dispatched", "courier_name": "Delhivery"},
            format="json",
        )
        self.assertEqual(dispatched_res.status_code, status.HTTP_200_OK)
        self.assertTrue(dispatched_res.data["order"]["affiliate_commission_credited"])
        self.assertTrue(dispatched_res.data["commission_sync"]["credited"])
        self.assertEqual(mock_post.call_count, 1)
        self.assertEqual(
            mock_post.call_args.args[0],
            "https://hypertest-venu.onrender.com/api/v1/registrations/affiliate/commissions/credit/",
        )
        self.assertEqual(
            mock_post.call_args.kwargs["headers"]["X-ZayloPe-Affiliate-Key"],
            "sync-key-123",
        )
        self.assertEqual(
            mock_post.call_args.kwargs["json"]["commission_amount"],
            "400.00",
        )
        self.assertEqual(
            mock_post.call_args.kwargs["json"]["membership_id"],
            "ZP-MEM-000012",
        )

        # Updating to Delivered must NOT double-credit
        delivered_res = self.client.patch(
            update_url,
            {"shipment_status": "Delivered"},
            format="json",
        )
        self.assertEqual(delivered_res.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_post.call_count, 1)


@override_settings(
    ZAYLOPE_AFFILIATE_API_URL="https://hypertest-venu.onrender.com/api/v1/applicants/affiliate-members/export/",
    ZAYLOPE_AFFILIATE_API_KEY="coupon-key-123",
)
class ZayloPeCouponCheckoutTests(APITestCase):
    def setUp(self):
        self.customer_user = User.objects.create_user(
            username="coupon.buyer@zaylo.test",
            email="coupon.buyer@zaylo.test",
            password="StrongPassword123!",
            first_name="Coupon Buyer",
        )
        self.validate_url = reverse("validate-coupon")
        self.orders_url = reverse("user-orders")

    @patch("users.views.requests.post")
    def test_validate_zaylope_coupon_applies_15_percent_and_redeems_on_order(self, mock_post):
        validate_resp = MagicMock()
        validate_resp.status_code = 200
        validate_resp.content = b'{"success": true, "valid": true, "coupon_code": "ZP-ABC1234567", "discount_percent": 15, "available_coins": 2000}'
        validate_resp.json.return_value = {
            "success": True,
            "valid": True,
            "coupon_code": "ZP-ABC1234567",
            "discount_percent": 15,
            "available_coins": 2000,
        }

        redeem_resp = MagicMock()
        redeem_resp.status_code = 200
        redeem_resp.content = b'{"success": true, "redeemed": true, "status": "EXPIRED", "coins_deducted": 150, "remaining_coins": 1850}'
        redeem_resp.json.return_value = {
            "success": True,
            "redeemed": True,
            "status": "EXPIRED",
            "coins_deducted": 150,
            "remaining_coins": 1850,
        }
        mock_post.side_effect = [validate_resp, redeem_resp]

        self.client.force_authenticate(user=self.customer_user)
        val_res = self.client.post(
            self.validate_url,
            {"coupon_code": "ZP-ABC1234567", "subtotal": 1000},
            format="json",
        )
        self.assertEqual(val_res.status_code, status.HTTP_200_OK)
        self.assertTrue(val_res.data["valid"])
        self.assertEqual(val_res.data["discount"], 150)
        self.assertEqual(val_res.data["coupon"]["value"], 15)
        self.assertEqual(
            mock_post.call_args_list[0].args[0],
            "https://hypertest-venu.onrender.com/api/v1/registrations/coupons/validate/",
        )

        order_res = self.client.post(
            self.orders_url,
            {
                "order_for": "myself",
                "recipient_name": "Coupon Buyer",
                "recipient_email": "coupon.buyer@zaylo.test",
                "recipient_phone": "9876543210",
                "delivery_address": "123 Market Road, Hyderabad",
                "items": [
                    {
                        "product_id": "PROD-1",
                        "product_name": "Zaylo Tee",
                        "price": 1000,
                        "quantity": 1,
                    }
                ],
                "subtotal": "1000.00",
                "coupon_code": "ZP-ABC1234567",
                "coupon_source": "zaylope",
                "discount_amount": "150.00",
                "shipping_fee": "79.00",
                "total_amount": "929.00",
                "payment_status": "Paid",
            },
            format="json",
        )
        self.assertEqual(order_res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(
            mock_post.call_args_list[1].args[0],
            "https://hypertest-venu.onrender.com/api/v1/registrations/coupons/redeem/",
        )
        self.assertEqual(
            mock_post.call_args_list[1].kwargs["json"]["coupon_code"],
            "ZP-ABC1234567",
        )
        self.assertEqual(
            mock_post.call_args_list[1].kwargs["json"]["discount_amount"],
            "150.00",
        )
