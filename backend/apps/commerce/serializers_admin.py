from rest_framework import serializers

from apps.common.exceptions import ApiError
from apps.common.fields import StringPKRelatedField

from . import inventory
from .models import Category, Coupon, Order, OrderItem, Product, ProductVariant, Shipment, StockMovement


class CategoryAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    parent_id = StringPKRelatedField(source="parent", queryset=Category.objects.all(), allow_null=True, required=False)

    class Meta:
        model = Category
        fields = ["id", "name", "slug", "parent_id", "description", "is_active", "display_order"]

    def validate(self, attrs):
        parent = attrs.get("parent")
        if parent is not None and self.instance is not None:
            if parent.pk in self.instance.descendant_ids():
                raise serializers.ValidationError({"parent_id": ["A category cannot be moved under itself."]})
        return attrs


class VariantAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    product_id = serializers.CharField(read_only=True)
    stock_on_hand = serializers.IntegerField(read_only=True)
    initial_stock = serializers.IntegerField(write_only=True, required=False, min_value=0, default=0)

    class Meta:
        model = ProductVariant
        fields = ["id", "product_id", "sku", "label", "price", "stock_on_hand", "initial_stock", "low_stock_threshold",
                  "is_default", "is_active"]

    def validate_price(self, value):
        if value < 0:
            raise serializers.ValidationError("Price cannot be negative.")
        return value


def create_variant(product, data, actor):
    """Create a variant; the first one is the default; initial stock is recorded as a receipt movement."""
    initial = data.pop("initial_stock", 0)
    make_default = data.pop("is_default", False) or not product.variants.exists()
    if make_default:
        product.variants.filter(is_default=True).update(is_default=False)
    variant = ProductVariant.objects.create(product=product, is_default=make_default, **data)
    if initial:
        inventory.apply_movement(variant.pk, initial, StockMovement.Kind.RECEIPT, reason="Initial stock", actor=actor)
        variant.refresh_from_db()
    return variant


class ProductAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    category_id = StringPKRelatedField(source="category", queryset=Category.objects.all(), allow_null=True, required=False)
    variants = VariantAdminSerializer(many=True, required=False)

    class Meta:
        model = Product
        fields = ["id", "name", "slug", "category_id", "short_description", "description", "status", "is_demo",
                  "variants", "created_at", "updated_at"]
        read_only_fields = ["created_at", "updated_at"]

    def validate(self, attrs):
        if self.instance is None and not attrs.get("variants"):
            raise serializers.ValidationError({"variants": ["A product needs at least one variant (price, SKU, stock)."]})
        if self.instance is not None and "variants" in attrs:
            raise serializers.ValidationError({"variants": ["Manage variants through /admin/products/{id}/variants/."]})
        skus = [v["sku"] for v in attrs.get("variants", [])]
        if len(skus) != len(set(skus)):
            raise serializers.ValidationError({"variants": ["SKUs must be unique."]})
        return attrs

    def create(self, validated):
        variants = validated.pop("variants")
        product = Product.objects.create(**validated)
        actor = self.context["request"].user
        for data in variants:
            create_variant(product, dict(data), actor)
        return product


class StockAdjustmentSerializer(serializers.Serializer):
    delta = serializers.IntegerField()
    reason = serializers.CharField(max_length=250, allow_blank=False, trim_whitespace=True)

    def validate_delta(self, value):
        if value == 0:
            raise serializers.ValidationError("Must not be zero.")
        return value


class StockMovementSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    variant_id = serializers.CharField(read_only=True)
    sku = serializers.CharField(source="variant.sku", read_only=True)
    order_number = serializers.SerializerMethodField()
    created_by_name = serializers.SerializerMethodField()

    class Meta:
        model = StockMovement
        fields = ["id", "variant_id", "sku", "kind", "delta", "balance_after", "reason", "order_number",
                  "created_by_name", "created_at"]

    def get_order_number(self, obj) -> str | None:
        return obj.order_item.order.order_number if obj.order_item_id else None

    def get_created_by_name(self, obj) -> str | None:
        return (obj.created_by.name or obj.created_by.email) if obj.created_by_id else None


class CouponAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)

    class Meta:
        model = Coupon
        fields = ["id", "code", "kind", "value", "min_subtotal", "valid_from", "valid_until", "max_uses", "used_count",
                  "is_active"]
        read_only_fields = ["used_count"]

    def validate_code(self, value):
        value = value.strip().upper()
        qs = Coupon.objects.filter(code=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A coupon with this code already exists.")
        return value

    def validate(self, attrs):
        kind = attrs.get("kind", getattr(self.instance, "kind", None))
        value = attrs.get("value", getattr(self.instance, "value", None))
        if kind == Coupon.Kind.PERCENT and value is not None and value > 100:
            raise serializers.ValidationError({"value": ["A percentage cannot exceed 100."]})
        return attrs


class OrderItemAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    variant_id = serializers.CharField(read_only=True)

    class Meta:
        model = OrderItem
        fields = ["id", "variant_id", "product_name", "sku", "variant_label", "unit_price", "quantity", "line_total"]


class PaymentAdminSerializer(serializers.Serializer):
    status = serializers.CharField()
    method = serializers.CharField()
    amount = serializers.DecimalField(max_digits=12, decimal_places=2)
    reference = serializers.CharField()
    note = serializers.CharField()
    has_proof = serializers.SerializerMethodField()
    proof_uploaded_at = serializers.DateTimeField()
    verified_by_name = serializers.SerializerMethodField()
    verified_at = serializers.DateTimeField()

    def get_has_proof(self, p) -> bool:
        return bool(p.proof_image)

    def get_verified_by_name(self, p) -> str | None:
        return (p.verified_by.name or p.verified_by.email) if p.verified_by_id else None


class ShipmentAdminSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = ["status", "carrier", "tracking_note", "shipped_at", "delivered_at"]
        read_only_fields = ["status", "shipped_at", "delivered_at"]


class OrderAdminSerializer(serializers.ModelSerializer):
    id = serializers.CharField(read_only=True)
    user_id = serializers.CharField(read_only=True)
    items = OrderItemAdminSerializer(many=True, read_only=True)
    payment = PaymentAdminSerializer(read_only=True)
    shipment = ShipmentAdminSerializer(read_only=True)
    customer = serializers.SerializerMethodField()
    delivery_address = serializers.SerializerMethodField()
    coupon_code = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "order_number", "user_id", "status", "payment_status", "payment_method", "customer",
                  "delivery_address", "items", "subtotal", "discount_total", "shipping_total", "grand_total", "currency",
                  "coupon_code", "payment", "shipment", "admin_notes", "created_at", "updated_at"]
        read_only_fields = [f for f in fields if f != "admin_notes"]

    def get_customer(self, o) -> dict:
        return {"name": o.customer_name, "email": o.customer_email, "phone": o.customer_phone}

    def get_delivery_address(self, o) -> dict:
        return {"address_line": o.address_line, "city": o.city, "district": o.district, "province": o.province,
                "notes": o.delivery_notes}

    def get_coupon_code(self, o) -> str | None:
        return o.coupon.code if o.coupon_id else None


class TransitionSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")


class PaymentSetSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=[Order.PaymentStatus.PAID, Order.PaymentStatus.FAILED, Order.PaymentStatus.REFUNDED])
    reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    note = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")


class ShipmentInSerializer(serializers.Serializer):
    carrier = serializers.CharField(max_length=100, required=False, allow_blank=True)
    tracking_note = serializers.CharField(max_length=250, required=False, allow_blank=True)
