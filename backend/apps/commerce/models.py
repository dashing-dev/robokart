import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models
from django.db.models import DecimalField, ExpressionWrapper, F, Q

from apps.common.storage import PrivateStorage
from apps.common.validators import RandomUploadTo, validate_image_upload

MONEY = dict(max_digits=12, decimal_places=2)
private_storage = PrivateStorage()


class CommerceSettings(models.Model):
    """Singleton (pk=1): payment instructions, QR image and shipping fee. Edited in Django Admin."""

    payment_qr_image = models.ImageField(
        upload_to=RandomUploadTo("payment-qr"), null=True, blank=True, validators=[validate_image_upload],
        help_text="Your real payment QR. Until uploaded the website shows a placeholder, only after 'Pay now'.")
    qr_payment_instructions = models.TextField(
        default="Scan the QR code with your banking or wallet app, pay the exact amount, then upload a screenshot of the payment.")
    bank_transfer_details = models.TextField(blank=True, help_text="Account name, bank, account number, branch. Shown only to the order's owner.")
    shipping_flat_fee = models.DecimalField(**MONEY, default=Decimal("0.00"),
                                            help_text="Added to every order until delivery-area pricing is defined.")
    shipping_note = models.CharField(max_length=250, blank=True, default="Delivery charges will be confirmed by our team.")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Commerce settings"
        verbose_name_plural = "Commerce settings"
        constraints = [
            models.CheckConstraint(condition=Q(id=1), name="commerce_settings_singleton"),
            models.CheckConstraint(condition=Q(shipping_flat_fee__gte=0), name="commerce_shipping_fee_non_negative"),
        ]

    def __str__(self):
        return "Commerce settings"

    def save(self, *args, **kwargs):
        self.pk = 1
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError("Commerce settings cannot be deleted.")

    @classmethod
    def load(cls):
        obj, _ = cls.objects.get_or_create(pk=1)
        return obj


class Category(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(unique=True)
    parent = models.ForeignKey("self", null=True, blank=True, on_delete=models.PROTECT, related_name="children")
    description = models.CharField(max_length=300, blank=True)
    is_active = models.BooleanField(default=True)
    display_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        verbose_name_plural = "categories"
        ordering = ["display_order", "name"]

    def __str__(self):
        return self.name

    def clean(self):
        node = self.parent
        while node is not None:  # no cycles
            if self.pk and node.pk == self.pk:
                raise ValidationError({"parent": "A category cannot be its own ancestor."})
            node = node.parent

    def descendant_ids(self):
        ids, frontier = [self.pk], [self.pk]
        while frontier:
            frontier = list(Category.objects.filter(parent_id__in=frontier).values_list("pk", flat=True))
            ids += frontier
        return ids


class Product(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        ARCHIVED = "archived", "Archived"

    name = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)
    category = models.ForeignKey(Category, null=True, blank=True, on_delete=models.SET_NULL, related_name="products")
    short_description = models.CharField(max_length=300, blank=True)
    description = models.TextField(blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.DRAFT, db_index=True)
    is_demo = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["name"]
        indexes = [models.Index(fields=["status", "name"])]

    def __str__(self):
        return self.name

    @property
    def default_variant(self):
        variants = list(self.variants.all())  # uses prefetch when available
        for v in variants:
            if v.is_default and v.is_active:
                return v
        active = [v for v in variants if v.is_active]
        return active[0] if active else None


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="images")
    image = models.ImageField(upload_to=RandomUploadTo("products"), validators=[validate_image_upload])
    alt = models.CharField(max_length=200, blank=True)
    display_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "id"]


class ProductSpec(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name="specs")
    name = models.CharField(max_length=100)
    value = models.CharField(max_length=250)
    display_order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["display_order", "id"]


class ProductVariant(models.Model):
    """The purchasable unit. Price and stock live here; every product has at least one variant."""

    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="variants")
    sku = models.CharField(max_length=60, unique=True)
    label = models.CharField(max_length=120, blank=True, help_text='e.g. "Red / 5V". Blank for a single-variant product.')
    price = models.DecimalField(**MONEY)
    stock_on_hand = models.IntegerField(default=0, editable=False, help_text="Changed only through stock movements.")
    low_stock_threshold = models.PositiveIntegerField(default=5)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ["-is_default", "id"]
        constraints = [
            models.CheckConstraint(condition=Q(price__gte=0), name="commerce_variant_price_non_negative"),
            models.CheckConstraint(condition=Q(stock_on_hand__gte=0), name="commerce_variant_stock_non_negative"),
            models.UniqueConstraint(fields=["product"], condition=Q(is_default=True), name="commerce_one_default_variant"),
        ]

    def __str__(self):
        return f"{self.product.name} [{self.sku}]" + (f" - {self.label}" if self.label else "")


