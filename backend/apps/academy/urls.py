from django.urls import path
from rest_framework.routers import SimpleRouter

from . import views, views_admin, views_me

router = SimpleRouter()
router.register("programs", views.ProgramViewSet, basename="program")

admin_router = SimpleRouter()
admin_router.register("admin/program-categories", views_admin.ProgramCategoryViewSet, basename="admin-program-category")
admin_router.register("admin/programs", views_admin.ProgramViewSet, basename="admin-program")
admin_router.register("admin/students", views_admin.StudentViewSet, basename="admin-student")
admin_router.register("admin/guardians", views_admin.GuardianViewSet, basename="admin-guardian")
admin_router.register("admin/batches", views_admin.BatchViewSet, basename="admin-batch")
admin_router.register("admin/sessions", views_admin.SessionViewSet, basename="admin-session")
admin_router.register("admin/enrollments", views_admin.EnrollmentViewSet, basename="admin-enrollment")
admin_router.register("admin/assessments", views_admin.AssessmentViewSet, basename="admin-assessment")

urlpatterns = [
    path("me/profile/", views_me.MeProfileView.as_view(), name="me-profile"),
    path("me/enrollments/", views_me.MeEnrollmentList.as_view(), name="me-enrollments"),
    path("me/batches/", views_me.MeBatchList.as_view(), name="me-batches"),
    path("me/attendance/", views_me.MeAttendanceList.as_view(), name="me-attendance"),
] + router.urls + admin_router.urls
