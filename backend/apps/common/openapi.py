from django.conf import settings
from rest_framework.permissions import AllowAny, IsAdminUser


def openapi_permissions():
    """Schema/docs are public only when OPENAPI_PUBLIC is on (dev); otherwise staff only."""
    return [AllowAny] if settings.OPENAPI_PUBLIC else [IsAdminUser]
