
import requests

from django.conf import settings
from django.db import transaction
from django.utils.dateparse import parse_datetime

from .models import AffiliateMember


class AffiliateSyncError(Exception):
    pass


def sync_affiliate_members():

    api_url = settings.ZAYLOPE_AFFILIATE_API_URL
    api_key = settings.ZAYLOPE_AFFILIATE_API_KEY
    timeout = settings.ZAYLOPE_AFFILIATE_API_TIMEOUT

    if not api_url or not api_key:
        raise AffiliateSyncError(
            "ZayloPe API URL or API key is not configured."
        )

    headers = {
        "X-ZayloPe-Affiliate-Key": api_key
    }

    # Connect to ZayloPe API
    try:
        response = requests.get(
            api_url,
            headers=headers,
            timeout=timeout
        )

        response.raise_for_status()

    except requests.exceptions.Timeout:
        raise AffiliateSyncError(
            "Connection to ZayloPe timed out."
        )

    except requests.exceptions.HTTPError:
        raise AffiliateSyncError(
            f"ZayloPe API returned HTTP {response.status_code}."
        )

    except requests.exceptions.RequestException:
        raise AffiliateSyncError(
            "Unable to connect to ZayloPe API."
        )

    # Read API response
    try:
        data = response.json()

    except ValueError:
        raise AffiliateSyncError(
            "ZayloPe returned an invalid JSON response."
        )

    if not isinstance(data, dict):
        raise AffiliateSyncError(
            "Invalid affiliate API response."
        )

    affiliates = data.get("results")

    if not isinstance(affiliates, list):
        raise AffiliateSyncError(
            "Affiliate records were not found in the API response."
        )

    created_count = 0
    updated_count = 0

    # Synchronize records into E-commerce database
    with transaction.atomic():

        for item in affiliates:

            if not isinstance(item, dict) or not item.get("id"):
                raise AffiliateSyncError(
                    "Invalid affiliate record received."
                )

            try:
                applicant_id = int(item["id"])
            except (TypeError, ValueError):
                raise AffiliateSyncError(
                    "Invalid ZayloPe applicant ID."
                )

            created_at = item.get("created_at")

            source_created_at = (
                parse_datetime(created_at)
                if created_at
                else None
            )

            defaults = {
                "full_name": item.get("full_name", ""),
                "email": item.get("email", ""),
                "mobile_number": item.get("mobile_number", ""),
                "gender": item.get("gender", ""),
                "whatsapp_link": item.get("whatsapp_link", ""),
                "email_verified": item.get("email_verified", False),
                "mobile_verified": item.get("mobile_verified", False),
                "source_created_at": source_created_at,
            }

            _, created = AffiliateMember.objects.update_or_create(
                source_applicant_id=applicant_id,
                defaults=defaults
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

    return {
        "received": len(affiliates),
        "created": created_count,
        "updated": updated_count,
    }
