from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny

from .filters import ProgramFilter
from .models import Program
from .serializers import ProgramSerializer


class ProgramViewSet(viewsets.ReadOnlyModelViewSet):
    """Public, published programs only."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = ProgramSerializer
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = ProgramFilter
    search_fields = ["title", "summary", "description"]

    def get_queryset(self):
        return Program.objects.filter(status=Program.Status.PUBLISHED).select_related("category")
