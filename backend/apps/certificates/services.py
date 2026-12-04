"""Certificate lifecycle: issue, revoke, reissue, verify. All state changes are audited."""
import secrets  # noqa: F401  (code generation lives in models.new_verification_code)

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.academy.models import CompletionRecord, Enrollment
from apps.audit.services import record as audit
from apps.common.exceptions import ApiValidationError
from apps.common.hashing import hash_ip

from .models import Certificate, CertificateCounter, CertificateVerificationLog, new_verification_code


def _fail(field, message, code="validation_error"):
    raise ApiValidationError({field: [message]}, api_code=code)


def _next_number(year):
    counter, _ = CertificateCounter.objects.select_for_update().get_or_create(year=year)
    counter.last_number += 1
    counter.save(update_fields=["last_number"])
    return f"RB-{year}-{counter.last_number:06d}"


def _unique_code():
    while True:
        code = new_verification_code()
        if not Certificate.objects.filter(verification_code=code).exists():
            return code


def _create(enrollment, completion, *, actor, issue_date, show_grade):
    issue_date = issue_date or timezone.localdate()
    return Certificate.objects.create(
        enrollment=enrollment,
        certificate_number=_next_number(issue_date.year),
        verification_code=_unique_code(),
        recipient_name=enrollment.student.full_name,
        program_name=enrollment.program.title,
        duration=enrollment.program.duration,
        completion_date=completion.completed_on,
        grade=completion.grade,
        show_grade=show_grade,
        issuer=getattr(settings, "CERTIFICATE_ISSUER", "Robokart Innovation Academy"),
        issue_date=issue_date,
        issued_by=actor,
    )


@transaction.atomic
def issue_certificate(enrollment, *, actor=None, issue_date=None, show_grade=False):
    enrollment = Enrollment.objects.select_for_update().select_related("student", "program").get(pk=enrollment.pk)
    if enrollment.status != Enrollment.Status.COMPLETED:
        _fail("enrollment_id", "Certificates can only be issued for completed enrollments.", code="not_completed")
    completion = CompletionRecord.objects.filter(enrollment=enrollment).first()
    if completion is None:
        _fail("enrollment_id", "This enrollment has no completion record.", code="not_completed")
    if Certificate.objects.filter(enrollment=enrollment, status=Certificate.Status.VALID).exists():
        _fail("enrollment_id", "A valid certificate already exists for this enrollment.", code="already_issued")
    cert = _create(enrollment, completion, actor=actor, issue_date=issue_date, show_grade=show_grade)
    audit("certificate.issued", actor=actor, target=cert,
          changes={"number": cert.certificate_number, "enrollment_id": enrollment.pk})
    return cert


@transaction.atomic
def revoke_certificate(certificate, *, reason, actor=None):
    cert = Certificate.objects.select_for_update().get(pk=certificate.pk)
    reason = (reason or "").strip()
    if not reason:
        _fail("reason", "A reason is required to revoke a certificate.")
    if cert.status != Certificate.Status.VALID:
        _fail("status", f"Only a valid certificate can be revoked (current status: {cert.status}).", code="invalid_transition")
    cert.status = Certificate.Status.REVOKED
    cert.revoked_at = timezone.now()
    cert.revoked_by = actor
    cert.revocation_reason = reason[:300]
    cert.save(update_fields=["status", "revoked_at", "revoked_by", "revocation_reason"])
    audit("certificate.revoked", actor=actor, target=cert, changes={"number": cert.certificate_number, "reason": cert.revocation_reason})
    return cert


@transaction.atomic
def reissue_certificate(certificate, *, actor=None):
    """Replace a valid certificate (e.g. to correct a name). The old code then verifies as 'superseded'."""
    old = Certificate.objects.select_for_update().select_related("enrollment__student", "enrollment__program").get(pk=certificate.pk)
    if old.status != Certificate.Status.VALID:
        _fail("status", "Only a valid certificate can be reissued.", code="invalid_transition")
    completion = CompletionRecord.objects.get(enrollment=old.enrollment)
    # Retire the old one first so the one-valid-per-enrollment constraint holds, then link it.
    old.status = Certificate.Status.SUPERSEDED
    old.save(update_fields=["status"])
    new = _create(old.enrollment, completion, actor=actor, issue_date=None, show_grade=old.show_grade)
    old.superseded_by = new
    old.save(update_fields=["superseded_by"])
    audit("certificate.reissued", actor=actor, target=new,
          changes={"old": old.certificate_number, "new": new.certificate_number})
    return new


# --- public verification -------------------------------------------------------------------------
def verify_code(code, *, ip=None, user_agent=""):
    """Look a code up, write a log row, and return (certificate | None)."""
    cert = Certificate.objects.filter(verification_code=code).first() if code and len(code) <= 64 else None
    result = cert.status if cert else CertificateVerificationLog.Result.NOT_FOUND
    CertificateVerificationLog.objects.create(
        certificate=cert,
        result=result,
        code_hint="" if cert else (code or "")[:6],
        ip_hash=hash_ip(ip),
        user_agent=(user_agent or "")[:200],
    )
    return cert


def public_payload(cert):
    """The ONLY fields ever shown publicly. Tests pin these key sets."""
    now = timezone.now().isoformat()
    if cert.status == Certificate.Status.VALID:
        return {
            "valid": True,
            "status": "valid",
            "certificate_number": cert.certificate_number,
            "recipient_name": cert.recipient_name,
            "program_name": cert.program_name,
            "issuer": cert.issuer,
            "issue_date": cert.issue_date.isoformat(),
            "completion_date": cert.completion_date.isoformat() if cert.completion_date else None,
            "duration": cert.duration or None,
            "grade": (cert.grade or None) if cert.show_grade else None,
            "checked_at": now,
        }
    # Revoked / superseded: confirm the certificate exists and is not valid; reveal nothing about the holder.
    return {
        "valid": False,
        "status": cert.status,
        "certificate_number": cert.certificate_number,
        "issuer": cert.issuer,
        "checked_at": now,
    }
