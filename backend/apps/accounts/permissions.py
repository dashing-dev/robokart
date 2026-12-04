from rest_framework.permissions import BasePermission


def HasAnyRole(*codes):
    """Permission class factory: user must hold at least one of the given roles."""

    class _HasAnyRole(BasePermission):
        message = "You do not have permission to perform this action."

        def has_permission(self, request, view):
            user = request.user
            return bool(user and user.is_authenticated and user.is_active and user.has_role(*codes))

    _HasAnyRole.__name__ = "HasAnyRole_" + "_".join(codes)
    return _HasAnyRole


class IsOwner(BasePermission):
    """Object-level: obj.user == request.user (override owner_field on the view)."""

    def has_object_permission(self, request, view, obj):
        field = getattr(view, "owner_field", "user")
        return getattr(obj, field) == request.user
