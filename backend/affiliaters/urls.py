
from django.urls import path
from . import views

urlpatterns = [
    path(
        "",
        views.affiliate_members_list,
        name="affiliate-members-list",
    ),
    path(
        "sync/",
        views.sync_affiliates,
        name="sync-affiliates",
    ),
]
