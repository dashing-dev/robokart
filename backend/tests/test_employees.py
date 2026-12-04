import pytest

from apps.audit.models import AuditLog
from apps.employees import services
from apps.employees.models import StaffProfile

PUBLIC_KEYS = {"valid", "verified", "name", "designation", "organization", "status", "photo_url", "checked_at"}
PRIVATE = ("sam.private@example.test", "9877777777", "SECRET HR NOTE", "RK-0001")


@pytest.mark.django_db
def test_staff_id_is_generated_sequentially_and_code_is_random(staff_member):
    other = StaffProfile.objects.create(full_name="Second", designation="Mentor")
    assert staff_member.staff_id == "RK-0001" and other.staff_id == "RK-0002"
    assert len(staff_member.verification_code) >= 20 and staff_member.verification_code != other.verification_code


@pytest.mark.django_db
def test_public_verification_exact_fields_no_private_data(client, staff_member):
    r = client.get(f"/api/v1/verify/employees/{staff_member.verification_code}/")
    body = r.json()
    assert r.status_code == 200 and set(body) == PUBLIC_KEYS
    assert body["valid"] is True and body["name"] == "Sam Staff" and body["status"] == "active"
    text = r.content.decode()
    for secret in PRIVATE:
        assert secret not in text


@pytest.mark.django_db
def test_staff_id_cannot_be_used_for_lookup(client, staff_member):
    assert client.get(f"/api/v1/verify/employees/{staff_member.staff_id}/").status_code == 404
    assert client.get("/api/v1/verify/employees/" + "z" * 200 + "/").status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize("status", ["inactive", "former"])
def test_non_active_staff_are_not_valid(client, staff_member, status):
    staff_member.status = status
    staff_member.save()
    body = client.get(f"/api/v1/verify/employees/{staff_member.verification_code}/").json()
    assert body["valid"] is False and body["verified"] is False and body["status"] == status
    assert set(body) == PUBLIC_KEYS


@pytest.mark.django_db
def test_disabled_public_verification_looks_like_unknown(client, staff_member):
    staff_member.public_verification_enabled = False
    staff_member.save()
    r = client.get(f"/api/v1/verify/employees/{staff_member.verification_code}/")
    assert r.status_code == 404 and r.json()["code"] == "not_found"


@pytest.mark.django_db
def test_photo_only_shown_when_approved_and_active(client, staff_member, tmp_path, settings):
    from django.core.files.uploadedfile import SimpleUploadedFile

    settings.MEDIA_ROOT = str(tmp_path)
    from PIL import Image
    import io

    buf = io.BytesIO()
    Image.new("RGB", (10, 10)).save(buf, "PNG")
    staff_member.public_photo = SimpleUploadedFile("me.png", buf.getvalue(), content_type="image/png")
    staff_member.save()
    url = f"/api/v1/verify/employees/{staff_member.verification_code}/"
    assert client.get(url).json()["photo_url"] is None  # not approved
    staff_member.photo_approved = True
    staff_member.save()
    assert client.get(url).json()["photo_url"].startswith("http")
    staff_member.status = "former"
    staff_member.save()
    assert client.get(url).json()["photo_url"] is None


@pytest.mark.django_db
def test_regenerating_code_invalidates_old_link(admin_client, client, staff_member):
    old = staff_member.verification_code
    r = admin_client.post(f"/api/v1/admin/staff/{staff_member.pk}/regenerate-code/")
    assert r.status_code == 200 and r.json()["verification_code"] != old
    from rest_framework.test import APIClient

    anon = APIClient()
    assert anon.get(f"/api/v1/verify/employees/{old}/").status_code == 404
    assert anon.get(f"/api/v1/verify/employees/{r.json()['verification_code']}/").status_code == 200
    assert AuditLog.objects.filter(action="staff.code_regenerated").exists()


@pytest.mark.django_db
def test_admin_api_is_restricted_to_admins(client, staff_member, student, instructor, manager, admin_user, make_user):
    for user, expected in ((None, 401), (student, 403), (instructor, 403), (manager, 403)):
        client.force_authenticate(user)
        assert client.get("/api/v1/admin/staff/").status_code == expected
        assert client.post("/api/v1/admin/staff/", {"full_name": "x", "designation": "y"}, format="json").status_code == expected
    client.force_authenticate(admin_user)
    assert client.get("/api/v1/admin/staff/").status_code == 200


@pytest.mark.django_db
def test_admin_crud_audit_and_no_delete(admin_client, staff_member):
    r = admin_client.post("/api/v1/admin/staff/", {"full_name": "New Hire", "designation": "Mentor"}, format="json")
    assert r.status_code == 201 and r.json()["staff_id"].startswith("RK-") and r.json()["verification_url"].endswith(
        "code=" + r.json()["verification_code"])
    sid = r.json()["id"]
    # staff_id / verification_code cannot be set by the client
    r = admin_client.patch(f"/api/v1/admin/staff/{sid}/", {"staff_id": "HACK", "verification_code": "HACK", "status": "former"}, format="json")
    assert r.status_code == 200 and r.json()["staff_id"] != "HACK" and r.json()["verification_code"] != "HACK"
    assert AuditLog.objects.filter(action="staff.status_changed", target_id=sid).exists()
    assert admin_client.delete(f"/api/v1/admin/staff/{sid}/").status_code == 405
    r = admin_client.post(f"/api/v1/admin/staff/{staff_member.pk}/deactivate/")
    assert r.json()["status"] == "inactive"
    r = admin_client.post("/api/v1/admin/staff/", {"full_name": "X", "designation": "Y", "start_date": "2026-05-01", "end_date": "2026-01-01"}, format="json")
    assert r.status_code == 400 and "end_date" in r.json()["errors"]


@pytest.mark.django_db
def test_django_admin_access(client, admin_user, manager):
    client.force_login(admin_user)
    assert client.get("/admin/employees/staffprofile/").status_code == 200
    assert client.get("/admin/employees/staffprofile/1/delete/").status_code in (403, 404)
    client.force_login(manager)
    assert client.get("/admin/employees/staffprofile/").status_code == 403


@pytest.mark.django_db
def test_services_set_status_audited(staff_member, admin_user):
    services.set_status(staff_member, "former", actor=admin_user)
    entry = AuditLog.objects.get(action="staff.status_changed")
    assert entry.changes["to"] == "former" and entry.actor_email == admin_user.email
