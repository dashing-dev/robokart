from django.http import JsonResponse
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView


def csrf_failure(request, reason=""):
    """JSON body for Django-level CSRF failures (e.g. on the login view)."""
    return JsonResponse(
        {"detail": "CSRF verification failed.", "code": "csrf_failed"}, status=403
    )


class HealthView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    throttle_classes = []

    @extend_schema(responses={200: {"type": "object", "properties": {"status": {"type": "string"}}}})
    def get(self, request):
        return Response({"status": "ok"})
