
from django.urls import path
from .views import CustomerLocationAPIView

urlpatterns = [
    path(
        "",
        CustomerLocationAPIView.as_view(),
        name="customer-location"
    ),
]
