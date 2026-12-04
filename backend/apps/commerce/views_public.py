from django.db.models import Min, Q, Sum
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import filters, viewsets
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .filters import ProductFilter
from .models import Category, Order, Product
from .serializers_public import CategorySerializer, ProductSerializer


class CategoryListView(APIView):
    """Whole active category tree (small); not paginated."""

    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses=CategorySerializer(many=True))
    def get(self, request):
        cats = list(Category.objects.filter(is_active=True))
        by_parent = {}
        for c in cats:
            by_parent.setdefault(c.parent_id, []).append(c)
        ctx = {"children_by_parent": by_parent, "request": request}
        return Response(CategorySerializer(by_parent.get(None, []), many=True, context=ctx).data)


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    """Public catalogue: published products with at least one active variant."""

    permission_classes = [AllowAny]
    authentication_classes = []
    serializer_class = ProductSerializer
    lookup_field = "slug"
    filter_backends = [DjangoFilterBackend, filters.SearchFilter]
    filterset_class = ProductFilter
    search_fields = ["name", "short_description", "description"]

    def get_queryset(self):
        return (
            Product.objects.filter(status=Product.Status.PUBLISHED)
            .filter(Q(category__isnull=True) | Q(category__is_active=True))
            .annotate(
                min_price=Min("variants__price", filter=Q(variants__is_active=True)),
                total_stock=Sum("variants__stock_on_hand", filter=Q(variants__is_active=True)),
            )
            .filter(min_price__isnull=False)
            .select_related("category")
            .prefetch_related("variants", "images", "specs")
        )


class PaymentMethodsView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    @extend_schema(responses=OpenApiTypes.OBJECT)
    def get(self, request):
        return Response([{"code": code, "label": label} for code, label in Order.Method.choices])
