from django.db.models import Count, Q
from drf_spectacular.utils import extend_schema
from rest_framework import mixins, status as http, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.permissions import SAFE_METHODS
from rest_framework.response import Response

from apps.accounts.models import User
from apps.audit.services import record as audit

from . import services
from .models import (
    Assessment, AttendanceSession, Batch, BatchInstructor, Enrollment, GuardianContact, Program, ProgramCategory,
    StudentProfile,
)
from .permissions import IsAcademyManager, IsAcademyStaff, is_manager
from .serializers_admin import (
    AssessmentAdminSerializer, BatchAdminSerializer, CompleteEnrollmentSerializer, EnrollmentAdminSerializer,
    GuardianAdminSerializer, InstructorAssignSerializer, ProgramAdminSerializer, ProgramCategoryAdminSerializer,
    RecordInSerializer, RecordOutSerializer, RosterEntrySerializer, SessionAdminSerializer, StudentAdminSerializer,
    enrollments_visible_to,
)


class ManagerViewSet(viewsets.ModelViewSet):
    """Base: academy managers / admins only. Every write is validated server-side."""

    permission_classes = [IsAcademyManager]


class ProgramCategoryViewSet(ManagerViewSet):
    queryset = ProgramCategory.objects.all()
    serializer_class = ProgramCategoryAdminSerializer
    search_fields = ["name"]


class ProgramViewSet(ManagerViewSet):
    queryset = Program.objects.select_related("category")
    serializer_class = ProgramAdminSerializer
    search_fields = ["title", "summary", "slug"]
    filterset_fields = ["status", "category", "is_demo"]
    ordering_fields = ["title", "created_at"]

    def destroy(self, request, *args, **kwargs):
        program = self.get_object()
        if program.batches.exists() or program.enrollments.exists():
            from apps.common.exceptions import ApiValidationError

            raise ApiValidationError({"non_field_errors": ["Programs with batches or enrollments cannot be deleted; archive them."]},
                                     api_code="protected")
        return super().destroy(request, *args, **kwargs)


class StudentViewSet(ManagerViewSet):
    queryset = StudentProfile.objects.all()
    serializer_class = StudentAdminSerializer
    search_fields = ["full_name", "email", "phone", "institution"]
    filterset_fields = ["is_active", "is_minor"]
    ordering_fields = ["full_name", "created_at"]

    def perform_destroy(self, instance):
        # Student records carry history (enrollments, attendance); deactivate instead of deleting.
        from apps.common.exceptions import ApiValidationError

        if instance.enrollments.exists():
            raise ApiValidationError({"non_field_errors": ["Students with enrollments cannot be deleted; deactivate them."]},
                                     api_code="protected")
        audit("student.deleted", actor=self.request.user, target=instance)
        instance.delete()


class GuardianViewSet(ManagerViewSet):
    queryset = GuardianContact.objects.select_related("student")
    serializer_class = GuardianAdminSerializer
    filterset_fields = ["student"]
    search_fields = ["name", "phone"]


