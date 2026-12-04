from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Page, SiteSettings
from .serializers import PageSerializer, SiteSettingsSerializer


class SiteSettingsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses=SiteSettingsSerializer)
    def get(self, request):
        return Response(SiteSettingsSerializer(SiteSettings.load()).data)


class PageViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = PageSerializer
    lookup_field = "slug"
    search_fields = ["title", "body"]
    ordering_fields = ["title", "updated_at"]

    def get_queryset(self):
        return Page.objects.filter(status=Page.Status.PUBLISHED)
