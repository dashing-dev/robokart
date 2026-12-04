from django.db.models import Count, Q
from rest_framework import generics
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.common.pagination import StandardPagination

from .models import AttendanceRecord, Batch, Enrollment, StudentProfile
from .permissions import IsStudent
from .serializers_me import (
    MeAttendanceSerializer, MeBatchSerializer, MeEnrollmentSerializer, MeProfileSerializer,
)


class MeProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsStudent]
    serializer_class = MeProfileSerializer
    http_method_names = ["get", "patch", "head", "options"]

    def get_object(self):
        try:
            return StudentProfile.objects.get(user=self.request.user, is_active=True)
        except StudentProfile.DoesNotExist:
            raise NotFound("No student profile is linked to this account.")


class MeEnrollmentList(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = MeEnrollmentSerializer
    filter_backends = []

    def get_queryset(self):
        return Enrollment.objects.filter(student__user=self.request.user).select_related("program", "batch")


class MeBatchList(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = MeBatchSerializer
    filter_backends = []

    def get_queryset(self):
        return (
            Batch.objects.filter(
                enrollments__student__user=self.request.user,
                enrollments__status__in=[Enrollment.Status.ACTIVE, Enrollment.Status.COMPLETED],
            )
            .select_related("program")
            .prefetch_related("instructors")
            .distinct()
        )


class AttendancePagination(StandardPagination):
    def get_paginated_response(self, data):
        response = super().get_paginated_response(data)
        counts = self.page.paginator.object_list.aggregate(
            present=Count("pk", filter=Q(status="present")),
            absent=Count("pk", filter=Q(status="absent")),
            late=Count("pk", filter=Q(status="late")),
            excused=Count("pk", filter=Q(status="excused")),
        )
        response.data["summary"] = counts
        return response


class MeAttendanceList(generics.ListAPIView):
    permission_classes = [IsStudent]
    serializer_class = MeAttendanceSerializer
    pagination_class = AttendancePagination
    filter_backends = []

    def get_queryset(self):
        qs = AttendanceRecord.objects.filter(enrollment__student__user=self.request.user).select_related("session")
        batch = self.request.query_params.get("batch")
        if batch:
            if not batch.isdigit():
                return qs.none()
            qs = qs.filter(session__batch_id=int(batch))
        return qs.order_by("-session__date", "-id")
