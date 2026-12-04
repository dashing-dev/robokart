from django.http import HttpResponse
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import mixins, status as http, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.academy.permissions import IsAcademyManager, IsStudent
from apps.audit.services import _client_ip
from apps.common.negotiation import IgnoreClientContentNegotiation
from apps.common.qr import make_qr_png

from . import services
from .models import Certificate
from .serializers import (
    CertificateAdminSerializer, IssueCertificateSerializer, MeCertificateSerializer, RevokeCertificateSerializer,
    VerificationLogSerializer,
)

NOT_FOUND = {"detail": "Certificate not found.", "code": "not_found"}


class PublicVerifyView(APIView):
    """GET /verify/certificates/{code}/ - public, throttled, minimal data."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "verify_public"

    @extend_schema(responses={200: OpenApiTypes.OBJECT, 404: OpenApiTypes.OBJECT})
    def get(self, request, code):
        cert = services.verify_code(code, ip=_client_ip(request), user_agent=request.META.get("HTTP_USER_AGENT", ""))
        if cert is None:
            # Returned (not raised) so the audit/log row written above is not rolled back with the request.
            return Response(NOT_FOUND, status=http.HTTP_404_NOT_FOUND)
        response = Response(services.public_payload(cert))
        response["Cache-Control"] = "no-store"  # a revocation must take effect immediately
        return response


class PublicQrView(APIView):
    """PNG QR code pointing at the frontend verification page for this certificate."""

    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_scope = "verify_public"
    content_negotiation_class = IgnoreClientContentNegotiation

    @extend_schema(responses={200: OpenApiTypes.BINARY})
    def get(self, request, code):
        cert = Certificate.objects.filter(verification_code=code).first() if len(code) <= 64 else None
        if cert is None:
            return Response(NOT_FOUND, status=http.HTTP_404_NOT_FOUND)
        response = HttpResponse(make_qr_png(cert.verification_url), content_type="image/png")
        response["Cache-Control"] = "public, max-age=86400"
        return response


class MeCertificateList(mixins.ListModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsStudent]
    serializer_class = MeCertificateSerializer
    filter_backends = []

    def get_queryset(self):
        return Certificate.objects.filter(enrollment__student__user=self.request.user)


class CertificateAdminViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """Issue / revoke / reissue. Academy managers, admins and super admins only."""

    permission_classes = [IsAcademyManager]
    serializer_class = CertificateAdminSerializer
    filterset_fields = ["status", "enrollment"]
    search_fields = ["certificate_number", "recipient_name", "program_name"]
    ordering_fields = ["issued_at", "certificate_number"]

    def get_queryset(self):
        return Certificate.objects.select_related("issued_by", "revoked_by")

    @extend_schema(request=IssueCertificateSerializer, responses={201: CertificateAdminSerializer})
    def create(self, request):
        data = IssueCertificateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        cert = services.issue_certificate(
            v["enrollment"], actor=request.user, issue_date=v.get("issue_date"), show_grade=v.get("show_grade", False)
        )
        return Response(self.get_serializer(cert).data, status=http.HTTP_201_CREATED)

    @extend_schema(request=RevokeCertificateSerializer, responses=CertificateAdminSerializer)
    @action(detail=True, methods=["post"])
    def revoke(self, request, pk=None):
        cert = self.get_object()
        data = RevokeCertificateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        cert = services.revoke_certificate(cert, reason=data.validated_data["reason"], actor=request.user)
        return Response(self.get_serializer(cert).data)

    @extend_schema(request=None, responses={201: CertificateAdminSerializer})
    @action(detail=True, methods=["post"])
    def reissue(self, request, pk=None):
        cert = self.get_object()
        new = services.reissue_certificate(cert, actor=request.user)
        return Response(self.get_serializer(new).data, status=http.HTTP_201_CREATED)

    @extend_schema(responses=VerificationLogSerializer(many=True))
    @action(detail=True, methods=["get"], url_path="verification-log")
    def verification_log(self, request, pk=None):
        cert = self.get_object()
        page = self.paginate_queryset(cert.verifications.all())
        return self.get_paginated_response(VerificationLogSerializer(page, many=True).data)
