from django.http import HttpResponse
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import status as http, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.constants import ADMIN, SUPER_ADMIN
from apps.accounts.permissions import HasAnyRole
from apps.audit.services import record as audit
from apps.common.negotiation import IgnoreClientContentNegotiation
from apps.common.qr import make_qr_png

from . import services
from .models import StaffProfile
from .serializers import StaffAdminSerializer

NOT_FOUND = {"detail": "Employee not found.", "code": "not_found"}


def _lookup(code):
    if not code or len(code) > 64:
        return None
    staff = StaffProfile.objects.filter(verification_code=code).first()
    # Profiles with public verification switched off look exactly like unknown codes.
    return staff if staff and staff.public_verification_enabled else None


class PublicEmployeeVerifyView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "verify_public"

    @extend_schema(responses={200: OpenApiTypes.OBJECT, 404: OpenApiTypes.OBJECT})
    def get(self, request, code):
        staff = _lookup(code)
        if staff is None:
            return Response(NOT_FOUND, status=http.HTTP_404_NOT_FOUND)
        response = Response(services.public_payload(staff, request))
        response["Cache-Control"] = "no-store"
        return response


class PublicEmployeeQrView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "verify_public"
    content_negotiation_class = IgnoreClientContentNegotiation

    @extend_schema(responses={200: OpenApiTypes.BINARY})
    def get(self, request, code):
        staff = _lookup(code)
        if staff is None:
            return Response(NOT_FOUND, status=http.HTTP_404_NOT_FOUND)
        response = HttpResponse(make_qr_png(staff.verification_url), content_type="image/png")
        response["Cache-Control"] = "public, max-age=3600"
        return response


class StaffAdminViewSet(viewsets.ModelViewSet):
    """Admins and super admins only. No hard delete: set status to inactive/former."""

    permission_classes = [HasAnyRole(ADMIN, SUPER_ADMIN)]
    serializer_class = StaffAdminSerializer
    queryset = StaffProfile.objects.all()
    http_method_names = ["get", "post", "patch", "head", "options"]
    search_fields = ["full_name", "staff_id", "designation"]
    filterset_fields = ["status", "public_verification_enabled"]
    ordering_fields = ["full_name", "created_at"]

    def perform_create(self, serializer):
        staff = serializer.save()
        audit("staff.created", actor=self.request.user, target=staff, changes={"staff_id": staff.staff_id})

    def perform_update(self, serializer):
        old_status = serializer.instance.status
        staff = serializer.save()
        changed = sorted(serializer.validated_data.keys())
        audit("staff.updated", actor=self.request.user, target=staff, changes={"fields": changed})
        if staff.status != old_status:
            audit("staff.status_changed", actor=self.request.user, target=staff,
                  changes={"staff_id": staff.staff_id, "from": old_status, "to": staff.status})

    @extend_schema(request=None, responses=StaffAdminSerializer)
    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        staff = services.set_status(self.get_object(), StaffProfile.Status.INACTIVE, actor=request.user)
        return Response(self.get_serializer(staff).data)

    @extend_schema(request=None, responses=StaffAdminSerializer)
    @action(detail=True, methods=["post"], url_path="regenerate-code")
    def regenerate_code(self, request, pk=None):
        staff = services.regenerate_code(self.get_object(), actor=request.user)
        return Response(self.get_serializer(staff).data)
