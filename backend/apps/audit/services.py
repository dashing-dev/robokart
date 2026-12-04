from .models import AuditLog


def _client_ip(request):
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    # Only trust forwarded header when deployed behind a proxy (NUM_PROXIES > 0 is the signal).
    from django.conf import settings

    if forwarded and settings.REST_FRAMEWORK.get("NUM_PROXIES", 0):
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def record(action, *, actor=None, target=None, target_type="", target_id="", changes=None, request=None):
    """Write an audit entry. `target` may be any model instance."""
    if target is not None:
        target_type = target_type or target._meta.label_lower
        target_id = target_id or str(target.pk)
    if actor is None and request is not None and getattr(request, "user", None) is not None:
        if request.user.is_authenticated:
            actor = request.user
    return AuditLog.objects.create(
        actor=actor,
        actor_email=getattr(actor, "email", "") or "",
        action=action,
        target_type=target_type,
        target_id=target_id,
        changes=changes or {},
        ip_address=_client_ip(request),
    )
