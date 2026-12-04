from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views

admin_router = SimpleRouter()
admin_router.register("admin/staff", views.StaffAdminViewSet, basename="admin-staff")

urlpatterns = [
    path("verify/employees/<str:code>/", views.PublicEmployeeVerifyView.as_view(), name="employee-verify"),
    path("verify/employees/<str:code>/qr/", views.PublicEmployeeQrView.as_view(), name="employee-qr"),
] + admin_router.urls
