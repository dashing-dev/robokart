from drf_spectacular.utils import OpenApiTypes, extend_schema
from rest_framework import mixins, status as http, viewsets
from rest_framework.decorators import action
from rest_framework.parsers import MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import ApiError

from . import services
from .models import CommerceSettings, Order
from .serializers_orders import OrderCreateSerializer, OrderSerializer, PaymentProofSerializer

PS = Order.PaymentStatus


def _order_qs(user):
    return Order.objects.filter(user=user).select_related("shipment", "payment").prefetch_related("items")


class OrderCreateView(APIView):
    """POST /orders/ - registered users only. Prices, totals and stock are decided by the server."""

    permission_classes = [IsAuthenticated]
    throttle_scope = "order_create"

    @extend_schema(request=OrderCreateSerializer, responses={201: OrderSerializer, 200: OrderSerializer})
    def post(self, request):
        key = (request.headers.get("Idempotency-Key") or "").strip()
        if not key or len(key) > 64:
            raise ApiError("Please correct the highlighted fields.", code="validation_error",
                           errors={"Idempotency-Key": ["Send a unique Idempotency-Key header (max 64 characters)."]})
        data = OrderCreateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        items = [{"product_id": i["product_id"], "variant_id": i.get("variant_id"), "quantity": i["quantity"]} for i in v["items"]]
        order, replayed = services.create_order(
            request.user, items=items, customer=dict(v["customer"]), address=dict(v["delivery_address"]),
            payment_method=v["payment_method"], coupon_code=v.get("coupon_code", ""), idempotency_key=key,
        )
        order = _order_qs(request.user).get(pk=order.pk)
        # Payment instructions / QR are only released by the Pay-now endpoint, never in this response.
        return Response(OrderSerializer(order).data, status=http.HTTP_200_OK if replayed else http.HTTP_201_CREATED)


class MeOrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer
    filter_backends = []

    def get_throttles(self):
        # DRF router @action kwargs are passed to as_view() and must be
        # valid view constructor attributes. Select the throttle scope here
        # instead of passing throttle_scope through the @action decorator.
        self.throttle_scope = "payment_proof" if getattr(self, "action", None) == "payment_proof" else None
        return super().get_throttles()

    def get_queryset(self):
        return _order_qs(self.request.user)

    @extend_schema(responses=OpenApiTypes.OBJECT)
    @action(detail=True, methods=["get"], url_path="payment-instructions", pagination_class=None)
    def payment_instructions(self, request, pk=None):
        """Called when the customer clicks 'Pay now'. The QR placeholder is only revealed here."""
        order = self.get_object()
        if order.status != Order.Status.PENDING or order.payment_status not in (PS.UNPAID, PS.FAILED):
            raise ApiError("No payment is needed for this order right now.", code="payment_not_required")
        cfg = CommerceSettings.load()
        qr_url = None
        if order.payment_method == Order.Method.QR_PAYMENT and cfg.payment_qr_image:
            qr_url = request.build_absolute_uri(cfg.payment_qr_image.url)
        return Response({
            "order_number": order.order_number,
            "method": order.payment_method,
            "amount": f"{order.grand_total:.2f}",
            "currency": order.currency,
            "reference": order.order_number,  # customer should quote this in the payment remark
            "qr_image_url": qr_url,
            "is_placeholder": order.payment_method == Order.Method.QR_PAYMENT and qr_url is None,
            "instructions": cfg.qr_payment_instructions if order.payment_method == Order.Method.QR_PAYMENT else "",
            "bank_details": cfg.bank_transfer_details if order.payment_method == Order.Method.BANK_TRANSFER else "",
        })

    @extend_schema(request={"multipart/form-data": PaymentProofSerializer}, responses=OrderSerializer)
    @action(detail=True, methods=["post"], url_path="payment-proof", parser_classes=[MultiPartParser],
            pagination_class=None)
    def payment_proof(self, request, pk=None):
        order = self.get_object()
        data = PaymentProofSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.submit_payment_proof(order, request.user, data.validated_data["image"])
        return Response(OrderSerializer(_order_qs(request.user).get(pk=order.pk)).data)

    @extend_schema(request=None, responses=OrderSerializer)
    @action(detail=True, methods=["post"], pagination_class=None)
    def cancel(self, request, pk=None):
        order = self.get_object()
        if order.payment_status == PS.PAID:
            raise ApiError("This order is already paid. Please contact us to cancel it.", code="cancel_not_allowed")
        services.cancel_order(order, actor=request.user, reason="Cancelled by customer")
        return Response(OrderSerializer(_order_qs(request.user).get(pk=order.pk)).data)
