from datetime import date

import pytest

from apps.academy.models import AttendanceRecord, GuardianContact
from apps.accounts.constants import CUSTOMER


@pytest.fixture
def student_user(student, make_student):
    profile = make_student("Alice Student", user=student, phone="9800000000", institution="ABC School",
                           level="Grade 9", admin_notes="PRIVATE NOTE")
    GuardianContact.objects.create(student=profile, name="Parent", phone="9811111111", is_primary=True)
    return student


@pytest.mark.django_db
def test_student_sees_own_profile_without_private_fields(client, student_user):
    client.force_authenticate(student_user)
    body = client.get("/api/v1/me/profile/").json()
    assert set(body) == {"id", "full_name", "email", "phone", "institution", "level", "active_enrollments"}
    assert "PRIVATE NOTE" not in str(body) and "9811111111" not in str(body)


@pytest.mark.django_db
def test_student_can_only_patch_phone_and_institution(client, student_user):
    client.force_authenticate(student_user)
    r = client.patch("/api/v1/me/profile/", {"phone": "9822222222", "full_name": "Hacker", "level": "PhD"}, format="json")
    assert r.status_code == 200
    body = client.get("/api/v1/me/profile/").json()
    assert body["phone"] == "9822222222" and body["full_name"] == "Alice Student" and body["level"] == "Grade 9"


@pytest.mark.django_db
def test_profile_requires_student_role_and_linked_record(client, make_user, student):
    client.force_authenticate(make_user("c@example.test", roles=[CUSTOMER]))
    assert client.get("/api/v1/me/profile/").status_code == 403
    client.force_authenticate(student)  # has the role but no profile row
    assert client.get("/api/v1/me/profile/").status_code == 404
    client.force_authenticate(None)
    assert client.get("/api/v1/me/profile/").status_code == 401


@pytest.mark.django_db
def test_student_sees_only_own_enrollments_batches_attendance(client, student_user, active_enrollment, program, batch,
                                                              instructor):
    from apps.academy import services
    from apps.academy.models import Enrollment

    pending = services.enroll_student(student_user.student_profile, program, batch=batch)
    mine = services.change_enrollment_status(pending, Enrollment.Status.ACTIVE)
    other = active_enrollment("Bob Other")
    services.assign_instructor(batch, instructor)
    session = services.open_session(batch, date(2026, 11, 5))
    AttendanceRecord.objects.create(session=session, enrollment=mine, status="present")
    AttendanceRecord.objects.create(session=session, enrollment=other, status="absent")

    client.force_authenticate(student_user)
    enrollments = client.get("/api/v1/me/enrollments/").json()
    assert enrollments["count"] == 1 and enrollments["results"][0]["id"] == str(mine.pk)
    assert "admin_notes" not in enrollments["results"][0]

    batches = client.get("/api/v1/me/batches/").json()["results"]
    assert [b["id"] for b in batches] == [str(batch.pk)]
    assert batches[0]["instructors"] == [{"name": "Ms Instructor"}]  # name only, no email

    att = client.get("/api/v1/me/attendance/").json()
    assert att["count"] == 1
    assert att["results"][0] == {"date": "2026-11-05", "batch_id": str(batch.pk), "status": "present"}
    assert att["summary"] == {"present": 1, "absent": 0, "late": 0, "excused": 0}
    assert client.get("/api/v1/me/attendance/?batch=999999").json()["count"] == 0
    assert client.get("/api/v1/me/attendance/?batch=abc").json()["count"] == 0
