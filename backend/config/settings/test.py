from .dev import *  # noqa: F401,F403

SECRET_KEY = "test-only-key"
PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}
AUTH_PASSWORD_VALIDATORS = []
MEDIA_ROOT = "/tmp/robokart-test-media"
PRIVATE_MEDIA_ROOT = "/tmp/robokart-test-private"
