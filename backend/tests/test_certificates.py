from datetime import date

import pytest
from django.db import IntegrityError, transaction

from apps.academy import services as acad
from apps.academy.models import Enrollment
from apps.audit.models import AuditLog
from apps.certificates import services
from apps.certificates.models import Certificate, CertificateVerificationLog
from apps.common.exceptions import ApiValidationError

VALID_KEYS = {"valid", "status", "certificate_number", "recipient_name", "program_name", "issuer", "issue_date",
              "completion_date", "duration", "grade", "checked_at"}
INACTIVE_KEYS = {"valid", "status", "certificate_number", "issuer", "checked_at"}


# ---- issuing ---------------------------------------------------------------------------------
@pytest.mark.django_db
def test_issue_requires_completed_enrollment(make_student, program, batch):
    e = acad.enroll_student(make_student(), program, batch=batch)
    with pytest.raises(ApiValidationError) as exc:
        services.issue_certificate(e)
    assert exc.value.api_code == "not_completed"
    e = acad.change_enrollment_status(e, Enrollment.Status.ACTIVE)
    with pytest.raises(ApiValidationError):
        services.issue_certificate(e)


@pytest.mark.django_db
def test_number_code_and_snapshots(completed_enrollment, admin_user):
    e = completed_enrollment("Alice Student")
    cert = services.issue_certificate(e, actor=admin_user, issue_date=date(2026, 12, 20))
    assert cert.certificate_number == "RB-2026-000001"
    assert len(cert.verification_code) >= 20 and cert.verification_code != cert.certificate_number
    assert cert.recipient_name == "Alice Student" and cert.program_name == e.program.title
    second = services.issue_certificate(completed_enrollment("Bob"), issue_date=date(2026, 12, 21))
    assert second.certificate_number == "RB-2026-000002"
    assert AuditLog.objects.filter(action="certificate.issued", target_id=str(cert.pk)).exists()


@pytest.mark.django_db
def test_only_one_valid_certificate_per_enrollment(completed_enrollment):
    e = completed_enrollment()
    cert = services.issue_certificate(e)
    with pytest.raises(ApiValidationError) as exc:
        services.issue_certificate(e)
    assert exc.value.api_code == "already_issued"
    with pytest.raises(IntegrityError), transaction.atomic():  # and the database agrees
        Certificate.objects.create(enrollment=e, certificate_number="X-1", verification_code="dup-code-1",
                                   recipient_name="x", program_name="x", issue_date=date.today())
    services.revoke_certificate(cert, reason="Issued in error")
    assert services.issue_certificate(e).status == "valid"  # a fresh certificate is allowed after revocation


@pytest.mark.django_db
def test_database_requires_reason_and_time_for_revoked(completed_enrollment):
    e = completed_enrollment()
    with pytest.raises(IntegrityError), transaction.atomic():
        Certificate.objects.create(enrollment=e, certificate_number="X-2", verification_code="rv-code-1",
                                   recipient_name="x", program_name="x", issue_date=date.today(), status="revoked")


# ---- public verification ----------------------------------------------------------------------
@pytest.mark.django_db
def test_valid_certificate_exact_public_fields_and_no_private_data(client, certificate):
    r = client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/")
    body = r.json()
    assert r.status_code == 200 and set(body) == VALID_KEYS
    assert body["valid"] is True and body["status"] == "valid"
    assert body["recipient_name"] == "Alice Student"
    assert body["grade"] is None  # hidden unless show_grade is set
    text = r.content.decode()
    for private in ("9800000000", "alice@example.test", "secret remark", "Issued in error"):
        assert private not in text
    assert r["Cache-Control"] == "no-store"


@pytest.mark.django_db
def test_grade_only_when_enabled(client, completed_enrollment):
    cert = services.issue_certificate(completed_enrollment(), show_grade=True)
    assert client.get(f"/api/v1/verify/certificates/{cert.verification_code}/").json()["grade"] == "A"


@pytest.mark.django_db
def test_revoked_certificate_never_verifies_as_valid(client, certificate, manager):
    services.revoke_certificate(certificate, reason="Fraudulent attendance", actor=manager)
    r = client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/")
    body = r.json()
    assert r.status_code == 200 and body["valid"] is False and body["status"] == "revoked"
    assert set(body) == INACTIVE_KEYS
    assert "Alice" not in r.content.decode() and "Fraudulent" not in r.content.decode()


@pytest.mark.django_db
def test_unknown_code_is_404_and_logged(client):
    r = client.get("/api/v1/verify/certificates/not-a-real-code/")
    assert r.status_code == 404 and r.json()["code"] == "not_found"
    entry = CertificateVerificationLog.objects.get()
    assert entry.result == "not_found" and entry.certificate is None and entry.code_hint == "not-a-"
    assert client.get("/api/v1/verify/certificates/" + "x" * 200 + "/").status_code == 404


@pytest.mark.django_db
def test_certificate_number_is_not_a_lookup_key(client, certificate):
    assert client.get(f"/api/v1/verify/certificates/{certificate.certificate_number}/").status_code == 404


@pytest.mark.django_db
def test_verification_log_holds_no_raw_ip(client, certificate):
    client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/", REMOTE_ADDR="203.0.113.9")
    entry = CertificateVerificationLog.objects.get()
    assert entry.result == "valid" and entry.certificate_id == certificate.pk
    assert "203.0.113.9" not in entry.ip_hash and len(entry.ip_hash) == 32
    with pytest.raises(PermissionError):
        entry.result = "revoked"
        entry.save()


@pytest.mark.django_db
def test_snapshot_survives_student_rename(client, certificate):
    student = certificate.enrollment.student
    student.full_name = "Someone Else"
    student.save()
    body = client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/").json()
    assert body["recipient_name"] == "Alice Student"


