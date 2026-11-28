"""
Django settings for startup_platform project.
"""

from pathlib import Path
from decouple import config
import os

# Build paths inside the project like this: BASE_DIR / 'subdir'.
BASE_DIR = Path(__file__).resolve().parent.parent

# SECURITY WARNING: keep the secret key used in production secret!
SECRET_KEY = config('SECRET_KEY', default='django-insecure-change-this-in-production')

# SECURITY WARNING: don't run with debug turned on in production!
DEBUG = config('DEBUG', default=True, cast=bool)
GOOGLE_CLIENT_ID = config('GOOGLE_CLIENT_ID', default='107351568402-etjf2vg4auc5iguelv5i7ghpfg4fkep2.apps.googleusercontent.com')

ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1,localhost:5173,127.0.0.1:5173,localhost:8000,127.0.0.1:8000', cast=lambda v: [s.strip() for s in v.split(',')])

# Application definition
INSTALLED_APPS = [
    'jazzmin',                       # must come BEFORE django.contrib.admin
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'corsheaders',
    'django_extensions',
    'api',
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'startup_platform.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'startup_platform.wsgi.application'

# Database
DATABASES = {
    'default': {
        'ENGINE': config('DB_ENGINE', default='django.db.backends.sqlite3'),
        'NAME': config('DB_NAME', default=BASE_DIR / 'db.sqlite3'),
        'USER': config('DB_USER', default=''),
        'PASSWORD': config('DB_PASSWORD', default=''),
        'HOST': config('DB_HOST', default=''),
        'PORT': config('DB_PORT', default=''),
        # SQLite: wait up to 30s for a write lock instead of failing immediately.
        # WAL journal mode is enabled via connection_created signal in api/apps.py.
        'OPTIONS': {
            'timeout': 30,
        } if config('DB_ENGINE', default='django.db.backends.sqlite3') == 'django.db.backends.sqlite3' else {},
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {
        'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator',
        'OPTIONS': {
            'min_length': 8,
        }
    },
    {
        'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator',
    },
    {
        'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator',
    },
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static files (CSS, JavaScript, Images)
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Media files
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Custom User Model
AUTH_USER_MODEL = 'api.User'

# Custom Authentication Backends (for bcrypt password support in admin)
AUTHENTICATION_BACKENDS = [
    'api.backends.BcryptAuthBackend',  # Custom bcrypt backend
    'django.contrib.auth.backends.ModelBackend',  # Fallback to default
]

# REST Framework settings
REST_FRAMEWORK = {
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.AllowAny',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 12,
    'DEFAULT_RENDERER_CLASSES': [
        'rest_framework.renderers.JSONRenderer',
    ],
    'DEFAULT_PARSER_CLASSES': [
        'rest_framework.parsers.JSONParser',
        'rest_framework.parsers.FormParser',
        'rest_framework.parsers.MultiPartParser',
    ],
}

# CORS settings - Critical for session cookies to work!
CORS_ALLOW_CREDENTIALS = True  # Essential for cookies
CORS_ALLOW_ALL_ORIGINS = False  # Be specific about origins

# Specific allowed origins for development
CORS_ALLOWED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

# Allow credentials for these origins specifically
CORS_ALLOWED_ORIGIN_REGEXES = [
    r"^http://localhost:\d+$",
    r"^http://127\.0\.0\.1:\d+$",
]

CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]

# Additional CORS settings for better compatibility
CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

# Preflight max age
CORS_PREFLIGHT_MAX_AGE = 86400

# ── Cookie security ─────────────────────────────────────────────────────────
# These used to be hardcoded for localhost, which meant a deployment shipped
# development cookie settings to production. They now follow DEBUG: a local
# `runserver` over plain HTTP keeps the permissive values it needs, while any
# deployment (DEBUG=False) gets Secure cookies. Override explicitly if needed.
COOKIE_SECURE = config('COOKIE_SECURE', default=not DEBUG, cast=bool)

# CSRF
# Secure in production so the token is never sent over plain HTTP.
CSRF_COOKIE_SECURE = COOKIE_SECURE
# Deliberately readable by JavaScript: axios reads `csrftoken` and echoes it in
# the X-CSRFToken header, which is Django's documented SPA pattern. Making this
# HttpOnly would break every state-changing request.
CSRF_COOKIE_HTTPONLY = False
# Python None means "omit the SameSite attribute", so browsers apply their own
# Lax default. In production the SPA and API are same-origin behind Nginx, so
# Lax is correct; in development Vite proxies /api, so it is same-origin too.
CSRF_COOKIE_SAMESITE = config('CSRF_COOKIE_SAMESITE', default='Lax' if not DEBUG else None)
CSRF_TRUSTED_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:8000",
    "http://127.0.0.1:8000",
]
# Production origins (e.g. https://startlnk.xyz,https://www.startlnk.xyz).
# The deployment framework derives these from DOMAIN in deployment/config.
CSRF_TRUSTED_ORIGINS += config(
    'CSRF_TRUSTED_ORIGINS',
    default='',
    cast=lambda v: [s.strip() for s in v.split(',') if s.strip()],
)
CSRF_COOKIE_NAME = 'csrftoken'

# Session
SESSION_COOKIE_SECURE = COOKIE_SECURE
# HttpOnly in production so an XSS cannot read the session id out of
# document.cookie. The frontend no longer needs to read this: it used to gate
# its session-restore attempt on seeing the cookie, and now simply attempts the
# restore and lets the 401 decide (the cookie is still sent automatically).
SESSION_COOKIE_HTTPONLY = config('SESSION_COOKIE_HTTPONLY', default=not DEBUG, cast=bool)
SESSION_COOKIE_SAMESITE = config('SESSION_COOKIE_SAMESITE', default='Lax' if not DEBUG else None)
SESSION_COOKIE_AGE = 86400  # 1 day
SESSION_EXPIRE_AT_BROWSER_CLOSE = False
SESSION_SAVE_EVERY_REQUEST = True
SESSION_COOKIE_NAME = 'sessionid'
SESSION_COOKIE_PATH = '/'
SESSION_COOKIE_DOMAIN = None  # None allows cookies across localhost ports


# Security settings
SECURE_BROWSER_XSS_FILTER = True
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'

# Rate limiting settings
RATELIMIT_ENABLE = True
RATELIMIT_USE_CACHE = 'default'

# ── Reverse proxy trust ──────────────────────────────────────────────────────
# Whether this process sits behind our Nginx reverse proxy.
#
# It decides whether the X-Forwarded-* / X-Real-IP headers can be believed.
# Those headers are only trustworthy because our own Nginx OVERWRITES them on
# every proxied request (see nginx/startlnk.conf). A client talking to the app
# directly can set them to anything, so trusting them without a proxy in front
# is a security hole, not a convenience.
#
# Defaults to the opposite of DEBUG: local `runserver` is direct, deployments
# are proxied. Override explicitly if your setup differs.
BEHIND_PROXY = config('BEHIND_PROXY', default=not DEBUG, cast=bool)

# ── Rate limiting: where to read the client IP ───────────────────────────────
# Behind Nginx, REMOTE_ADDR is empty (Gunicorn is reached over a Unix socket),
# so django-ratelimit must read Nginx's X-Real-IP instead — it is set to
# $remote_addr, the real client IP, and overwritten on every request.
#
# Running directly (`manage.py runserver`), nothing sets that header and
# django-ratelimit raises ImproperlyConfigured rather than falling back, which
# turns every rate-limited view — including login and signup — into a 500.
# REMOTE_ADDR is populated in that case, so use it.
#
# Deliberately NOT "use the header if present, else REMOTE_ADDR": that trusts
# a client-supplied header whenever it appears, letting anyone rotate
# X-Real-IP to bypass rate limiting entirely on the auth endpoints.
if BEHIND_PROXY:
    RATELIMIT_IP_META_KEY = 'HTTP_X_REAL_IP'
else:
    RATELIMIT_IP_META_KEY = 'REMOTE_ADDR'

# ── HTTPS / proxy trust settings ─────────────────────────────────────────────
# Trust X-Forwarded-Proto from Nginx so Django detects HTTPS correctly, which
# secure cookies, CSRF and redirects all depend on.
#
# Only when actually proxied: without Nginx overwriting it, a client could send
# X-Forwarded-Proto: https over plain HTTP and have Django treat the connection
# as secure.
if BEHIND_PROXY:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# Do NOT trust X-Forwarded-Host — prevents host header injection attacks.
# Django should always read the Host header directly from Nginx.
USE_X_FORWARDED_HOST = False

# Cache settings
# ─── Auto-selects Redis (production) or LocMemCache (local dev) ───────────────
# Production: set REDIS_URL=redis://127.0.0.1:6379/0 in your .env file
#             and install django-redis (already in requirements.txt).
# Development: leave REDIS_URL unset — falls back to LocMemCache automatically.
# ─────────────────────────────────────────────────────────────────────────────
_REDIS_URL = config('REDIS_URL', default='')

if _REDIS_URL:
    CACHES = {
        'default': {
            'BACKEND': 'django_redis.cache.RedisCache',
            'LOCATION': _REDIS_URL,
            'OPTIONS': {
                'CLIENT_CLASS': 'django_redis.client.DefaultClient',
                'SOCKET_CONNECT_TIMEOUT': 5,   # seconds to wait for Redis connection
                'SOCKET_TIMEOUT': 5,            # seconds to wait for Redis response
                'IGNORE_EXCEPTIONS': True,      # degrade gracefully if Redis is down
            },
            'KEY_PREFIX': 'startlnk',
            'TIMEOUT': 300,  # default 5-minute TTL for all cache keys
        }
    }
else:
    # Local development fallback — no Redis required
    CACHES = {
        'default': {
            'BACKEND': 'django.core.cache.backends.locmem.LocMemCache',
            'LOCATION': 'unique-snowflake',
        }
    }



# Email Configuration
EMAIL_BACKEND = config('EMAIL_BACKEND', default='django.core.mail.backends.smtp.EmailBackend')
EMAIL_HOST = config('EMAIL_HOST', default='smtp.gmail.com')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='')
DEFAULT_FROM_EMAIL = config('EMAIL_HOST_USER', default='noreply@startupplatform.com')

