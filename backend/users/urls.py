
from django.urls import path

from .views import (
    signup,
    login,
    forgot_password,
    reset_password,
    user_profile,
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
    razorpay_config,
    validate_coupon,
    user_orders,
    admin_orders_list,
    admin_update_order,
)


urlpatterns = [

    # ==============================
    # AUTHENTICATION
    # ==============================

    path(
        "register/",
        signup,
        name="signup"
    ),

    path(
        "login/",
        login,
        name="login"
    ),

    # Forgot Password - Email OTP
    path(
        "forgot-password/",
        forgot_password,
        name="forgot-password"
    ),

    # Reset Password - Verify Email OTP
    path(
        "reset-password/",
        reset_password,
        name="reset-password"
    ),


    # ==============================
    # USER PROFILE
    # ==============================

    path(
        "profile/",
        user_profile,
        name="user-profile"
    ),


    # ==============================
    # ADMIN USERS
    # ==============================

    path(
        "admin/users/",
        admin_users_list,
        name="admin-users-list"
    ),


    # ==============================
    # LANGUAGE
    # ==============================

    path(
        "language/",
        user_language,
        name="user-language"
    ),


    # ==============================
    # ORDERS & RAZORPAY
    # ==============================

    path(
        "orders/",
        user_orders,
        name="user-orders"
    ),

    path(
        "orders/razorpay-config/",
        razorpay_config,
        name="razorpay-config"
    ),

    path(
        "coupons/validate/",
        validate_coupon,
        name="validate-coupon"
    ),

    path(
        "admin/orders/",
        admin_orders_list,
        name="admin-orders-list"
    ),

    path(
        "admin/orders/<int:order_id>/",
        admin_update_order,
        name="admin-update-order"
    ),


    # ==============================
    # NOTIFICATIONS
    # ==============================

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


    # ==============================
    # CUSTOMER ENQUIRIES
    # ==============================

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


    # ==============================
    # CHAT
    # ==============================

    path(
        "chat/users/",
        chat_users,
        name="chat-users"
    ),

    path(
        "chat/<int:user_id>/",
        chat_messages,
        name="chat-messages"
    ),


    # ==============================
    # TRANSLATION
    # ==============================

    path(
        "translate/",
        translate_text,
        name="translate-text"
    ),

]
