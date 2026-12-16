
from django.urls import path

from .views import (
    signup,
    login,
    admin_users_list,
    user_language,
    notifications_list,
    send_notification,
    update_notification,
    delete_notification,
    create_customer_enquiry,
    admin_enquiries_list,
    admin_update_enquiry,
)

urlpatterns = [
    # Authentication
    path("register/", signup, name="signup"),
    path("login/", login, name="login"),

    # Admin Users
    path("admin/users/", admin_users_list, name="admin-users-list"),

    # Language
    path("language/", user_language, name="user-language"),

    # Notifications
    path("notifications/", notifications_list, name="notifications-list"),
    path("notifications/send/", send_notification, name="send-notification"),
    path(
        "notifications/<int:notification_id>/",
        update_notification,
        name="update-notification"
    ),
    path(
        "notifications/<int:notification_id>/delete/",
        delete_notification,
        name="delete-notification"
    ),

    # Customer Enquiries
    path(
        "enquiries/",
        create_customer_enquiry,
        name="create-customer-enquiry"
    ),

    # Admin Enquiries
    path(
        "admin/enquiries/",
        admin_enquiries_list,
        name="admin-enquiries-list"
    ),
    path(
        "admin/enquiries/<int:enquiry_id>/",
        admin_update_enquiry,
        name="admin-update-enquiry"
    ),
]
