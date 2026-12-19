from unittest.mock import patch

from django.contrib.auth.models import User
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from affiliaters.models import AffiliateMember
from .models import Notification, UserProfile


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
