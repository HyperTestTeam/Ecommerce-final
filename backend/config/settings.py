
"""
Django settings for config project.
"""

import os
from datetime import timedelta
from pathlib import Path
from dotenv import load_dotenv


# ==========================================
# BASE DIRECTORY
# ==========================================

BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables from backend/.env
load_dotenv(BASE_DIR / ".env")

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")


# ==========================================
# SECURITY SETTINGS
# ==========================================

SECRET_KEY = os.getenv(
    "DJANGO_SECRET_KEY",
    "django-insecure-change-this-key-before-production"
)

DEBUG = os.getenv(
    "DEBUG",
    "False" if os.getenv("RENDER") else "True"
).lower() == "true"

ALLOWED_HOSTS = [
    "localhost",
    "127.0.0.1",
    ".onrender.com",
]

RENDER_EXTERNAL_HOSTNAME = os.getenv("RENDER_EXTERNAL_HOSTNAME")

if RENDER_EXTERNAL_HOSTNAME:
    ALLOWED_HOSTS.append(RENDER_EXTERNAL_HOSTNAME)

EXTRA_ALLOWED_HOSTS = os.getenv("ALLOWED_HOSTS", "")

if EXTRA_ALLOWED_HOSTS:
    ALLOWED_HOSTS.extend(
        host.strip()
        for host in EXTRA_ALLOWED_HOSTS.split(",")
        if host.strip()
    )


# ==========================================
# APPLICATIONS
# ==========================================

INSTALLED_APPS = [

    # Django applications
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party applications
    "rest_framework",
    "corsheaders",

    # ZAYLO applications
    "products",
    "users",
    "affiliaters",
    "locations",
]


# ==========================================
# MIDDLEWARE
# ==========================================

MIDDLEWARE = [

    "django.middleware.security.SecurityMiddleware",

    "whitenoise.middleware.WhiteNoiseMiddleware",

    "django.contrib.sessions.middleware.SessionMiddleware",

    "corsheaders.middleware.CorsMiddleware",

    "django.middleware.common.CommonMiddleware",

    "django.middleware.csrf.CsrfViewMiddleware",

    "django.contrib.auth.middleware.AuthenticationMiddleware",

    "django.contrib.messages.middleware.MessageMiddleware",

    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# ==========================================
# CORS CONFIGURATION
# ==========================================

CORS_ALLOWED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:5174,"
        "http://127.0.0.1:5174,"
        "https://hyper-test-venu.vercel.app,"
        "https://ecommerce-final-pearl-nu.vercel.app",
        "https://ecommerce-final-pearl-nu.vercel.app",
    ).split(",")
    if origin.strip()
]

CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^https://.*\.vercel\.app$",
    r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
]

CORS_ALLOW_CREDENTIALS = True

CORS_ALLOW_ALL_ORIGINS = False


# ==========================================
# CSRF TRUSTED ORIGINS
# ==========================================

CSRF_TRUSTED_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.getenv(
        "CSRF_TRUSTED_ORIGINS",
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:5174,"
        "http://127.0.0.1:5174,"
        "https://hyper-test-venu.vercel.app,"
        "https://ecommerce-final-pearl-nu.vercel.app,"
        "https://*.vercel.app,"
        "https://*.onrender.com",
    ).split(",")
    if origin.strip()
]


# ==========================================
# URL CONFIGURATION
# ==========================================

ROOT_URLCONF = "config.urls"


# ==========================================
# TEMPLATES
# ==========================================

TEMPLATES = [

    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",

        "DIRS": [],

        "APP_DIRS": True,

        "OPTIONS": {
            "context_processors": [

                "django.template.context_processors.request",

                "django.contrib.auth.context_processors.auth",

                "django.contrib.messages.context_processors.messages",

            ],
        },
    },
]


# ==========================================
# WSGI CONFIGURATION
# ==========================================

WSGI_APPLICATION = "config.wsgi.application"


# ==========================================
# DATABASE CONFIGURATION
# AIVEN MYSQL + SQLITE FALLBACK
# ==========================================