@pytest.mark.django_db
def test_verify_endpoint_is_throttled(client, certificate):
    url = f"/api/v1/verify/certificates/{certificate.verification_code}/"
    codes = [client.get(url).status_code for _ in range(35)]
    assert 429 in codes


@pytest.mark.django_db
def test_qr_png(client, certificate):
    pytest.importorskip("qrcode")
    r = client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/qr/", HTTP_ACCEPT="text/html")
    assert r.status_code == 200 and r["Content-Type"] == "image/png" and r.content[:8] == b"\x89PNG\r\n\x1a\n"
    assert client.get("/api/v1/verify/certificates/nope/qr/").status_code == 404


# ---- revoke / reissue -------------------------------------------------------------------------
@pytest.mark.django_db
def test_revoke_rules(certificate, manager):
    with pytest.raises(ApiValidationError):
        services.revoke_certificate(certificate, reason="   ")
    revoked = services.revoke_certificate(certificate, reason="Wrong person", actor=manager)
    assert revoked.status == "revoked" and revoked.revoked_by == manager and revoked.revoked_at
    with pytest.raises(ApiValidationError) as exc:
        services.revoke_certificate(certificate, reason="again")
    assert exc.value.api_code == "invalid_transition"
    assert AuditLog.objects.filter(action="certificate.revoked").exists()


@pytest.mark.django_db
def test_reissue_supersedes_old_code(client, certificate, manager):
    certificate.enrollment.student.full_name = "Alice Corrected"
    certificate.enrollment.student.save()
    new = services.reissue_certificate(certificate, actor=manager)
    certificate.refresh_from_db()
    assert certificate.status == "superseded" and certificate.superseded_by_id == new.pk
    assert new.recipient_name == "Alice Corrected" and new.status == "valid"
    old = client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/").json()
    assert old["valid"] is False and old["status"] == "superseded" and set(old) == INACTIVE_KEYS
    assert client.get(f"/api/v1/verify/certificates/{new.verification_code}/").json()["valid"] is True
    with pytest.raises(ApiValidationError):
        services.reissue_certificate(certificate)  # superseded cannot be reissued again


@pytest.mark.django_db
def test_revoked_cannot_be_reissued(certificate):
    services.revoke_certificate(certificate, reason="x")
    with pytest.raises(ApiValidationError):
        services.reissue_certificate(certificate)


# ---- permissions via API ---------------------------------------------------------------------
@pytest.mark.django_db
def test_only_managers_and_admins_can_issue_and_revoke(client, certificate, completed_enrollment, student, instructor,
                                                       manager, admin_user):
    e = completed_enrollment("Second")
    for user in (None, student, instructor):
        client.force_authenticate(user)
        expected = 401 if user is None else 403
        assert client.post("/api/v1/admin/certificates/", {"enrollment_id": str(e.pk)}, format="json").status_code == expected
        assert client.post(f"/api/v1/admin/certificates/{certificate.pk}/revoke/", {"reason": "x"}, format="json").status_code == expected
        assert client.get("/api/v1/admin/certificates/").status_code == expected

    client.force_authenticate(manager)
    r = client.post("/api/v1/admin/certificates/", {"enrollment_id": str(e.pk), "show_grade": True}, format="json")
    assert r.status_code == 201 and r.json()["issued_by_name"] == manager.email and r.json()["show_grade"] is True
    r = client.post(f"/api/v1/admin/certificates/{certificate.pk}/revoke/", {}, format="json")
    assert r.status_code == 400 and "reason" in r.json()["errors"]
    r = client.post(f"/api/v1/admin/certificates/{certificate.pk}/revoke/", {"reason": "Duplicate record"}, format="json")
    assert r.status_code == 200 and r.json()["status"] == "revoked" and r.json()["revocation_reason"] == "Duplicate record"

    client.force_authenticate(admin_user)
    assert client.post(f"/api/v1/admin/certificates/{r.json()['id']}/reissue/", format="json").status_code == 400  # revoked


@pytest.mark.django_db
def test_admin_list_search_and_verification_log(client, manager, certificate):
    client.get(f"/api/v1/verify/certificates/{certificate.verification_code}/")
    client.force_authenticate(manager)
    assert client.get("/api/v1/admin/certificates/?search=RB-").json()["count"] == 1
    log = client.get(f"/api/v1/admin/certificates/{certificate.pk}/verification-log/").json()
    assert log["count"] == 1 and set(log["results"][0]) == {"created_at", "result"}


@pytest.mark.django_db
def test_students_see_only_their_own_certificates(client, student, certificate, make_student, completed_enrollment):
    mine = certificate.enrollment.student
    mine.user = student
    mine.save()
    other = services.issue_certificate(completed_enrollment("Other Person"))
    client.force_authenticate(student)
    body = client.get("/api/v1/me/certificates/").json()
    assert body["count"] == 1 and body["results"][0]["certificate_number"] == certificate.certificate_number
    assert set(body["results"][0]) == {"id", "certificate_number", "program_name", "issue_date", "status",
                                       "verification_code", "verification_url", "qr_code_url"}
    assert other.certificate_number not in str(body)
    assert body["results"][0]["qr_code_url"].endswith(f"/verify/certificates/{certificate.verification_code}/qr/")


@pytest.mark.django_db
def test_django_admin_certificate_access(client, manager, instructor, certificate):
    client.force_login(manager)
    assert client.get("/admin/certificates/certificate/").status_code == 200
    assert client.get("/admin/certificates/certificate/add/").status_code == 403
    client.force_login(instructor)
    assert client.get("/admin/certificates/certificate/").status_code == 403
