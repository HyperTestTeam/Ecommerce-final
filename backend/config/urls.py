
from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static


def health_check(request):
    """
    Basic health check endpoint for deployment.
    """
    return JsonResponse({
        "status": "ok",
        "service": "Zaylo Backend API"
    })


urlpatterns = [
    # Backend health check
    path("", health_check, name="health-check"),

    # Django Admin
    path("admin/", admin.site.urls),

    # Products APIs
    path("api/", include("products.urls")),

    # User Signup, Login and Authentication APIs
    path("api/users/", include("users.urls")),

    # Affiliate Members APIs
    path("api/affiliaters/", include("affiliaters.urls")),

    # Customer Location APIs
    path("api/locations/", include("locations.urls")),
]


# Serve uploaded media files during development
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