class BatchViewSet(viewsets.ModelViewSet):
    """Managers: full CRUD. Instructors: read-only access to batches they are assigned to (others are 404)."""

    serializer_class = BatchAdminSerializer
    permission_classes = [IsAcademyStaff]
    search_fields = ["name", "program__title"]
    filterset_fields = ["program", "status"]
    ordering_fields = ["start_date", "name"]

    def get_permissions(self):
        if self.action in ("list", "retrieve", "roster", "sessions"):
            return [IsAcademyStaff()]
        return [IsAcademyManager()]

    def get_queryset(self):
        qs = Batch.objects.select_related("program").prefetch_related("instructors").annotate(
            enrolled_count=Count("enrollments", filter=Q(enrollments__status__in=Enrollment.OPEN_STATUSES))
        )
        user = self.request.user
        if not is_manager(user):
            qs = qs.filter(pk__in=BatchInstructor.objects.filter(instructor=user).values("batch_id"))
        return qs

    @extend_schema(request=InstructorAssignSerializer, responses=BatchAdminSerializer)
    @action(detail=True, methods=["post"], url_path="instructors")
    def add_instructor(self, request, pk=None):
        batch = self.get_object()
        data = InstructorAssignSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            user = User.objects.get(pk=data.validated_data["user_id"])
        except User.DoesNotExist:
            raise NotFound("User not found.")
        services.assign_instructor(batch, user, actor=request.user)
        return Response(self.get_serializer(self.get_queryset().get(pk=batch.pk)).data, status=http.HTTP_201_CREATED)

    @extend_schema(responses={204: None})
    @action(detail=True, methods=["delete"], url_path=r"instructors/(?P<user_id>\d+)")
    def remove_instructor(self, request, pk=None, user_id=None):
        batch = self.get_object()
        user = User.objects.filter(pk=int(user_id)).first()
        if user is None:
            raise NotFound("User not found.")
        services.remove_instructor(batch, user, actor=request.user)
        return Response(status=http.HTTP_204_NO_CONTENT)

    @extend_schema(responses=RosterEntrySerializer(many=True))
    @action(detail=True, methods=["get"], pagination_class=None, filter_backends=[])
    def roster(self, request, pk=None):
        batch = self.get_object()
        rows = batch.enrollments.filter(status=Enrollment.Status.ACTIVE).select_related("student").order_by(
            "student__full_name"
        )
        return Response(RosterEntrySerializer(rows, many=True).data)

    @extend_schema(request=SessionAdminSerializer, responses=SessionAdminSerializer(many=True))
    @action(detail=True, methods=["get", "post"], pagination_class=None, filter_backends=[],
            permission_classes=[IsAcademyStaff])
    def sessions(self, request, pk=None):
        batch = self.get_object()
        if request.method == "GET":
            return Response(SessionAdminSerializer(batch.sessions.all(), many=True).data)
        data = SessionAdminSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        session = services.open_session(
            batch, data.validated_data["date"], topic=data.validated_data.get("topic", ""), actor=request.user
        )
        return Response(SessionAdminSerializer(session).data, status=http.HTTP_201_CREATED)


class SessionViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = SessionAdminSerializer
    permission_classes = [IsAcademyStaff]
    filterset_fields = ["batch", "date"]

    def get_queryset(self):
        qs = AttendanceSession.objects.select_related("batch")
        if not is_manager(self.request.user):
            qs = qs.filter(batch__in=BatchInstructor.objects.filter(instructor=self.request.user).values("batch_id"))
        return qs

    @extend_schema(request=RecordInSerializer(many=True), responses=RecordOutSerializer(many=True))
    @action(detail=True, methods=["get", "put"], pagination_class=None, filter_backends=[])
    def records(self, request, pk=None):
        session = self.get_object()
        if request.method == "PUT":
            data = RecordInSerializer(data=request.data, many=True)
            data.is_valid(raise_exception=True)
            services.mark_attendance(session, data.validated_data, actor=request.user)
        rows = session.records.select_related("enrollment__student").order_by("enrollment__student__full_name")
        return Response(RecordOutSerializer(rows, many=True).data)


class EnrollmentViewSet(ManagerViewSet):
    queryset = Enrollment.objects.select_related("student", "program", "batch", "completion")
    serializer_class = EnrollmentAdminSerializer
    search_fields = ["student__full_name", "program__title"]
    filterset_fields = ["student", "program", "batch", "status"]
    ordering_fields = ["enrolled_at"]
    http_method_names = ["get", "post", "patch", "head", "options"]  # no hard delete: use status

    @extend_schema(request=CompleteEnrollmentSerializer, responses=EnrollmentAdminSerializer)
    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        enrollment = self.get_object()
        data = CompleteEnrollmentSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.complete_enrollment(enrollment, actor=request.user, **data.validated_data)
        return Response(self.get_serializer(self.get_queryset().get(pk=enrollment.pk)).data)


class AssessmentViewSet(viewsets.ModelViewSet):
    serializer_class = AssessmentAdminSerializer
    permission_classes = [IsAcademyStaff]
    filterset_fields = ["enrollment", "kind"]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_permissions(self):
        if self.action == "destroy":
            return [IsAcademyManager()]
        return [IsAcademyStaff()]

    def get_queryset(self):
        visible = enrollments_visible_to(self.request.user).values("pk")
        return Assessment.objects.filter(enrollment__in=visible).select_related("enrollment__student")
