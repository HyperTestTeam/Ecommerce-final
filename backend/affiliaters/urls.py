
from django.urls import path
from .views import affiliate_members_list, sync_affiliates

urlpatterns = [
    path("", affiliate_members_list, name="affiliate-members-list"),
    path("sync/", sync_affiliates, name="sync-affiliates"),
]
