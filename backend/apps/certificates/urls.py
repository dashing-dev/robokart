from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

admin_router = SimpleRouter()
admin_router.register("admin/certificates", views.CertificateAdminViewSet, basename="admin-certificate")

urlpatterns = [
    path("verify/certificates/<str:code>/", views.PublicVerifyView.as_view(), name="certificate-verify"),
    path("verify/certificates/<str:code>/qr/", views.PublicQrView.as_view(), name="certificate-qr"),
    path("me/certificates/", views.MeCertificateList.as_view({"get": "list"}), name="me-certificates"),
] + admin_router.urls
