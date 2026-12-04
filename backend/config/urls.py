from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

from apps.common.openapi import openapi_permissions
from apps.common.views import HealthView

admin.site.site_header = "Robokart Operations"
admin.site.site_title = "Robokart Admin"
admin.site.index_title = "Operations console"

api_v1 = [
    path("health/", HealthView.as_view(), name="health"),
    path("auth/", include("apps.accounts.urls")),
    path("", include("apps.content.urls")),
    path("", include("apps.academy.urls")),
    path("", include("apps.certificates.urls")),
    path("", include("apps.employees.urls")),
    path("", include("apps.commerce.urls")),
]

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/v1/", include(api_v1)),
    path("api/schema/", SpectacularAPIView.as_view(permission_classes=openapi_permissions()), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema", permission_classes=openapi_permissions()),
        name="docs",
    ),
]
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
