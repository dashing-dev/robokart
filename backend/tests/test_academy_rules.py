from concurrent.futures import ThreadPoolExecutor
from datetime import date

import pytest
from django.db import IntegrityError, connection, transaction

from apps.academy import services
from apps.academy.models import Batch, CompletionRecord, Enrollment, StudentProfile
from apps.audit.models import AuditLog
from apps.common.exceptions import ApiValidationError

S = Enrollment.Status


@pytest.mark.django_db
def test_duplicate_open_enrollment_blocked_but_allowed_after_withdrawal(make_student, program):
    s = make_student()
    first = services.enroll_student(s, program)
    with pytest.raises(ApiValidationError) as exc:
        services.enroll_student(s, program)
    assert exc.value.api_code == "duplicate_enrollment"
    services.change_enrollment_status(first, S.WITHDRAWN)
    assert services.enroll_student(s, program).status == S.PENDING


@pytest.mark.django_db
def test_database_enforces_one_open_enrollment(make_student, program):
    s = make_student()
    Enrollment.objects.create(student=s, program=program, status=S.PENDING)
    with pytest.raises(IntegrityError), transaction.atomic():
        Enrollment.objects.create(student=s, program=program, status=S.ACTIVE)


@pytest.mark.django_db
def test_batch_capacity_and_program_match(make_student, program, batch):
    from apps.academy.models import Program

    services.enroll_student(make_student("A"), program, batch=batch)
    services.enroll_student(make_student("B"), program, batch=batch)
    with pytest.raises(ApiValidationError) as exc:
        services.enroll_student(make_student("C"), program, batch=batch)
    assert exc.value.api_code == "batch_full"

    other_program = Program.objects.create(title="IoT", slug="iot", summary="s")
    with pytest.raises(ApiValidationError):
        services.enroll_student(make_student("D"), other_program, batch=batch)


@pytest.mark.django_db(transaction=True)
def test_concurrent_enrollments_cannot_exceed_capacity():
    from apps.academy.models import Program

    program = Program.objects.create(title="R", slug="r", summary="s")
    batch = Batch.objects.create(program=program, name="One seat", start_date=date(2026, 11, 1), capacity=1)
    ids = [StudentProfile.objects.create(full_name=f"S{i}").pk for i in range(3)]

    def worker(pk):
        try:
            services.enroll_student(StudentProfile.objects.get(pk=pk), program, batch=batch)
            return "ok"
        except ApiValidationError:
            return "full"
        finally:
            connection.close()

    with ThreadPoolExecutor(3) as pool:
        results = list(pool.map(worker, ids))
    assert results.count("ok") == 1 and results.count("full") == 2
    assert batch.enrollments.count() == 1


@pytest.mark.django_db
def test_status_transitions_are_enforced(client, manager, make_student, program):
    e = services.enroll_student(make_student(), program)
    client.force_authenticate(manager)
    url = f"/api/v1/admin/enrollments/{e.pk}/"
    r = client.patch(url, {"status": "completed"}, format="json")
    assert r.status_code == 400 and r.json()["code"] == "invalid_transition"
    assert client.patch(url, {"status": "active"}, format="json").status_code == 200
    assert client.patch(url, {"status": "withdrawn"}, format="json").status_code == 200
    r = client.patch(url, {"status": "active"}, format="json")
    assert r.status_code == 400 and r.json()["code"] == "invalid_transition"


@pytest.mark.django_db
def test_complete_requires_active_and_creates_record_and_audit(client, manager, make_student, program, active_enrollment):
    pending = services.enroll_student(make_student("Pending"), program)
    client.force_authenticate(manager)
    r = client.post(f"/api/v1/admin/enrollments/{pending.pk}/complete/", {}, format="json")
    assert r.status_code == 400 and r.json()["code"] == "invalid_transition"

    e = active_enrollment("Finisher")
    r = client.post(f"/api/v1/admin/enrollments/{e.pk}/complete/", {"grade": "A", "completed_on": "2026-12-20"}, format="json")
    assert r.status_code == 200
    body = r.json()
    assert body["status"] == "completed" and body["completion"]["grade"] == "A"
    assert CompletionRecord.objects.get(enrollment=e).completed_on == date(2026, 12, 20)
    assert AuditLog.objects.filter(action="enrollment.completed", target_id=str(e.pk)).exists()
    assert client.post(f"/api/v1/admin/enrollments/{e.pk}/complete/", {}, format="json").status_code == 400  # not twice


