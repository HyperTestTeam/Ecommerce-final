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
     
    # Affiliate Members APIs
    path("api/affiliaters/", include("affiliaters.urls")),
    
    # Customer Location APIs
    path("api/locations/", include("locations.urls")),
]


# Serve uploaded product images during development
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
