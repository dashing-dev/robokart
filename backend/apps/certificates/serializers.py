from django.urls import reverse
from rest_framework import serializers

from apps.academy.models import Enrollment
from apps.common.fields import StringPKRelatedField

from .models import Certificate, CertificateVerificationLog


class MeCertificateSerializer(serializers.ModelSerializer):
    """A student's own certificates. No revocation reason, no staff identities."""

    id = serializers.CharField(read_only=True)
    verification_url = serializers.CharField(read_only=True)
    qr_code_url = serializers.SerializerMethodField()

    class Meta:
        model = Certificate
        fields = ["id", "certificate_number", "program_name", "issue_date", "status", "verification_code",
                  "verification_url", "qr_code_url"]

    def get_qr_code_url(self, obj) -> str:
        path = reverse("certificate-qr", kwargs={"code": obj.verification_code})
        request = self.context.get("request")
        return request.build_absolute_uri(path) if request else path


class CertificateAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    enrollment_id = serializers.SerializerMethodField()
    verification_url = serializers.CharField(read_only=True)
    issued_by_name = serializers.SerializerMethodField()
    revoked_by_name = serializers.SerializerMethodField()
    superseded_by_id = serializers.SerializerMethodField()

    class Meta:
        model = Certificate
        fields = [
            "id", "certificate_number", "verification_code", "verification_url", "enrollment_id", "recipient_name",
            "program_name", "issuer", "issue_date", "completion_date", "duration", "grade", "show_grade", "status",
            "issued_by_name", "issued_at", "revoked_by_name", "revoked_at", "revocation_reason", "superseded_by_id",
        ]
        read_only_fields = fields

    def get_enrollment_id(self, obj) -> str:
        return str(obj.enrollment_id)

    def get_issued_by_name(self, obj) -> str | None:
        return (obj.issued_by.name or obj.issued_by.email) if obj.issued_by_id else None

    def get_revoked_by_name(self, obj) -> str | None:
        return (obj.revoked_by.name or obj.revoked_by.email) if obj.revoked_by_id else None

    def get_superseded_by_id(self, obj) -> str | None:
        return str(obj.superseded_by_id) if obj.superseded_by_id else None


class IssueCertificateSerializer(serializers.Serializer):
    enrollment_id = StringPKRelatedField(source="enrollment", queryset=Enrollment.objects.all())
    issue_date = serializers.DateField(required=False)
    show_grade = serializers.BooleanField(required=False, default=False)


class RevokeCertificateSerializer(serializers.Serializer):
    reason = serializers.CharField(max_length=300, allow_blank=False, trim_whitespace=True)


class VerificationLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = CertificateVerificationLog
        fields = ["created_at", "result"]