@pytest.mark.django_db
def test_student_and_program_are_immutable_on_enrollment(client, manager, make_student, program):
    e = services.enroll_student(make_student("A"), program)
    other = make_student("B")
    client.force_authenticate(manager)
    r = client.patch(f"/api/v1/admin/enrollments/{e.pk}/", {"student_id": str(other.pk)}, format="json")
    assert r.status_code == 400


@pytest.mark.django_db
def test_attendance_rules(batch, active_enrollment, make_student, program):
    e = active_enrollment("In batch")
    outsider = services.enroll_student(make_student("Pending only"), program, batch=batch)  # pending, not active
    session = services.open_session(batch, date(2026, 11, 5))
    services.mark_attendance(session, [{"enrollment": e, "status": "present"}])
    services.mark_attendance(session, [{"enrollment": e, "status": "late"}])  # upsert, not duplicate
    assert session.records.count() == 1 and session.records.get().status == "late"
    with pytest.raises(ApiValidationError):
        services.mark_attendance(session, [{"enrollment": outsider, "status": "present"}])
    with pytest.raises(ApiValidationError) as exc:
        services.open_session(batch, date(2026, 11, 5))
    assert exc.value.api_code == "duplicate_session"
    with pytest.raises(ApiValidationError):
        services.open_session(batch, date(2027, 6, 1))  # after batch end


@pytest.mark.django_db
def test_assessment_score_validation(client, manager, active_enrollment):
    e = active_enrollment()
    client.force_authenticate(manager)
    base = {"enrollment_id": str(e.pk), "title": "T", "max_score": "10"}
    assert client.post("/api/v1/admin/assessments/", {**base, "score": "11"}, format="json").status_code == 400
    assert client.post("/api/v1/admin/assessments/", {**base, "score": "-1"}, format="json").status_code == 400
    assert client.post("/api/v1/admin/assessments/", {**base, "score": "10"}, format="json").status_code == 201


@pytest.mark.django_db
def test_batch_constraints(program):
    with pytest.raises(IntegrityError), transaction.atomic():
        Batch.objects.create(program=program, name="Bad", start_date=date(2026, 12, 1), end_date=date(2026, 11, 1))


@pytest.mark.django_db
def test_batch_api_validation(client, manager, program, batch):
    client.force_authenticate(manager)
    r = client.post("/api/v1/admin/batches/", {"program_id": str(program.pk), "name": "Batch A", "start_date": "2026-11-01"}, format="json")
    assert r.status_code == 400 and "name" in r.json()["errors"]
    r = client.post("/api/v1/admin/batches/", {"program_id": str(program.pk), "name": "C", "start_date": "2026-11-10", "end_date": "2026-11-01"}, format="json")
    assert r.status_code == 400 and "end_date" in r.json()["errors"]
    r = client.post("/api/v1/admin/batches/", {"program_id": str(program.pk), "name": "C", "start_date": "2026-11-01"}, format="json")
    assert r.status_code == 201 and r.json()["enrolled_count"] == 0


@pytest.mark.django_db
def test_students_and_programs_with_history_are_protected(client, manager, make_student, program):
    s = make_student()
    services.enroll_student(s, program)
    client.force_authenticate(manager)
    assert client.delete(f"/api/v1/admin/students/{s.pk}/").status_code == 400
    assert client.delete(f"/api/v1/admin/programs/{program.pk}/").status_code == 400
