import django_filters
from django.db.models import Q

from .models import Category, Order, Product


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(method="filter_category")
    in_stock = django_filters.BooleanFilter(method="filter_in_stock")
    min_price = django_filters.NumberFilter(field_name="min_price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="min_price", lookup_expr="lte")
    ordering = django_filters.OrderingFilter(fields=(("min_price", "price"), ("name", "name"), ("created_at", "created")))

    class Meta:
        model = Product
        fields = []

    def filter_category(self, queryset, name, value):
        cat = Category.objects.filter(slug=value, is_active=True).first()
        return queryset.filter(category_id__in=cat.descendant_ids()) if cat else queryset.none()

    def filter_in_stock(self, queryset, name, value):
        return queryset.filter(total_stock__gt=0) if value else queryset.filter(Q(total_stock__lte=0) | Q(total_stock__isnull=True))


class AdminOrderFilter(django_filters.FilterSet):
    created_after = django_filters.DateFilter(field_name="created_at", lookup_expr="date__gte")
    created_before = django_filters.DateFilter(field_name="created_at", lookup_expr="date__lte")

    class Meta:
        model = Order
        fields = ["status", "payment_status", "payment_method"]