# Server email (for error emails)
SERVER_EMAIL = config('EMAIL_HOST_USER', default='noreply@startupplatform.com')

# Logging
# In production the deployment framework points this at the persistent
# shared/logs directory, so the log survives releases and is rotated by
# logrotate. Locally it stays next to manage.py.
DJANGO_LOG_FILE = config('DJANGO_LOG_FILE', default=str(BASE_DIR / 'django.log'))

LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'file': {
            'level': 'INFO',
            'class': 'logging.FileHandler',
            'filename': DJANGO_LOG_FILE,
        },
        'console': {
            'level': 'INFO',
            'class': 'logging.StreamHandler',
        },
    },
    'loggers': {
        'django': {
            'handlers': ['file', 'console'],
            'level': 'INFO',
            'propagate': True,
        },
        'api': {
            'handlers': ['file', 'console'],
            'level': 'INFO',
            'propagate': True,
        },
    },
}


# ══════════════════════════════════════════════════════════════════════════════
#  JAZZMIN — Django Admin UI
# ══════════════════════════════════════════════════════════════════════════════

JAZZMIN_SETTINGS = {
    # ── Branding ──────────────────────────────────────────────────────────────
    'site_title':        'StartLnk Admin',
    'site_header':       'StartLnk',
    'site_brand':        'StartLnk',
    'welcome_sign':      'StartLnk Admin Portal',
    'copyright':         'StartLnk',

    # ── Icons ─────────────────────────────────────────────────────────────────
    'site_icon':  None,
    'site_logo':  None,

    # ── Top menu ──────────────────────────────────────────────────────────────
    'topmenu_links': [
        {'name': 'Platform',   'url': 'https://startlnk.xyz', 'new_window': True},
        {'name': 'Portal UI',  'url': '/portal', 'new_window': False},
        {'app': 'api'},
    ],

    # ── User menu ─────────────────────────────────────────────────────────────
    'usermenu_links': [
        {'name': 'Platform', 'url': 'https://startlnk.xyz', 'new_window': True},
    ],

    # ── Sidebar navigation groups ─────────────────────────────────────────────
    'show_sidebar': True,
    'navigation_expanded': True,
    'hide_apps': [],
    'hide_models': [],
    'order_with_respect_to': [
        'api',
    ],
    'icons': {
        # App-level icons
        'auth':                          'fas fa-users-cog',
        'auth.group':                    'fas fa-users',
        # Model-level icons
        'api.user':                      'fas fa-user',
        'api.userprofile':               'fas fa-id-card',
        'api.startup':                   'fas fa-rocket',
        'api.startuptag':                'fas fa-tag',
        'api.position':                  'fas fa-briefcase',
        'api.application':               'fas fa-file-alt',
        'api.conversation':              'fas fa-comments',
        'api.message':                   'fas fa-envelope',
        'api.team':                      'fas fa-users',
        'api.teammember':                'fas fa-user-plus',
        'api.notification':              'fas fa-bell',
        'api.favorite':                  'fas fa-heart',
        'api.interest':                  'fas fa-star',
        'api.fileupload':                'fas fa-file-upload',
        'api.profileview':               'fas fa-eye',
        'api.useronboardingpreferences': 'fas fa-sliders-h',
        'api.userinteraction':           'fas fa-mouse-pointer',
        'api.startupinteraction':        'fas fa-chart-line',
    },
    'default_icon_parents': 'fas fa-chevron-circle-right',
    'default_icon_children': 'fas fa-circle',

    # ── Appearance ────────────────────────────────────────────────────────────
    'related_modal_active': True,
    'custom_css': None,
    'custom_js':  None,
    'use_google_fonts_cdn': True,
    'show_ui_builder': False,
    'changeform_format': 'horizontal_tabs',
    'changeform_format_overrides': {
        'auth.user':  'collapsible',
        'auth.group': 'vertical_tabs',
    },
}

JAZZMIN_UI_TWEAKS = {
    # Dark theme — closest match to the portal's dark glassmorphism
    'navbar_small_text':    False,
    'footer_small_text':    False,
    'body_small_text':      False,
    'brand_small_text':     False,
    'brand_colour':         'navbar-dark',
    'accent':               'accent-indigo',
    'navbar':               'navbar-dark',
    'no_navbar_border':     True,
    'navbar_fixed':         True,
    'layout_boxed':         False,
    'footer_fixed':         False,
    'sidebar_fixed':        True,
    'sidebar':              'sidebar-dark-indigo',
    'sidebar_nav_small_text':   False,
    'sidebar_disable_expand':   False,
    'sidebar_nav_child_indent': True,
    'sidebar_nav_compact_style': False,
    'sidebar_nav_legacy_style':  False,
    'sidebar_nav_flat_style':    False,
    'theme':                'darkly',
    'dark_mode_theme':      'darkly',
    'button_classes': {
        'primary':   'btn-primary',
        'secondary': 'btn-secondary',
        'info':      'btn-info',
        'warning':   'btn-warning',
        'danger':    'btn-danger',
        'success':   'btn-success',
    },
}
