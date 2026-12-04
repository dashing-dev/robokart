from datetime import date

import pytest

from apps.academy import services
from apps.academy.models import Assessment, AttendanceSession, Enrollment, GuardianContact


def _ids(resp):
    return {row["id"] for row in resp.json()["results"]}


@pytest.mark.django_db
def test_unauthenticated_and_students_cannot_use_admin_api(client, student, make_student):
    for path in ("students", "guardians", "enrollments", "batches", "programs", "assessments", "sessions"):
        assert client.get(f"/api/v1/admin/{path}/").status_code == 401
    client.force_authenticate(student)
    for path in ("students", "guardians", "enrollments", "batches", "programs", "assessments", "sessions"):
        assert client.get(f"/api/v1/admin/{path}/").status_code == 403


@pytest.mark.django_db
def test_instructor_has_no_access_to_student_guardian_or_enrollment_data(client, instructor):
    client.force_authenticate(instructor)
    for path in ("students", "guardians", "enrollments", "programs", "program-categories"):
        assert client.get(f"/api/v1/admin/{path}/").status_code == 403, path
    assert client.post("/api/v1/admin/batches/", {}, format="json").status_code == 403


@pytest.mark.django_db
def test_instructor_sees_only_assigned_batches(client, instructor, batch, other_batch):
    services.assign_instructor(batch, instructor)
    client.force_authenticate(instructor)
    assert _ids(client.get("/api/v1/admin/batches/")) == {str(batch.pk)}
    assert client.get(f"/api/v1/admin/batches/{batch.pk}/").status_code == 200
    assert client.get(f"/api/v1/admin/batches/{other_batch.pk}/").status_code == 404
    assert client.get(f"/api/v1/admin/batches/{other_batch.pk}/roster/").status_code == 404
    assert client.patch(f"/api/v1/admin/batches/{batch.pk}/", {"name": "X"}, format="json").status_code == 403


@pytest.mark.django_db
def test_roster_exposes_minimal_fields_only(client, instructor, batch, active_enrollment):
    e = active_enrollment("Alice Student")
    e.student.phone = "9800000000"
    e.student.save()
    services.assign_instructor(batch, instructor)
    client.force_authenticate(instructor)
    rows = client.get(f"/api/v1/admin/batches/{batch.pk}/roster/").json()
    assert rows == [{"enrollment_id": str(e.pk), "student_name": "Alice Student", "status": "active"}]


@pytest.mark.django_db
def test_instructor_attendance_limited_to_assigned_batch(client, instructor, batch, other_batch, active_enrollment):
    e = active_enrollment("Alice Student")
    services.assign_instructor(batch, instructor)
    client.force_authenticate(instructor)

    r = client.post(f"/api/v1/admin/batches/{batch.pk}/sessions/", {"date": "2026-11-05", "topic": "Intro"}, format="json")
    assert r.status_code == 201
    sid = r.json()["id"]
    r = client.put(f"/api/v1/admin/sessions/{sid}/records/",
                   [{"enrollment_id": str(e.pk), "status": "present"}], format="json")
    assert r.status_code == 200 and r.json()[0]["status"] == "present"

    assert client.post(f"/api/v1/admin/batches/{other_batch.pk}/sessions/", {"date": "2026-11-05"}, format="json").status_code == 404
    foreign = AttendanceSession.objects.create(batch=other_batch, date=date(2026, 11, 6))
    assert client.get(f"/api/v1/admin/sessions/{foreign.pk}/records/").status_code == 404
    assert _ids(client.get("/api/v1/admin/sessions/")) == {sid}


@pytest.mark.django_db
def test_instructor_assessments_scoped_to_own_batches(client, instructor, batch, other_batch, active_enrollment):
    mine = active_enrollment("Mine")
    theirs = active_enrollment("Theirs", batch_=other_batch)
    services.assign_instructor(batch, instructor)
    Assessment.objects.create(enrollment=theirs, title="T", max_score=10)
    client.force_authenticate(instructor)

    ok = client.post("/api/v1/admin/assessments/",
                     {"enrollment_id": str(mine.pk), "title": "Quiz 1", "kind": "quiz", "max_score": "10", "score": "8"},
                     format="json")
    assert ok.status_code == 201
    bad = client.post("/api/v1/admin/assessments/",
                      {"enrollment_id": str(theirs.pk), "title": "Nope", "max_score": "10"}, format="json")
    assert bad.status_code == 400 and "enrollment_id" in bad.json()["errors"]
    assert client.get("/api/v1/admin/assessments/").json()["count"] == 1
    assert client.delete(f"/api/v1/admin/assessments/{ok.json()['id']}/").status_code == 403


@pytest.mark.django_db
def test_manager_full_access_and_guardians_are_manager_only(client, manager, make_student, instructor):
    s = make_student("Minor Kid", is_minor=True)
    client.force_authenticate(manager)
    r = client.post("/api/v1/admin/guardians/",
                    {"student_id": str(s.pk), "name": "Mum", "phone": "9800000001", "is_primary": True}, format="json")
    assert r.status_code == 201
    dup = client.post("/api/v1/admin/guardians/",
                      {"student_id": str(s.pk), "name": "Dad", "phone": "9800000002", "is_primary": True}, format="json")
    assert dup.status_code == 400
    assert GuardianContact.objects.count() == 1
    client.force_authenticate(instructor)
    assert client.get("/api/v1/admin/guardians/").status_code == 403


@pytest.mark.django_db
def test_creating_student_with_login_grants_student_role(client, manager, make_user):
    login = make_user("kid@example.test")
    client.force_authenticate(manager)
    r = client.post("/api/v1/admin/students/", {"full_name": "Kid", "user_id": str(login.pk)}, format="json")
    assert r.status_code == 201 and r.json()["user_id"] == str(login.pk)
    login.clear_role_cache()
    assert login.has_role("student")


@pytest.mark.django_db
def test_assign_instructor_requires_instructor_role(client, manager, batch, student, instructor):
    client.force_authenticate(manager)
    bad = client.post(f"/api/v1/admin/batches/{batch.pk}/instructors/", {"user_id": student.pk}, format="json")
    assert bad.status_code == 400
    ok = client.post(f"/api/v1/admin/batches/{batch.pk}/instructors/", {"user_id": instructor.pk}, format="json")
    assert ok.status_code == 201 and ok.json()["instructors"][0]["id"] == str(instructor.pk)
    assert client.delete(f"/api/v1/admin/batches/{batch.pk}/instructors/{instructor.pk}/").status_code == 204


@pytest.mark.django_db
def test_django_admin_scopes_instructor(client, instructor, batch, other_batch):
    services.assign_instructor(batch, instructor)
    client.force_login(instructor)
    r = client.get("/admin/academy/batch/")
    assert r.status_code == 200
    html = r.content.decode()
    assert "Batch A" in html and "Batch B" not in html
    assert client.get("/admin/academy/studentprofile/").status_code == 403
    assert client.get("/admin/academy/guardiancontact/").status_code == 403
