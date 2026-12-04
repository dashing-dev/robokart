"""Order input/output. Input has NO money fields: any price/total sent by a client is rejected."""
from rest_framework import serializers

from .models import Order, OrderItem, Shipment


class OrderLineInSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    variant_id = serializers.IntegerField(min_value=1, required=False)
    quantity = serializers.IntegerField(min_value=1, max_value=1000)


class CustomerInSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    phone = serializers.RegexField(r"^\+?[0-9 \-]{7,20}$", error_messages={"invalid": "Enter a valid phone number."})


class AddressInSerializer(serializers.Serializer):
    address_line = serializers.CharField(max_length=250)
    city = serializers.CharField(max_length=100)
    district = serializers.CharField(max_length=100)
    province = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    notes = serializers.CharField(max_length=300, required=False, allow_blank=True, default="")


class OrderCreateSerializer(serializers.Serializer):
    items = OrderLineInSerializer(many=True, allow_empty=False)
    customer = CustomerInSerializer()
    delivery_address = AddressInSerializer()
    payment_method = serializers.ChoiceField(choices=Order.Method.choices)
    coupon_code = serializers.CharField(max_length=40, required=False, allow_blank=True, default="")

    FORBIDDEN = {"price", "unit_price", "total", "subtotal", "grand_total", "discount", "discount_total",
                 "shipping_total", "line_total", "status", "payment_status", "currency"}

    def to_internal_value(self, data):
        sent = set(data.keys()) if hasattr(data, "keys") else set()
        for line in (data.get("items") or []) if hasattr(data, "get") and isinstance(data.get("items"), list) else []:
            if isinstance(line, dict):
                sent |= {f"items.{k}" for k in line.keys()}
        bad = sorted(k for k in sent if k.split(".")[-1] in self.FORBIDDEN)
        if bad:
            raise serializers.ValidationError({k: ["The server calculates this value; do not send it."] for k in bad})
        return super().to_internal_value(data)


class OrderItemOutSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ["product_name", "sku", "variant_label", "unit_price", "quantity", "line_total"]


class ShipmentOutSerializer(serializers.ModelSerializer):
    class Meta:
        model = Shipment
        fields = ["status", "carrier", "tracking_note", "shipped_at", "delivered_at"]


class OrderSerializer(serializers.ModelSerializer):
    """Customer view of their own order."""

    id = serializers.CharField(read_only=True)
    items = OrderItemOutSerializer(many=True, read_only=True)
    customer = serializers.SerializerMethodField()
    delivery_address = serializers.SerializerMethodField()
    shipment = ShipmentOutSerializer(read_only=True)
    shipping_note = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ["id", "order_number", "status", "payment_status", "payment_method", "items", "subtotal",
                  "discount_total", "shipping_total", "grand_total", "currency", "customer", "delivery_address",
                  "shipment", "shipping_note", "created_at"]

    def get_customer(self, o) -> dict:
        return {"name": o.customer_name, "email": o.customer_email, "phone": o.customer_phone}

    def get_delivery_address(self, o) -> dict:
        return {"address_line": o.address_line, "city": o.city, "district": o.district, "province": o.province,
                "notes": o.delivery_notes}

    def get_shipping_note(self, o) -> str:
        from .models import CommerceSettings

        return CommerceSettings.load().shipping_note if o.shipping_total == 0 else ""


class PaymentProofSerializer(serializers.Serializer):
    image = serializers.ImageField()

    def validate_image(self, f):
        from apps.common.validators import validate_image_upload
        from django.core.exceptions import ValidationError as DjangoValidationError

        try:
            validate_image_upload(f)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(exc.messages)
        return f
