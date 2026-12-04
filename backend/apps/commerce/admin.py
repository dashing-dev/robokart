from django.contrib import admin, messages
from django.db.models import Sum
from django.http import FileResponse, Http404
from django.urls import path, reverse
from django.utils.html import format_html

from apps.common.exceptions import ApiError

from . import services
from .models import (
    Category, CommerceSettings, Coupon, Order, OrderItem, PaymentRecord, Product, ProductImage, ProductSpec,
    ProductVariant, Shipment, StockMovement,
)


@admin.register(CommerceSettings)
class CommerceSettingsAdmin(admin.ModelAdmin):
    fieldsets = (
        ("Payment - QR", {"fields": ("payment_qr_image", "qr_payment_instructions"),
                          "description": "The QR is shown to customers only after they click 'Pay now'."}),
        ("Payment - bank transfer", {"fields": ("bank_transfer_details",)}),
        ("Delivery", {"fields": ("shipping_flat_fee", "shipping_note")}),
    )

    def has_add_permission(self, request):
        return not CommerceSettings.objects.exists()

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "parent", "is_active", "display_order")
    list_filter = ("is_active",)
    search_fields = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}


class VariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 0
    fields = ("sku", "label", "price", "stock_on_hand", "low_stock_threshold", "is_default", "is_active")
    readonly_fields = ("stock_on_hand",)  # stock changes via 'Adjust stock' / orders only
    can_delete = False


class ImageInline(admin.TabularInline):
    model = ProductImage
    extra = 0


class SpecInline(admin.TabularInline):
    model = ProductSpec
    extra = 0


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "category", "status", "price_range", "stock_total", "is_demo")
    list_filter = ("status", "category", "is_demo")
    search_fields = ("name", "slug", "variants__sku")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [VariantInline, ImageInline, SpecInline]
    actions = ["publish", "unpublish", "archive"]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("variants")

    @admin.display(description="Price")
    def price_range(self, obj):
        prices = [v.price for v in obj.variants.all() if v.is_active]
        if not prices:
            return "-"
        lo, hi = min(prices), max(prices)
        return f"NPR {lo:.2f}" if lo == hi else f"NPR {lo:.2f} - {hi:.2f}"

    @admin.display(description="In stock")
    def stock_total(self, obj):
        return sum(v.stock_on_hand for v in obj.variants.all() if v.is_active)

    @admin.action(description="Publish selected products")
    def publish(self, request, queryset):
        bad = [p for p in queryset if not p.variants.filter(is_active=True).exists()]
        if bad:
            self.message_user(request, "Add an active variant (price and SKU) before publishing: "
                              + ", ".join(p.name for p in bad), level=messages.ERROR)
            return
        queryset.update(status=Product.Status.PUBLISHED)

    @admin.action(description="Move selected products to draft")
    def unpublish(self, request, queryset):
        queryset.update(status=Product.Status.DRAFT)

    @admin.action(description="Archive selected products")
    def archive(self, request, queryset):
        queryset.update(status=Product.Status.ARCHIVED)

    def save_formset(self, request, form, formset, change):
        instances = formset.save(commit=False)
        for obj in formset.deleted_objects:
            obj.delete()
        for obj in instances:
            if isinstance(obj, ProductVariant) and obj.pk is None and not obj.product.variants.exists():
                obj.is_default = True
            obj.save()
        formset.save_m2m()


@admin.register(ProductVariant)
class VariantAdmin(admin.ModelAdmin):
    list_display = ("sku", "product", "label", "price", "stock_on_hand", "low_stock_flag", "is_active")
    list_filter = ("is_active", "product__category")
    search_fields = ("sku", "product__name", "label")
    readonly_fields = ("stock_on_hand",)
    actions = ["add_ten", "remove_one"]

    @admin.display(boolean=True, description="Low")
    def low_stock_flag(self, obj):
        return obj.stock_on_hand <= obj.low_stock_threshold

    def has_delete_permission(self, request, obj=None):
        return False

    @admin.action(description="Receive +10 units (recorded in the stock ledger)")
    def add_ten(self, request, queryset):
        for v in queryset:
            services.inventory.apply_movement(v.pk, 10, StockMovement.Kind.RECEIPT, reason="Admin quick receive", actor=request.user)

    @admin.action(description="Adjust -1 unit (recorded in the stock ledger)")
    def remove_one(self, request, queryset):
        for v in queryset:
            try:
                services.inventory.apply_movement(v.pk, -1, StockMovement.Kind.ADJUSTMENT, reason="Admin quick adjust", actor=request.user)
            except ApiError as exc:
                self.message_user(request, f"{v.sku}: {exc.detail}", level=messages.ERROR)


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ("created_at", "variant", "kind", "delta", "balance_after", "reason", "created_by")
    list_filter = ("kind",)
    search_fields = ("variant__sku", "reason")
    date_hierarchy = "created_at"
    readonly_fields = [f.name for f in StockMovement._meta.fields]

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(Coupon)
class CouponAdmin(admin.ModelAdmin):
    list_display = ("code", "kind", "value", "min_subtotal", "used_count", "max_uses", "is_active")
    list_filter = ("is_active", "kind")
    search_fields = ("code",)

    def has_delete_permission(self, request, obj=None):
        return False


class ItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    can_delete = False
    readonly_fields = ("product_name", "sku", "variant_label", "unit_price", "quantity", "line_total", "variant")

    def has_add_permission(self, request, obj=None):
        return False


class PaymentInline(admin.StackedInline):
    model = PaymentRecord
    extra = 0
    can_delete = False
    fields = ("method", "amount", "status", "reference", "proof_link", "proof_uploaded_at", "verified_by", "verified_at", "note")
    readonly_fields = fields

    def has_add_permission(self, request, obj=None):
        return False

    @admin.display(description="Payment screenshot")
    def proof_link(self, obj):
        if not obj.proof_image:
            return "-"
        url = reverse("admin:commerce_order_proof", args=[obj.order_id])
        return format_html('<a href="{}" target="_blank" rel="noopener">View screenshot</a>', url)


class ShipmentInline(admin.StackedInline):
    model = Shipment
    extra = 0
    can_delete = False
    fields = ("status", "carrier", "tracking_note", "shipped_at", "delivered_at")
    readonly_fields = ("status", "shipped_at", "delivered_at")

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("order_number", "customer_name", "grand_total", "status", "payment_status", "created_at")
    list_filter = ("status", "payment_status", "payment_method")
    search_fields = ("order_number", "customer_name", "customer_email", "customer_phone")
    date_hierarchy = "created_at"
    inlines = [ItemInline, PaymentInline, ShipmentInline]
    actions = ["mark_paid", "mark_payment_failed", "mark_processing", "mark_shipped", "mark_delivered", "cancel_selected"]
    fieldsets = (
        ("Order", {"fields": ("order_number", "user", "status", "payment_status", "payment_method", "created_at")}),
        ("Customer", {"fields": ("customer_name", "customer_email", "customer_phone")}),
        ("Delivery address", {"fields": ("address_line", "city", "district", "province", "delivery_notes")}),
        ("Totals (calculated by the server)", {"fields": ("subtotal", "discount_total", "shipping_total", "grand_total", "currency", "coupon")}),
        ("Internal", {"fields": ("admin_notes",)}),
    )

    def get_readonly_fields(self, request, obj=None):
        return [f.name for f in Order._meta.fields if f.name not in ("admin_notes",)] + []

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def get_urls(self):
        custom = [path("<uuid:order_id>/proof/", self.admin_site.admin_view(self.proof_view), name="commerce_order_proof")]
        return custom + super().get_urls()

    def proof_view(self, request, order_id):
        if not self.has_view_permission(request):
            raise Http404
        payment = PaymentRecord.objects.filter(order_id=order_id).first()
        if not payment or not payment.proof_image:
            raise Http404
        response = FileResponse(payment.proof_image.open("rb"))
        response["Cache-Control"] = "private, no-store"
        response["X-Content-Type-Options"] = "nosniff"
        return response

    def _each(self, request, queryset, fn, label):
        done = 0
        for order in queryset:
            try:
                fn(order)
                done += 1
            except ApiError as exc:
                self.message_user(request, f"{order.order_number}: {exc.detail}", level=messages.ERROR)
        if done:
            self.message_user(request, f"{done} order(s) {label}.", level=messages.SUCCESS)

    @admin.action(description="Mark payment as verified (paid) - confirms the order")
    def mark_paid(self, request, queryset):
        self._each(request, queryset, lambda o: services.set_payment_status(o, Order.PaymentStatus.PAID, actor=request.user, note="Verified in admin"), "marked paid")

    @admin.action(description="Mark payment as failed / not received")
    def mark_payment_failed(self, request, queryset):
        self._each(request, queryset, lambda o: services.set_payment_status(o, Order.PaymentStatus.FAILED, actor=request.user), "marked payment failed")

    @admin.action(description="Move to processing")
    def mark_processing(self, request, queryset):
        self._each(request, queryset, lambda o: services.transition_order(o, Order.Status.PROCESSING, actor=request.user), "moved to processing")

    @admin.action(description="Mark as shipped")
    def mark_shipped(self, request, queryset):
        self._each(request, queryset, lambda o: services.transition_order(o, Order.Status.SHIPPED, actor=request.user), "marked shipped")

    @admin.action(description="Mark as delivered")
    def mark_delivered(self, request, queryset):
        self._each(request, queryset, lambda o: services.transition_order(o, Order.Status.DELIVERED, actor=request.user), "marked delivered")

    @admin.action(description="Cancel selected (releases stock)")
    def cancel_selected(self, request, queryset):
        self._each(request, queryset, lambda o: services.cancel_order(o, actor=request.user, reason="Cancelled in admin"), "cancelled")

    def save_formset(self, request, form, formset, change):
        # Only shipment carrier/tracking are editable inline.
        for obj in formset.save(commit=False):
            if isinstance(obj, Shipment):
                obj.save(update_fields=["carrier", "tracking_note"])
