from django.db import transaction

from apps.audit.services import record as audit

from .models import StaffProfile, new_verification_code


@transaction.atomic
def regenerate_code(staff, *, actor=None):
    """Invalidate the old verification link/QR (e.g. after an ID card is lost)."""
    staff = StaffProfile.objects.select_for_update().get(pk=staff.pk)
    while True:
        code = new_verification_code()
        if not StaffProfile.objects.filter(verification_code=code).exists():
            break
    staff.verification_code = code
    staff.save(update_fields=["verification_code", "updated_at"])
    audit("staff.code_regenerated", actor=actor, target=staff, changes={"staff_id": staff.staff_id})
    return staff


@transaction.atomic
def set_status(staff, status, *, actor=None):
    staff = StaffProfile.objects.select_for_update().get(pk=staff.pk)
    old = staff.status
    if old == status:
        return staff
    staff.status = status
    staff.save(update_fields=["status", "updated_at"])
    audit("staff.status_changed", actor=actor, target=staff, changes={"staff_id": staff.staff_id, "from": old, "to": status})
    return staff


def public_payload(staff, request=None):
    """The ONLY employee fields ever shown publicly. Tests pin this key set."""
    from django.utils import timezone

    active = staff.status == StaffProfile.Status.ACTIVE
    photo_url = None
    if active and staff.photo_approved and staff.public_photo:
        photo_url = staff.public_photo.url
        if request is not None:
            photo_url = request.build_absolute_uri(photo_url)
    return {
        "valid": active,
        "verified": active,
        "name": staff.full_name,
        "designation": staff.designation,
        "organization": staff.organization,
        "status": staff.status,
        "photo_url": photo_url,
        "checked_at": timezone.now().isoformat(),
    }
