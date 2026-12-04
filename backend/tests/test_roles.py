import pytest

from apps.accounts.constants import ACADEMY_MANAGER, ADMIN, CUSTOMER, STUDENT, SUPER_ADMIN
from apps.accounts.permissions import HasAnyRole
from apps.accounts.services import assign_role, revoke_role
from apps.audit.models import AuditLog


@pytest.mark.django_db
def test_student_and_customer_are_never_admin_site_staff(make_user):
    u = make_user("a@example.test", roles=[STUDENT, CUSTOMER])
    assert not u.is_staff and not u.is_superuser
    assert u.has_role(STUDENT) and u.has_role(CUSTOMER)


@pytest.mark.django_db
def test_operational_role_grants_admin_access_and_group(make_user):
    u = make_user("m@example.test", roles=[ACADEMY_MANAGER])
    assert u.is_staff and not u.is_superuser
    assert u.groups.filter(name=ACADEMY_MANAGER).exists()
    assert u.has_perm("academy.change_program")
    assert not u.has_perm("content.change_page")


@pytest.mark.django_db
def test_multiple_roles_and_revocation(make_user):
    u = make_user("x@example.test", roles=[ACADEMY_MANAGER, STUDENT])
    assert u.role_codes == {ACADEMY_MANAGER, STUDENT}
    revoke_role(u, ACADEMY_MANAGER)
    u.refresh_from_db()
    u.clear_role_cache()
    assert not u.is_staff
    assert not u.has_perm("academy.change_program")


@pytest.mark.django_db
def test_super_admin_flag_follows_role(make_user):
    u = make_user("s@example.test", roles=[SUPER_ADMIN])
    assert u.is_superuser and u.is_staff


@pytest.mark.django_db
def test_createsuperuser_gets_role(db):
    from apps.accounts.models import User

    u = User.objects.create_superuser("root@example.test", "S3cure-pass-phrase")
    assert u.has_role(SUPER_ADMIN)


@pytest.mark.django_db
def test_role_changes_are_audited(make_user, admin_user):
    u = make_user("t@example.test")
    assign_role(u, STUDENT, granted_by=admin_user)
    entry = AuditLog.objects.filter(action="role.granted", target_id=str(u.pk)).first()
    assert entry and entry.changes == {"role": "student"} and entry.actor_email == admin_user.email


@pytest.mark.django_db
def test_has_any_role_permission(make_user, rf):
    perm = HasAnyRole(ADMIN)()
    req = rf.get("/")
    req.user = make_user("p@example.test", roles=[STUDENT])
    assert perm.has_permission(req, None) is False
    req.user = make_user("q@example.test", roles=[ADMIN])
    assert perm.has_permission(req, None) is True


@pytest.mark.django_db
def test_email_is_case_insensitively_unique(make_user):
    from django.db import IntegrityError, transaction

    make_user("Dup@Example.test")
    with pytest.raises(IntegrityError), transaction.atomic():
        make_user("dup@example.test")


@pytest.mark.django_db
def test_audit_log_is_immutable(make_user):
    entry = AuditLog.objects.create(action="x")
    entry.action = "y"
    with pytest.raises(PermissionError):
        entry.save()
    with pytest.raises(PermissionError):
        entry.delete()
