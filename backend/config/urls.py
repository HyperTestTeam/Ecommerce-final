
"""
URL configuration for config project.
"""

from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static


def health_check(_request):
    """Basic health/root endpoint for deployment checks."""
    return JsonResponse({"status": "ok", "service": "Zaylo Backend API"})


urlpatterns = [
    path("", health_check, name="health-check"),

    # Django Admin
    path("admin/", admin.site.urls),

    # Products APIs
    path("api/", include("products.urls")),

    # User Signup and Login APIs
    path("api/users/", include("users.urls")),

    # Affiliate Members Sync API
    path("api/affiliaters/", include("affiliaters.urls")),
]


# Serve uploaded product images during development
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
