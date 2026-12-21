"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""


"""
URL configuration for config project.
"""


"""
URL configuration for config project.
"""

from django.contrib import admin
from django.http import JsonResponse
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

# JWT Token Refresh
from rest_framework_simplejwt.views import TokenRefreshView


def health_check(_request):
    """Basic health/root endpoint for deployment checks."""
    return JsonResponse({
        "status": "ok",
        "service": "Zaylo Backend API"
    })


urlpatterns = [

    # ==============================
    # HEALTH CHECK
    # ==============================

    path(
        "",
        health_check,
        name="health-check"
    ),

    # ==============================
    # DJANGO ADMIN
    # ==============================

    path(
        "admin/",
        admin.site.urls
    ),

    # ==============================
    # PRODUCTS APIs
    # ==============================

    path(
        "api/",
        include("products.urls")
    ),

    # ==============================
    # USER APIs
    # Signup, Login, Forgot Password, Reset Password
    # ==============================

    path(
        "api/users/",
        include("users.urls")
    ),

    # ==============================
    # AFFILIATE MEMBERS APIs
    # ==============================

    path(
        "api/affiliaters/",
        include("affiliaters.urls")
    ),

    # ==============================
    # CUSTOMER LOCATION APIs
    # ==============================

    path(
        "api/locations/",
        include("locations.urls")
    ),

    # ==============================
    # JWT REFRESH TOKEN API
    # ==============================

    path(
        "api/token/refresh/",
        TokenRefreshView.as_view(),
        name="token_refresh"
    ),

]


# ==============================
# MEDIA FILES - DEVELOPMENT
# ==============================

if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
