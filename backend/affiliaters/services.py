
import logging
import requests

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.utils.dateparse import parse_datetime

from .models import AffiliateMember


logger = logging.getLogger(__name__)
AUTO_SYNC_CACHE_KEY = "affiliaters_auto_sync_cooldown"
AUTO_SYNC_COOLDOWN_SECONDS = 60


class AffiliateSyncError(Exception):
    pass


def sync_affiliate_members(timeout_override=None):

    api_url = (getattr(settings, "ZAYLOPE_AFFILIATE_API_URL", "") or "").strip()
    api_key = (getattr(settings, "ZAYLOPE_AFFILIATE_API_KEY", "") or "").strip()
    timeout = timeout_override or getattr(settings, "ZAYLOPE_AFFILIATE_API_TIMEOUT", 20)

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
    synced_applicant_ids = []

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

            synced_applicant_ids.append(applicant_id)
            created_at = item.get("created_at")

            source_created_at = (
                parse_datetime(created_at)
                if isinstance(created_at, str) and created_at.strip()
                else None
            )

            defaults = {
                "full_name": str(item.get("full_name") or "").strip()[:150],
                "email": str(item.get("email") or "").strip()[:254],
                "mobile_number": str(item.get("mobile_number") or "").strip()[:15],
                "role": str(item.get("role") or "ZP-Affiliate").strip()[:30],
                "gender": str(item.get("gender") or "").strip()[:10],
                "whatsapp_link": str(item.get("whatsapp_link") or "").strip()[:255],
                "email_verified": bool(item.get("email_verified", False)),
                "mobile_verified": bool(item.get("mobile_verified", False)),
                "source_created_at": source_created_at,
            }

            if "coupon_coins" in item and item.get("coupon_coins") is not None:
                try:
                    defaults["coupon_coins"] = max(0, int(item["coupon_coins"]))
                except (TypeError, ValueError):
                    pass

            _, created = AffiliateMember.objects.update_or_create(
                source_applicant_id=applicant_id,
                defaults=defaults
            )

            if created:
                created_count += 1
            else:
                updated_count += 1

        # Clear role on any local member no longer exported as ZP-Affiliate
        AffiliateMember.objects.exclude(
            source_applicant_id__in=synced_applicant_ids
        ).filter(role__iexact="ZP-Affiliate").update(role="")

    return {
        "received": len(affiliates),
        "created": created_count,
        "updated": updated_count,
    }


def sync_affiliate_members_safely(force=False, cooldown_seconds=AUTO_SYNC_COOLDOWN_SECONDS):
    """Sync affiliates from ZayloPe with cooldown caching so slow upstream calls do not block views."""
    if not force and cache.get(AUTO_SYNC_CACHE_KEY):
        return {
            "synced": False,
            "cached": True,
            "error": "",
        }

    configured_timeout = getattr(settings, "ZAYLOPE_AFFILIATE_API_TIMEOUT", 20)
    auto_timeout = configured_timeout if force else min(int(configured_timeout or 20), 10)

    try:
        result = sync_affiliate_members(timeout_override=auto_timeout)
        cache.set(AUTO_SYNC_CACHE_KEY, True, cooldown_seconds)
        return {
            "synced": True,
            "error": "",
            **result,
        }
    except AffiliateSyncError as exc:
        cache.set(AUTO_SYNC_CACHE_KEY, True, cooldown_seconds)
        logger.warning("Affiliate auto-sync skipped: %s", exc)
        return {
            "synced": False,
            "error": str(exc),
        }
    except Exception:
        cache.set(AUTO_SYNC_CACHE_KEY, True, cooldown_seconds)
        logger.exception("Unexpected error during affiliate auto-sync")
        return {
            "synced": False,
            "error": "Unexpected error while syncing affiliates.",
        }
