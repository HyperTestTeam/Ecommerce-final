from unittest.mock import MagicMock, patch

import requests
from django.contrib.auth.models import User
from django.core.cache import cache
from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import AffiliateMember


def _mock_response(status_code=200, payload=None):
    response = MagicMock()
    response.status_code = status_code
    response.json.return_value = payload
    if status_code >= 400:
        http_error = requests.exceptions.HTTPError(f"HTTP {status_code}")
        http_error.response = response
        response.raise_for_status.side_effect = http_error
    else:
        response.raise_for_status.return_value = None
    return response


@override_settings(
    ZAYLOPE_AFFILIATE_API_URL="https://hypertest-venu.onrender.com/api/v1/applicants/affiliate-members/export/",
    ZAYLOPE_AFFILIATE_API_KEY="test-sync-key",
    ZAYLOPE_AFFILIATE_API_TIMEOUT=10,
)
class AffiliateMembersSyncTests(APITestCase):
    def setUp(self):
        cache.clear()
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
        )
        self.list_url = reverse("affiliate-members-list")
        self.sync_url = reverse("sync-affiliates")

    def test_non_admin_cannot_access_affiliate_endpoints(self):
        self.client.force_authenticate(user=self.customer_user)
        self.assertEqual(self.client.get(self.list_url).status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(self.client.post(self.sync_url, {}).status_code, status.HTTP_403_FORBIDDEN)

    @patch("affiliaters.services.requests.get")
    def test_list_endpoint_auto_syncs_latest_affiliates_and_handles_nulls(self, mock_get):
        AffiliateMember.objects.create(
            source_applicant_id=29,
            full_name="Old Name",
            email="old@gmail.com",
            mobile_number="9999999999",
        )
        mock_get.return_value = _mock_response(
            200,
            {
                "count": 2,
                "results": [
                    {
                        "id": 31,
                        "full_name": "radha",
                        "email": "lakshmiradha030@gmail.com",
                        "mobile_number": "9876543210",
                        "gender": None,
                        "whatsapp_link": None,
                        "mobile_verified": False,
                        "email_verified": True,
                        "created_at": "2026-12-16T19:27:00+05:30",
                    },
                    {
                        "id": 29,
                        "full_name": "Tuasi Updated",
                        "email": "bolenathshiva2@gmail.com",
                        "mobile_number": "7896333333",
                        "gender": "",
                        "whatsapp_link": "",
                        "mobile_verified": False,
                        "email_verified": True,
                        "created_at": "2026-12-09T13:14:00+05:30",
                    },
                ],
            },
        )

        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get(self.list_url)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total"], 2)
        self.assertEqual(res.data["zp_affiliates_count"], 2)
        self.assertTrue(res.data["sync"]["synced"])
        self.assertEqual(res.data["sync"]["created"], 1)
        self.assertEqual(res.data["sync"]["updated"], 1)
        self.assertEqual(res.data["affiliates"][0]["source_applicant_id"], 31)
        self.assertEqual(res.data["affiliates"][0]["full_name"], "radha")
        self.assertEqual(res.data["affiliates"][0]["role"], "ZP-Affiliate")
        self.assertEqual(res.data["affiliates"][1]["full_name"], "Tuasi Updated")
        mock_get.assert_called_once_with(
            "https://hypertest-venu.onrender.com/api/v1/applicants/affiliate-members/export/",
            headers={"X-ZayloPe-Affiliate-Key": "test-sync-key"},
            timeout=10,
        )

    @patch("affiliaters.services.requests.get")
    def test_sync_clears_role_for_removed_non_zp_affiliates(self, mock_get):
        AffiliateMember.objects.create(
            source_applicant_id=30,
            full_name="Kalyan",
            email="kalyan@gmail.com",
            mobile_number="9059960172",
            role="ZP-Affiliate",
        )
        mock_get.return_value = _mock_response(
            200,
            {
                "count": 1,
                "results": [
                    {
                        "id": 31,
                        "full_name": "radha",
                        "email": "lakshmiradha030@gmail.com",
                        "mobile_number": "9876543210",
                        "role": "ZP-Affiliate",
                        "gender": "",
                        "whatsapp_link": "",
                        "mobile_verified": False,
                        "email_verified": True,
                        "created_at": "2026-12-16T19:27:00+05:30",
                    }
                ],
            },
        )

        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get(self.list_url)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total"], 1)
        self.assertEqual(res.data["zp_affiliates_count"], 1)
        removed = AffiliateMember.objects.get(source_applicant_id=30)
        self.assertEqual(removed.role, "")

    @patch("affiliaters.services.requests.get")
    def test_list_endpoint_returns_cached_affiliates_when_upstream_fails(self, mock_get):
        AffiliateMember.objects.create(
            source_applicant_id=29,
            full_name="Tuasi",
            email="bolenathshiva2@gmail.com",
            mobile_number="7896333333",
        )
        mock_get.return_value = _mock_response(403, {"error": "Unauthorized access."})

        self.client.force_authenticate(user=self.admin_user)
        res = self.client.get(self.list_url)

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["total"], 1)
        self.assertFalse(res.data["sync"]["synced"])
        self.assertIn("HTTP 403", res.data["sync"]["error"])

    @patch("affiliaters.services.requests.get")
    def test_manual_sync_endpoint_returns_updated_affiliates(self, mock_get):
        mock_get.return_value = _mock_response(
            200,
            {
                "count": 1,
                "results": [
                    {
                        "id": 31,
                        "full_name": "radha",
                        "email": "lakshmiradha030@gmail.com",
                        "mobile_number": "9876543210",
                        "gender": "",
                        "whatsapp_link": "",
                        "mobile_verified": False,
                        "email_verified": True,
                        "created_at": "2026-12-16T19:27:00+05:30",
                    }
                ],
            },
        )

        self.client.force_authenticate(user=self.admin_user)
        res = self.client.post(self.sync_url, {}, format="json")

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data["data"]["created"], 1)
        self.assertEqual(res.data["total"], 1)
        self.assertEqual(res.data["affiliates"][0]["source_applicant_id"], 31)
