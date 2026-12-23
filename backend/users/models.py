
from django.db import models
from django.conf import settings


class UserProfile(models.Model):
    GENDER_CHOICES = [
        ("Female", "Female"),
        ("Male", "Male"),
        ("Other", "Other"),
        ("Prefer not to say", "Prefer not to say"),
    ]

    ROLE_CHOICES = [
        ("customer", "Customer"),
        ("affiliate", "Affiliate"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile"
    )

    phone = models.CharField(
        max_length=10,
    )

    # Address field
    address = models.TextField(
        blank=True,
        default=""
    )

    # Existing location field
    location = models.TextField(
        blank=True,
        default=""
    )

    # NEW: User Profile Image
    profile_image = models.ImageField(
        upload_to="profile_images/",
        blank=True,
        null=True
    )

    gender = models.CharField(
        max_length=30,
        choices=GENDER_CHOICES,
        blank=True,
        default=""
    )

    role = models.CharField(
        max_length=20,
        choices=ROLE_CHOICES,
        default="customer"
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("phone", "role"),
                name="uniq_userprofile_phone_role",
            )
        ]

    def __str__(self):
        return self.user.get_full_name() or self.user.username


class LanguagePreference(models.Model):
    LANGUAGE_CHOICES = [
        ("en", "English"),
        ("te", "Telugu"),
        ("hi", "Hindi"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="language_preference"
    )

    language = models.CharField(
        max_length=2,
        choices=LANGUAGE_CHOICES,
        default="en"
    )

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.username} - {self.language}"


class Notification(models.Model):
    TYPE_CHOICES = [
        ("account", "Account"),
        ("product", "Product"),
        ("order", "Order"),
        ("announcement", "Announcement"),
        ("system", "System"),
    ]

    AUDIENCE_CHOICES = [
        ("all", "All"),
        ("customer", "Customer"),
        ("zp-affiliate", "ZP-Affiliate"),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications"
    )

    recipient_affiliate = models.ForeignKey(
        "affiliaters.AffiliateMember",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="notifications"
    )

    target_audience = models.CharField(
        max_length=20,
        choices=AUDIENCE_CHOICES,
        default="all",
        db_default="all",
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_notifications"
    )

    image = models.ImageField(
        upload_to="notifications/",
        blank=True,
        null=True
    )

    title = models.CharField(max_length=200)
    message = models.TextField()

    notification_type = models.CharField(
        max_length=20,
        choices=TYPE_CHOICES,
        default="system"
    )

    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        target = (
            self.recipient.username
            if self.recipient
            else (
                self.recipient_affiliate.email
                if self.recipient_affiliate
                else self.target_audience
            )
        )
        return f"{self.title} - {target}"


class ChatMessage(models.Model):
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_chat_messages"
    )

    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_chat_messages"
    )

    message = models.TextField(blank=True)

    image = models.ImageField(
        upload_to="chat_images/",
        blank=True,
        null=True
    )

    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"{self.sender.username} → {self.receiver.username}"


class CustomerEnquiry(models.Model):

    ENQUIRY_TYPE_CHOICES = [
        ("General Enquiry", "General Enquiry"),
        ("Order Related", "Order Related"),
        ("Payment Issue", "Payment Issue"),
        ("Return / Refund", "Return / Refund"),
        ("Product Related", "Product Related"),
        ("Delivery Issue", "Delivery Issue"),
        ("Account Issue", "Account Issue"),
        ("Other", "Other"),
    ]

    STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("In Progress", "In Progress"),
        ("Resolved", "Resolved"),
        ("Rejected", "Rejected"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_enquiries"
    )

    customer_name = models.CharField(max_length=150)
    customer_email = models.EmailField()

    enquiry_type = models.CharField(
        max_length=30,
        choices=ENQUIRY_TYPE_CHOICES,
        default="General Enquiry"
    )

    subject = models.CharField(max_length=200)
    message = models.TextField()

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Pending"
    )

    admin_reply = models.TextField(blank=True, default="")

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Customer Enquiry"
        verbose_name_plural = "Customer Enquiries"

    def __str__(self):
        return f"{self.customer_name} - {self.subject}"


class Order(models.Model):
    ORDER_FOR_CHOICES = [
        ("myself", "Myself"),
        ("someone_else", "Someone Else"),
    ]

    SHIPMENT_STATUS_CHOICES = [
        ("Order Placed", "Order Placed"),
        ("Confirmed", "Confirmed"),
        ("Packed", "Packed"),
        ("Dispatched", "Dispatched"),
        ("Shipped", "Shipped"),
        ("Out for Delivery", "Out for Delivery"),
        ("Delivered", "Delivered"),
        ("Cancelled", "Cancelled"),
    ]

    PAYMENT_STATUS_CHOICES = [
        ("Pending", "Pending"),
        ("Paid", "Paid"),
        ("Failed", "Failed"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="orders",
    )

    order_number = models.CharField(max_length=40, unique=True)

    order_for = models.CharField(
        max_length=20,
        choices=ORDER_FOR_CHOICES,
        default="myself",
    )

    recipient_name = models.CharField(max_length=150)
    recipient_email = models.EmailField(blank=True, default="")
    recipient_phone = models.CharField(max_length=20)
    alternate_phone = models.CharField(max_length=20, blank=True, default="")
    delivery_address = models.TextField()

    items = models.JSONField(default=list)
    subtotal = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    coupon_code = models.CharField(max_length=40, blank=True, default="")
    discount_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    shipping_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    payment_method = models.CharField(max_length=40, default="Razorpay Test")
    razorpay_order_id = models.CharField(max_length=100, blank=True, default="")
    razorpay_payment_id = models.CharField(max_length=100, blank=True, default="")

    payment_status = models.CharField(
        max_length=20,
        choices=PAYMENT_STATUS_CHOICES,
        default="Paid",
    )

    shipment_status = models.CharField(
        max_length=30,
        choices=SHIPMENT_STATUS_CHOICES,
        default="Order Placed",
    )

    courier_name = models.CharField(max_length=100, blank=True, default="")
    tracking_number = models.CharField(max_length=100, blank=True, default="")
    estimated_delivery = models.CharField(max_length=100, blank=True, default="")
    shipment_notes = models.TextField(blank=True, default="")

    affiliate_membership_id = models.CharField(
        max_length=40, blank=True, default="", db_index=True
    )
    affiliate_link_token = models.CharField(
        max_length=60, blank=True, default=""
    )
    affiliate_ref = models.CharField(
        max_length=60, blank=True, default=""
    )
    affiliate_commission_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=0
    )
    affiliate_commission_credited = models.BooleanField(default=False)
    affiliate_commission_credited_at = models.DateTimeField(
        null=True, blank=True
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "zaylo_orders"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.order_number} - {self.recipient_name}"
