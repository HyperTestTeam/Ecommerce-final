
from django.db import models
from django.conf import settings


# ==========================================
# USER PROFILE
# ==========================================

class UserProfile(models.Model):

    GENDER_CHOICES = [
        ("Female", "Female"),
        ("Male", "Male"),
        ("Other", "Other"),
        ("Prefer not to say", "Prefer not to say"),
    ]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="profile"
    )

    phone = models.CharField(
        max_length=10,
        unique=True
    )

    gender = models.CharField(
        max_length=30,
        choices=GENDER_CHOICES,
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.user.get_full_name() or self.user.username


# ==========================================
# LANGUAGE PREFERENCE
# ==========================================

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


# ==========================================
# NOTIFICATIONS
# ==========================================

class Notification(models.Model):

    TYPE_CHOICES = [
        ("account", "Account"),
        ("product", "Product"),
        ("order", "Order"),
        ("announcement", "Announcement"),
        ("system", "System"),
    ]

    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="notifications"
    )

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="sent_notifications"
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
        return f"{self.title} - {self.recipient.username}"


# ==========================================
# CUSTOMER ENQUIRIES
# ==========================================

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

    # Customer who submitted the enquiry
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="customer_enquiries"
    )

    # Store customer details as a snapshot
    # so the submitted enquiry retains its original details.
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

    admin_reply = models.TextField(
        blank=True,
        default=""
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Customer Enquiry"
        verbose_name_plural = "Customer Enquiries"

    def __str__(self):
        return f"{self.customer_name} - {self.subject}"
