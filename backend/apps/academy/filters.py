import django_filters

from .models import Program


class ProgramFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(field_name="category__slug")
    audience = django_filters.CharFilter(method="filter_audience")
    delivery_mode = django_filters.CharFilter(method="filter_delivery_mode")
    ordering = django_filters.OrderingFilter(fields=(("title", "title"), ("created_at", "created")))

    class Meta:
        model = Program
        fields = []

    def filter_audience(self, queryset, name, value):
        return queryset.filter(audience__contains=[value])

    def filter_delivery_mode(self, queryset, name, value):
        return queryset.filter(delivery_modes__contains=[value])
