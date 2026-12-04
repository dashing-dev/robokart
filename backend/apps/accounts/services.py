from django.contrib.auth.models import Group
from django.db import transaction

from .constants import ADMIN_SITE_ROLES, ROLE_CHOICES, SUPER_ADMIN
from .models import Role, UserRole


def sync_user_access(user):
    """Derive is_staff / is_superuser / Django groups from the user's roles (single source of truth)."""
    codes = set(UserRole.objects.filter(user=user).values_list("role__code", flat=True))
    user.is_superuser = SUPER_ADMIN in codes
    user.is_staff = user.is_superuser or bool(codes & ADMIN_SITE_ROLES)
    user.save(update_fields=["is_superuser", "is_staff"])
    user.groups.set(Group.objects.filter(name__in=codes))
    user.clear_role_cache()


@transaction.atomic
def assign_role(user, role_code, *, granted_by=None):
    role, _ = Role.objects.get_or_create(code=role_code, defaults={"name": dict(ROLE_CHOICES)[role_code]})
    obj, created = UserRole.objects.get_or_create(user=user, role=role, defaults={"granted_by": granted_by})
    return obj


@transaction.atomic
def revoke_role(user, role_code, *, revoked_by=None):
    UserRole.objects.filter(user=user, role__code=role_code).delete()
