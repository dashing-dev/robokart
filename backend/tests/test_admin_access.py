import pytest

from apps.accounts.constants import ACADEMY_MANAGER, STUDENT


@pytest.mark.django_db
def test_student_cannot_open_admin(client, make_user):
    u = make_user("stu@example.test", roles=[STUDENT])
    client.force_login(u)
    r = client.get("/admin/")
    assert r.status_code == 302  # redirected to admin login


@pytest.mark.django_db
def test_academy_manager_sees_programs_but_not_audit_or_users(client, make_user):
    u = make_user("am@example.test", roles=[ACADEMY_MANAGER])
    client.force_login(u)
    assert client.get("/admin/academy/program/").status_code == 200
    assert client.get("/admin/audit/auditlog/").status_code == 403
    assert client.get("/admin/accounts/user/").status_code == 403
    assert client.get("/admin/content/page/").status_code == 403
