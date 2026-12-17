from django.contrib import admin
from .models import CustomerLocation


@admin.register(CustomerLocation)
class CustomerLocationAdmin(admin.ModelAdmin):

    list_display = (
        "user",
        "city",
        "state",
        "pincode",
        "country",
        "updated_at",
    )

    search_fields = (
        "city",
        "state",
        "pincode",
    )