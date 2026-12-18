
from django.conf import settings
from django.db import models


class CustomerLocation(models.Model):

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_location",
        null=True,
        blank=True
    )

    pincode = models.CharField(max_length=12)

    city = models.CharField(max_length=100)

    state = models.CharField(max_length=100)

    country = models.CharField(
        max_length=100,
        default="India"
    )

    latitude = models.DecimalField(
        max_digits=10,
        decimal_places=7,
        null=True,
        blank=True
    )

    longitude = models.DecimalField(
        max_digits=10,
        decimal_places=7,
        null=True,
        blank=True
    )

    created_at = models.DateTimeField(
        auto_now_add=True
    )

    updated_at = models.DateTimeField(
        auto_now=True
    )

    def __str__(self):
        return f"{self.city}, {self.pincode}"

    class Meta:
        verbose_name = "Customer Location"
        verbose_name_plural = "Customer Locations"
        ordering = ["-updated_at"]
