import mimetypes

from django.http import FileResponse
from drf_spectacular.utils import OpenApiTypes, extend_schema
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import filters, generics, mixins, status as http, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response

from apps.accounts.constants import ADMIN, SHOP_MANAGER, SUPER_ADMIN
from apps.accounts.permissions import HasAnyRole
from apps.audit.services import record as audit
from apps.common.exceptions import ApiError
from apps.common.negotiation import IgnoreClientContentNegotiation

from . import inventory, services
from .filters import AdminOrderFilter
from .models import Category, Coupon, Order, Product, ProductVariant, StockMovement
from .serializers_admin import (
    CategoryAdminSerializer, CouponAdminSerializer, OrderAdminSerializer, PaymentSetSerializer, ProductAdminSerializer,
    ShipmentAdminSerializer, ShipmentInSerializer, StockAdjustmentSerializer, StockMovementSerializer,
    TransitionSerializer, VariantAdminSerializer, create_variant,
)

IsShopStaff = HasAnyRole(SUPER_ADMIN, ADMIN, SHOP_MANAGER)


class CategoryViewSet(viewsets.ModelViewSet):
    permission_classes = [IsShopStaff]
    queryset = Category.objects.all()
    serializer_class = CategoryAdminSerializer
    search_fields = ["name"]

    def destroy(self, request, *args, **kwargs):
        cat = self.get_object()
        if cat.children.exists() or cat.products.exists():
            raise ApiError("Move or remove its subcategories and products first.", code="protected")
        return super().destroy(request, *args, **kwargs)


class ProductViewSet(viewsets.ModelViewSet):
    """No hard delete: archive products so order history keeps its meaning."""

    permission_classes = [IsShopStaff]
    serializer_class = ProductAdminSerializer
    queryset = Product.objects.select_related("category").prefetch_related("variants")
    http_method_names = ["get", "post", "patch", "head", "options"]
    search_fields = ["name", "slug", "variants__sku"]
    filterset_fields = ["status", "category", "is_demo"]
    ordering_fields = ["name", "created_at"]

    def perform_create(self, serializer):
        product = serializer.save()
        audit("product.created", actor=self.request.user, target=product)

    def perform_update(self, serializer):
        product = serializer.save()
        audit("product.updated", actor=self.request.user, target=product, changes={"fields": sorted(serializer.validated_data)})

    @extend_schema(request=VariantAdminSerializer, responses=VariantAdminSerializer(many=True))
    @action(detail=True, methods=["get", "post"], pagination_class=None, filter_backends=[])
    def variants(self, request, pk=None):
        product = self.get_object()
        if request.method == "GET":
            return Response(VariantAdminSerializer(product.variants.all(), many=True).data)
        data = VariantAdminSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        variant = create_variant(product, dict(data.validated_data), request.user)
        audit("variant.created", actor=request.user, target=variant, changes={"sku": variant.sku})
        return Response(VariantAdminSerializer(variant).data, status=http.HTTP_201_CREATED)