class StockMovement(models.Model):
    """Append-only inventory ledger. stock_on_hand always equals the sum of deltas."""

    class Kind(models.TextChoices):
        RECEIPT = "receipt", "Stock received"
        SALE = "sale", "Sale"
        ADJUSTMENT = "adjustment", "Manual adjustment"
        RETURN = "return", "Customer return"
        CANCEL_RELEASE = "cancel_release", "Released from cancelled order"

    variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT, related_name="movements")
    kind = models.CharField(max_length=16, choices=Kind.choices)
    delta = models.IntegerField()
    balance_after = models.IntegerField()
    reason = models.CharField(max_length=250, blank=True)
    order_item = models.ForeignKey("OrderItem", null=True, blank=True, on_delete=models.PROTECT, related_name="movements")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at", "-id"]
        constraints = [
            models.CheckConstraint(condition=~Q(delta=0), name="commerce_movement_delta_nonzero"),
            models.CheckConstraint(condition=Q(balance_after__gte=0), name="commerce_movement_balance_non_negative"),
        ]

    def save(self, *args, **kwargs):
        if self.pk:
            raise PermissionError("Stock movements are immutable.")
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError("Stock movements cannot be deleted.")


class Coupon(models.Model):
    class Kind(models.TextChoices):
        PERCENT = "percent", "Percentage off"
        FIXED = "fixed", "Fixed amount off"

    code = models.CharField(max_length=40, unique=True, help_text="Stored uppercase; customers can type it in any case.")
    kind = models.CharField(max_length=8, choices=Kind.choices)
    value = models.DecimalField(max_digits=10, decimal_places=2)
    min_subtotal = models.DecimalField(**MONEY, default=Decimal("0.00"))
    valid_from = models.DateTimeField(null=True, blank=True)
    valid_until = models.DateTimeField(null=True, blank=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0, editable=False)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(value__gt=0), name="commerce_coupon_value_positive"),
            models.CheckConstraint(condition=~Q(kind="percent") | Q(value__lte=100), name="commerce_coupon_percent_max_100"),
        ]

    def save(self, *args, **kwargs):
        self.code = self.code.strip().upper()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.code


class OrderCounter(models.Model):
    year = models.PositiveSmallIntegerField(primary_key=True)
    last_number = models.PositiveIntegerField(default=0)


