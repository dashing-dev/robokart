import secrets

from django.conf import settings
from django.db import models
from django.db.models import Q


def new_verification_code():
    return secrets.token_urlsafe(16)  # 128 bits of entropy; not derivable from the certificate number


class CertificateCounter(models.Model):
    """Per-year sequence for certificate numbers. Row-locked while numbers are allocated."""

    year = models.PositiveSmallIntegerField(primary_key=True)
    last_number = models.PositiveIntegerField(default=0)


class Certificate(models.Model):
    class Status(models.TextChoices):
        VALID = "valid", "Valid"
        REVOKED = "revoked", "Revoked"
        SUPERSEDED = "superseded", "Superseded (replaced by a reissue)"

    enrollment = models.ForeignKey("academy.Enrollment", on_delete=models.PROTECT, related_name="certificates")
    certificate_number = models.CharField(max_length=20, unique=True, editable=False)
    verification_code = models.CharField(max_length=64, unique=True, default=new_verification_code, editable=False)

    # Snapshots: later edits to the student or program never silently change an issued certificate.
    recipient_name = models.CharField(max_length=150)
    program_name = models.CharField(max_length=200)
    duration = models.CharField(max_length=80, blank=True)
    completion_date = models.DateField(null=True, blank=True)
    grade = models.CharField(max_length=30, blank=True)
    show_grade = models.BooleanField(default=False, help_text="Reveal the grade on the public verification page.")
    issuer = models.CharField(max_length=150, default="Robokart Innovation Academy")
    issue_date = models.DateField()

    status = models.CharField(max_length=12, choices=Status.choices, default=Status.VALID, db_index=True)
    issued_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="+")
    issued_at = models.DateTimeField(auto_now_add=True)
    revoked_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    revoked_at = models.DateTimeField(null=True, blank=True)
    revocation_reason = models.CharField(max_length=300, blank=True, help_text="Internal. Never shown publicly.")
    superseded_by = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="supersedes")

    class Meta:
        ordering = ["-issued_at", "-id"]
        constraints = [
            # At most one valid certificate per enrollment.
            models.UniqueConstraint(
                fields=["enrollment"], condition=Q(status="valid"), name="certificates_one_valid_per_enrollment"
            ),
            models.CheckConstraint(
                condition=~Q(status="revoked") | (Q(revoked_at__isnull=False) & ~Q(revocation_reason="")),
                name="certificates_revoked_has_time_and_reason",
            ),
        ]

    def __str__(self):
        return f"{self.certificate_number} - {self.recipient_name}"

    @property
    def verification_url(self):
        return f"{settings.FRONTEND_BASE_URL.rstrip('/')}/verify/certificate?code={self.verification_code}"


class CertificateVerificationLog(models.Model):
    """One row per public verification lookup. Holds no personal data about the certificate holder."""

    class Result(models.TextChoices):
        VALID = "valid", "Valid"
        REVOKED = "revoked", "Revoked"
        SUPERSEDED = "superseded", "Superseded"
        NOT_FOUND = "not_found", "Not found"

    certificate = models.ForeignKey(Certificate, null=True, blank=True, on_delete=models.SET_NULL, related_name="verifications")
    result = models.CharField(max_length=12, choices=Result.choices)
    code_hint = models.CharField(max_length=8, blank=True, help_text="First characters of the looked-up code (unknown codes only).")
    ip_hash = models.CharField(max_length=32, blank=True)
    user_agent = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]

    def __str__(self):
        return f"{self.created_at:%Y-%m-%d %H:%M} {self.result}"

    def save(self, *args, **kwargs):
        if self.pk:
            raise PermissionError("Verification log entries are immutable.")
        super().save(*args, **kwargs)
