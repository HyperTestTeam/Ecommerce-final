from django.urls import path

from .views import (
    signup,
    login,
    admin_users_list,
    user_language,
    notifications_list,
    send_notification,
    sent_announcements,
    delete_sent_announcement,
    update_notification,
    delete_notification,
    chat_messages,
    chat_users,
    translate_text,
    create_customer_enquiry,
    admin_enquiries_list,
    admin_update_enquiry,
)

urlpatterns = [
    path("register/", signup, name="signup"),
    path("login/", login, name="login"),

    path(
        "admin/users/",
        admin_users_list,
        name="admin-users-list"
    ),

    path(
        "language/",
        user_language,
        name="user-language"
    ),

    # Notifications
    path(
        "notifications/",
        notifications_list,
        name="notifications-list"
    ),

    path(
        "notifications/send/",
        send_notification,
        name="send-notification"
    ),

    path(
        "notifications/sent/",
        sent_announcements,
        name="sent-announcements"
    ),

    path(
        "notifications/sent/<int:notification_id>/delete/",
        delete_sent_announcement,
        name="delete-sent-announcement"
    ),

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

    # Chat
    path("chat/users/", chat_users, name="chat-users"),
    path("chat/<int:user_id>/", chat_messages, name="chat-messages"),

    # Translation
    path("translate/", translate_text, name="translate-text"),
]