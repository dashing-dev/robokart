from django.conf import settings
from rest_framework import serializers

from .models import Category, Product


def stock_status(variant):
    if variant is None or variant.stock_on_hand <= 0:
        return "out_of_stock"
    return "low_stock" if variant.stock_on_hand <= variant.low_stock_threshold else "in_stock"


def public_qty(variant):
    """Never reveal real inventory beyond PUBLIC_STOCK_CAP."""
    return 0 if variant is None else min(variant.stock_on_hand, settings.PUBLIC_STOCK_CAP)


class CategorySerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    children = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "description", "children"]

    def get_children(self, obj) -> list:
        kids = self.context.get("children_by_parent", {}).get(obj.pk, [])
        return CategorySerializer(kids, many=True, context=self.context).data


class VariantSerializer(serializers.Serializer):
    id = serializers.CharField()
    sku = serializers.CharField()
    label = serializers.CharField()
    price = serializers.SerializerMethodField()
    stock_status = serializers.SerializerMethodField()
    available_quantity = serializers.SerializerMethodField()

    def get_price(self, v) -> str:
        return f"{v.price:.2f}"

    def get_stock_status(self, v) -> str:
        return stock_status(v)

    def get_available_quantity(self, v) -> int:
        return public_qty(v)


class ProductSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    sku = serializers.SerializerMethodField()
    price = serializers.SerializerMethodField()
    currency = serializers.SerializerMethodField()
    stock_status = serializers.SerializerMethodField()
    available_quantity = serializers.SerializerMethodField()
    category = serializers.SerializerMethodField()
    images = serializers.SerializerMethodField()
    specifications = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "sku", "short_description", "description", "price", "currency", "stock_status",
                  "available_quantity", "category", "images", "specifications", "variants"]

    def _default(self, obj):
        return obj.default_variant

    def get_sku(self, obj) -> str | None:
        v = self._default(obj)
        return v.sku if v else None

    def get_price(self, obj) -> str | None:
        v = self._default(obj)
        return f"{v.price:.2f}" if v else None

    def get_currency(self, obj) -> str:
        return "NPR"

    def get_stock_status(self, obj) -> str:
        return stock_status(self._default(obj))

    def get_available_quantity(self, obj) -> int:
        return public_qty(self._default(obj))

    def get_category(self, obj) -> dict | None:
        return {"slug": obj.category.slug, "name": obj.category.name} if obj.category_id else None

    def get_images(self, obj) -> list:
        request = self.context.get("request")
        out = []
        for img in obj.images.all():
            url = img.image.url
            out.append({"url": request.build_absolute_uri(url) if request else url, "alt": img.alt})
        return out

    def get_specifications(self, obj) -> list:
        return [{"name": s.name, "value": s.value} for s in obj.specs.all()]

    def get_variants(self, obj) -> list:
        return VariantSerializer([v for v in obj.variants.all() if v.is_active], many=True).data
