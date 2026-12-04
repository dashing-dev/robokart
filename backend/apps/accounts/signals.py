from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from apps.audit.services import record

from .models import UserRole
from .services import sync_user_access


@receiver(post_save, sender=UserRole)
def role_granted(sender, instance, created, **kwargs):
    sync_user_access(instance.user)
    if created:
        record(
            "role.granted",
            actor=instance.granted_by,
            target=instance.user,
            changes={"role": instance.role.code},
        )


@receiver(post_delete, sender=UserRole)
def role_revoked(sender, instance, **kwargs):
    # The user may be mid-deletion; only sync if they still exist.
    from .models import User

    user = User.objects.filter(pk=instance.user_id).first()
    if user is None:
        return
    sync_user_access(user)
    record("role.revoked", target=user, changes={"role": instance.role.code})
