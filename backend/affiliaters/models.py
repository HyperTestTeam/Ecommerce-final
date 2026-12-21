
from django.db import models


class AffiliateMember(models.Model):

    source_applicant_id = models.PositiveBigIntegerField(
        unique=True
    )

    full_name = models.CharField(max_length=150)

    email = models.EmailField(max_length=254)

    mobile_number = models.CharField(max_length=15)

    role = models.CharField(
        max_length=30,
        blank=True,
        default="ZP-Affiliate"
    )

    gender = models.CharField(
        max_length=10,
        blank=True,
        default=""
    )

    whatsapp_link = models.URLField(
        max_length=255,
        blank=True,
        default=""
    )

    email_verified = models.BooleanField(default=False)

    mobile_verified = models.BooleanField(default=False)

    coupon_coins = models.PositiveBigIntegerField(default=0)

    source_created_at = models.DateTimeField(
        null=True,
        blank=True
    )

    synced_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-source_created_at"]
        verbose_name = "Affiliate Member"
        verbose_name_plural = "Affiliate Members"

    def __str__(self):
        return f"{self.full_name} ({self.email})"