class Order(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        CONFIRMED = "confirmed", "Confirmed"
        PROCESSING = "processing", "Processing"
        SHIPPED = "shipped", "Shipped"
        DELIVERED = "delivered", "Delivered"
        CANCELLED = "cancelled", "Cancelled"
        RETURNED = "returned", "Returned"

    class PaymentStatus(models.TextChoices):
        UNPAID = "unpaid", "Unpaid"
        PENDING_VERIFICATION = "pending_verification", "Pending verification"
        PAID = "paid", "Paid"
        FAILED = "failed", "Failed"
        REFUNDED = "refunded", "Refunded"
        CANCELLED = "cancelled", "Cancelled"

    class Method(models.TextChoices):
        QR_PAYMENT = "qr_payment", "QR payment (screenshot)"
        BANK_TRANSFER = "bank_transfer", "Bank transfer"

    TRANSITIONS = {
        Status.PENDING: {Status.CONFIRMED, Status.CANCELLED},
        Status.CONFIRMED: {Status.PROCESSING, Status.CANCELLED},
        Status.PROCESSING: {Status.SHIPPED, Status.CANCELLED},
        Status.SHIPPED: {Status.DELIVERED, Status.RETURNED},
        Status.DELIVERED: {Status.RETURNED},
        Status.CANCELLED: set(),
        Status.RETURNED: set(),
    }

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    order_number = models.CharField(max_length=20, unique=True, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="orders")  # registered users only
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING, db_index=True)
    payment_status = models.CharField(max_length=24, choices=PaymentStatus.choices, default=PaymentStatus.UNPAID, db_index=True)
    payment_method = models.CharField(max_length=16, choices=Method.choices)

    customer_name = models.CharField(max_length=150)
    customer_email = models.EmailField()
    customer_phone = models.CharField(max_length=30)
    address_line = models.CharField(max_length=250)
    city = models.CharField(max_length=100)
    district = models.CharField(max_length=100)
    province = models.CharField(max_length=100, blank=True)
    delivery_notes = models.CharField(max_length=300, blank=True)

    subtotal = models.DecimalField(**MONEY)
    discount_total = models.DecimalField(**MONEY, default=Decimal("0.00"))
    shipping_total = models.DecimalField(**MONEY, default=Decimal("0.00"))
    grand_total = models.DecimalField(**MONEY)
    currency = models.CharField(max_length=3, default="NPR")
    coupon = models.ForeignKey(Coupon, null=True, blank=True, on_delete=models.PROTECT, related_name="orders")

    idempotency_key = models.CharField(max_length=64)
    request_hash = models.CharField(max_length=64)
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["user", "idempotency_key"], name="commerce_order_idempotency_unique"),
            models.CheckConstraint(
                condition=Q(subtotal__gte=0) & Q(discount_total__gte=0) & Q(shipping_total__gte=0) & Q(grand_total__gte=0),
                name="commerce_order_amounts_non_negative"),
            models.CheckConstraint(
                condition=Q(grand_total=F("subtotal") - F("discount_total") + F("shipping_total")),
                name="commerce_order_total_adds_up"),
            models.CheckConstraint(condition=Q(discount_total__lte=F("subtotal")), name="commerce_order_discount_le_subtotal"),
        ]

    def __str__(self):
        return self.order_number


class OrderItem(models.Model):
    """Snapshot of what was bought and at what price. Later catalogue edits never change it."""

    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    variant = models.ForeignKey(ProductVariant, on_delete=models.PROTECT, related_name="order_items")
    product_name = models.CharField(max_length=200)
    sku = models.CharField(max_length=60)
    variant_label = models.CharField(max_length=120, blank=True)
    unit_price = models.DecimalField(**MONEY)
    quantity = models.PositiveIntegerField()
    line_total = models.DecimalField(**MONEY)

    class Meta:
        constraints = [
            models.CheckConstraint(condition=Q(quantity__gt=0), name="commerce_item_quantity_positive"),
            models.CheckConstraint(
                condition=Q(line_total=ExpressionWrapper(F("unit_price") * F("quantity"),
                                                         output_field=DecimalField(max_digits=14, decimal_places=2))),
                name="commerce_item_line_total_matches"),
        ]

    def __str__(self):
        return f"{self.quantity} x {self.sku}"


class PaymentRecord(models.Model):
    order = models.OneToOneField(Order, on_delete=models.PROTECT, related_name="payment")
    method = models.CharField(max_length=16, choices=Order.Method.choices)
    amount = models.DecimalField(**MONEY)
    status = models.CharField(max_length=24, choices=Order.PaymentStatus.choices, default=Order.PaymentStatus.UNPAID)
    reference = models.CharField(max_length=100, blank=True, help_text="Bank/wallet transaction ID, once verified.")
    proof_image = models.ImageField(upload_to=RandomUploadTo("payment-proofs"), storage=private_storage, null=True,
                                    blank=True, validators=[validate_image_upload])
    proof_uploaded_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="+")
    verified_at = models.DateTimeField(null=True, blank=True)
    note = models.CharField(max_length=300, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [models.CheckConstraint(condition=Q(amount__gte=0), name="commerce_payment_amount_non_negative")]

    def __str__(self):
        return f"{self.order.order_number}: {self.status}"


class Shipment(models.Model):
    class Status(models.TextChoices):
        NOT_SHIPPED = "not_shipped", "Not shipped"
        PACKED = "packed", "Packed"
        SHIPPED = "shipped", "Shipped"
        DELIVERED = "delivered", "Delivered"
        RETURNED = "returned", "Returned"

    order = models.OneToOneField(Order, on_delete=models.PROTECT, related_name="shipment")
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.NOT_SHIPPED)
    carrier = models.CharField(max_length=100, blank=True)
    tracking_note = models.CharField(max_length=250, blank=True)
    shipped_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
