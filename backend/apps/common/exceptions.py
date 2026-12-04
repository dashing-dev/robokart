"""One error shape for the whole API: {"detail", "code", "errors"?}."""
import logging

from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.http import Http404
from rest_framework import exceptions, status
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler
from rest_framework.views import set_rollback

logger = logging.getLogger(__name__)

VALIDATION_DETAIL = "Please correct the highlighted fields."


def _normalize_errors(detail):
    if isinstance(detail, dict):
        return detail
    if isinstance(detail, (list, tuple)):
        return {"non_field_errors": list(detail)}
    return {"non_field_errors": [detail]}


def api_exception_handler(exc, context):
    response = drf_exception_handler(exc, context)

    if response is None:
        logger.exception("Unhandled API exception", exc_info=exc)
        set_rollback()
        return Response(
            {"detail": "A server error occurred.", "code": "server_error"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    if isinstance(exc, ApiError):
        body = {"detail": str(exc.detail), "code": exc.api_code}
        if exc.api_errors is not None:
            body["errors"] = exc.api_errors
        response.data = body
        return response

    if isinstance(exc, exceptions.ValidationError):
        code = "validation_error"
        extra = getattr(exc, "api_code", None)
        if extra:
            code = extra
        errors = _normalize_errors(exc.detail)
        detail = VALIDATION_DETAIL
        if code != "validation_error":
            # Domain-specific codes (invalid_credentials, insufficient_stock...) carry their own message.
            first = next(iter(errors.values()), [""])
            first = first[0] if isinstance(first, (list, tuple)) and first else first
            detail = str(first) if isinstance(first, (str,)) or hasattr(first, "code") else VALIDATION_DETAIL
        body = {"detail": detail, "code": code, "errors": errors}
        response.data = body
        return response

    if isinstance(exc, (exceptions.NotAuthenticated, exceptions.AuthenticationFailed)):
        response.status_code = status.HTTP_401_UNAUTHORIZED
        code = "not_authenticated"
    elif isinstance(exc, (exceptions.PermissionDenied, DjangoPermissionDenied)):
        code = "csrf_failed" if "CSRF" in str(exc.detail) else "permission_denied"
    elif isinstance(exc, (exceptions.NotFound, Http404)):
        code = "not_found"
    elif isinstance(exc, exceptions.Throttled):
        code = "throttled"
    elif isinstance(exc, exceptions.APIException):
        code = exc.default_code
    else:
        code = "error"

    response.data = {"detail": str(getattr(exc, "detail", exc)), "code": code}
    return response


class ApiError(exceptions.APIException):
    """Domain error with a stable code, HTTP status and optional structured `errors` payload."""

    def __init__(self, detail, *, code, status_code=400, errors=None):
        super().__init__(detail, code)
        self.status_code = status_code
        self.api_code = code
        self.api_errors = errors


class ApiValidationError(exceptions.ValidationError):
    """ValidationError carrying a stable machine-readable code (e.g. insufficient_stock)."""

    def __init__(self, detail=None, api_code="validation_error"):
        super().__init__(detail)
        self.api_code = api_code
