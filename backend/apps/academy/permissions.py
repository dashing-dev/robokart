from apps.accounts.constants import ACADEMY_MANAGER, ADMIN, INSTRUCTOR, STUDENT, SUPER_ADMIN
from apps.accounts.permissions import HasAnyRole

MANAGE_ROLES = (SUPER_ADMIN, ADMIN, ACADEMY_MANAGER)

IsAcademyManager = HasAnyRole(*MANAGE_ROLES)
IsAcademyStaff = HasAnyRole(*MANAGE_ROLES, INSTRUCTOR)  # managers + instructors
IsStudent = HasAnyRole(STUDENT)


def is_manager(user):
    return user.is_authenticated and user.has_role(*MANAGE_ROLES)