class VariantViewSet(mixins.RetrieveModelMixin, mixins.UpdateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Stock is read-only here: change it only through stock adjustments (the ledger)."""

    permission_classes = [IsShopStaff]
    serializer_class = VariantAdminSerializer
    queryset = ProductVariant.objects.select_related("product")
    http_method_names = ["get", "patch", "post", "head", "options"]
    search_fields = ["sku", "product__name"]
    filterset_fields = ["product", "is_active"]

    def perform_update(self, serializer):
        old_price = serializer.instance.price
        variant = serializer.save()
        if variant.price != old_price:
            audit("variant.price_changed", actor=self.request.user, target=variant,
                  changes={"sku": variant.sku, "from": str(old_price), "to": str(variant.price)})
        if serializer.validated_data.get("is_default"):
            variant.product.variants.exclude(pk=variant.pk).update(is_default=False)

    @extend_schema(request=StockAdjustmentSerializer, responses=StockMovementSerializer)
    @action(detail=True, methods=["post"], url_path="stock-adjustments", pagination_class=None, filter_backends=[])
    def stock_adjustments(self, request, pk=None):
        variant = self.get_object()
        data = StockAdjustmentSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        movement = inventory.apply_movement(variant.pk, data.validated_data["delta"], StockMovement.Kind.ADJUSTMENT,
                                            reason=data.validated_data["reason"], actor=request.user)
        audit("stock.adjusted", actor=request.user, target=variant,
              changes={"sku": variant.sku, "delta": movement.delta, "reason": movement.reason})
        return Response(StockMovementSerializer(movement).data, status=http.HTTP_201_CREATED)


class StockMovementList(generics.ListAPIView):
    permission_classes = [IsShopStaff]
    serializer_class = StockMovementSerializer
    filter_backends = [filters.SearchFilter, DjangoFilterBackend]
    search_fields = ["variant__sku", "reason"]
    filterset_fields = ["variant", "kind"]

    def get_queryset(self):
        return StockMovement.objects.select_related("variant", "created_by", "order_item__order")


class CouponViewSet(viewsets.ModelViewSet):
    permission_classes = [IsShopStaff]
    queryset = Coupon.objects.all()
    serializer_class = CouponAdminSerializer
    http_method_names = ["get", "post", "patch", "head", "options"]  # deactivate instead of deleting
    search_fields = ["code"]


class OrderViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    permission_classes = [IsShopStaff]
    serializer_class = OrderAdminSerializer
    filterset_class = AdminOrderFilter
    search_fields = ["order_number", "customer_name", "customer_email", "customer_phone"]
    ordering_fields = ["created_at", "grand_total"]

    def get_queryset(self):
        return (Order.objects.select_related("payment", "shipment", "user", "coupon", "payment__verified_by")
                .prefetch_related("items"))

    def _fresh(self, pk):
        return OrderAdminSerializer(self.get_queryset().get(pk=pk)).data

    @extend_schema(request=TransitionSerializer, responses=OrderAdminSerializer)
    @action(detail=True, methods=["post"], pagination_class=None, filter_backends=[])
    def transition(self, request, pk=None):
        order = self.get_object()
        data = TransitionSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        services.transition_order(order, data.validated_data["status"], actor=request.user, note=data.validated_data["note"])
        return Response(self._fresh(order.pk))

    @extend_schema(request=PaymentSetSerializer, responses=OrderAdminSerializer)
    @action(detail=True, methods=["post"], pagination_class=None, filter_backends=[])
    def payment(self, request, pk=None):
        order = self.get_object()
        data = PaymentSetSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        v = data.validated_data
        services.set_payment_status(order, v["status"], actor=request.user, reference=v["reference"], note=v["note"])
        return Response(self._fresh(order.pk))

    @extend_schema(request=ShipmentInSerializer, responses=ShipmentAdminSerializer)
    @action(detail=True, methods=["put", "patch"], pagination_class=None, filter_backends=[])
    def shipment(self, request, pk=None):
        order = self.get_object()
        data = ShipmentInSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        shipment = services.update_shipment(order, actor=request.user, **data.validated_data)
        return Response(ShipmentAdminSerializer(shipment).data)

    @extend_schema(responses={200: OpenApiTypes.BINARY})
    @action(detail=True, methods=["get"], url_path="payment-proof", pagination_class=None, filter_backends=[],
            content_negotiation_class=IgnoreClientContentNegotiation)
    def payment_proof(self, request, pk=None):
        """Private payment screenshot, streamed only to shop staff (never a public URL)."""
        order = self.get_object()
        proof = order.payment.proof_image
        if not proof:
            raise ApiError("No payment screenshot has been uploaded.", code="not_found", status_code=404)
        audit("payment.proof_viewed", actor=request.user, target=order)
        content_type = mimetypes.guess_type(proof.name)[0] or "application/octet-stream"
        response = FileResponse(proof.open("rb"), content_type=content_type)
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        return response