DB_NAME = os.getenv("DB_NAME")
DB_HOST = os.getenv("DB_HOST")

if DB_NAME and DB_HOST:

    DATABASES = {

        "default": {

            "ENGINE": "django.db.backends.mysql",

            "NAME": DB_NAME,

            "USER": os.getenv("DB_USER", ""),

            "PASSWORD": os.getenv("DB_PASSWORD", ""),

            "HOST": DB_HOST,

            "PORT": os.getenv("DB_PORT") or "3306",

            "OPTIONS": {
                "ssl": {}
            },

            "CONN_MAX_AGE": 60,

        }

    }

else:

    DATABASES = {

        "default": {

            "ENGINE": "django.db.backends.sqlite3",

            "NAME": BASE_DIR / "db.sqlite3",

        }

    }


# ==========================================
# PASSWORD VALIDATION
# ==========================================

AUTH_PASSWORD_VALIDATORS = [

    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },

    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
    },

    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },

    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },

]


# ==========================================
# REST FRAMEWORK
# JWT AUTHENTICATION
# ==========================================

REST_FRAMEWORK = {

    "DEFAULT_AUTHENTICATION_CLASSES": [

        "rest_framework_simplejwt.authentication.JWTAuthentication",

    ],

    "DEFAULT_PERMISSION_CLASSES": [

        "rest_framework.permissions.AllowAny",

    ],

}

SIMPLE_JWT = {
    "ACCESS_TOKEN_LIFETIME": timedelta(hours=24),
    "REFRESH_TOKEN_LIFETIME": timedelta(days=30),
    "AUTH_HEADER_TYPES": ("Bearer",),
}


# ==========================================
# INTERNATIONALIZATION
# ==========================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "Asia/Kolkata"

USE_I18N = True

USE_TZ = True


# ==========================================
# STATIC FILE CONFIGURATION
# ==========================================

STATIC_URL = "/static/"

STATIC_ROOT = BASE_DIR / "staticfiles"

STORAGES = {

    "default": {

        "BACKEND": "django.core.files.storage.FileSystemStorage",

    },

    "staticfiles": {

        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",

    },

}


# ==========================================
# MEDIA FILES
# PRODUCT IMAGES
# ==========================================

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "media"


# ==========================================
# BREVO EMAIL API CONFIGURATION
# FORGOT PASSWORD EMAIL OTP
# ==========================================

BREVO_API_KEY = os.getenv(
    "BREVO_API_KEY",
    ""
).strip()

BREVO_SENDER_EMAIL = os.getenv(
    "BREVO_SENDER_EMAIL",
    ""
).strip()

BREVO_SENDER_NAME = os.getenv(
    "BREVO_SENDER_NAME",
    "ZAYLO"
).strip()

DEFAULT_FROM_EMAIL = BREVO_SENDER_EMAIL

# Brevo API will be called directly from users/views.py.
# This console backend is not used for Brevo API requests.
EMAIL_BACKEND = "django.core.mail.backends.dummy.EmailBackend"


# ==========================================
# DEFAULT PRIMARY KEY
# ==========================================

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"


# ==========================================
# ZAYLOPE AFFILIATE MEMBERS API
# ==========================================

_DEFAULT_ZAYLOPE_AFFILIATE_API_URL = (
    "https://hypertest-venu.onrender.com/api/v1/applicants/affiliate-members/export/"
    if os.getenv("RENDER")
    else "http://127.0.0.1:8000/api/v1/applicants/affiliate-members/export/"
)

ZAYLOPE_AFFILIATE_API_URL = (
    os.getenv("ZAYLOPE_AFFILIATE_API_URL")
    or _DEFAULT_ZAYLOPE_AFFILIATE_API_URL
).strip()

ZAYLOPE_AFFILIATE_API_KEY = (
    os.getenv("ZAYLOPE_AFFILIATE_API_KEY")
    or os.getenv("AFFILIATE_SYNC_API_KEY")
    or ""
).strip()

ZAYLOPE_AFFILIATE_API_TIMEOUT = int(
    os.getenv("ZAYLOPE_AFFILIATE_API_TIMEOUT", "20")
)
