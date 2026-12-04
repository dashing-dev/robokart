"""Commerce business rules. Prices, stock, discounts and totals are computed ONLY here, on the server."""
import hashlib
import json
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import F
from django.utils import timezone

from apps.audit.services import record as audit
from apps.common.exceptions import ApiError

from . import inventory
from .models import (
    Coupon, CommerceSettings, Order, OrderCounter, OrderItem, PaymentRecord, Product, ProductVariant, Shipment,
    StockMovement,
)

CENT = Decimal("0.01")
PS = Order.PaymentStatus
OS = Order.Status


def _money(value):
    return Decimal(value).quantize(CENT, rounding=ROUND_HALF_UP)


def _validation(field, message, code="validation_error"):
    raise ApiError("Please correct the highlighted fields.", code=code, errors={field: [message]})


def _next_order_number(year):
    counter, _ = OrderCounter.objects.select_for_update().get_or_create(year=year)
    counter.last_number += 1
    counter.save(update_fields=["last_number"])
    return f"RK-{year}-{counter.last_number:06d}"


# --- order creation ---------------------------------------------------------------------------------
def _normalise_lines(raw_items):
    """Merge duplicate lines and validate quantities. Returns [(product_id, variant_id|None, qty)]."""
    if not raw_items:
        _validation("items", "Add at least one item.")
    merged = {}
    for item in raw_items:
        key = (item["product_id"], item.get("variant_id"))
        merged[key] = merged.get(key, 0) + item["quantity"]
    if len(merged) > settings.MAX_ORDER_LINES:
        _validation("items", f"An order can contain at most {settings.MAX_ORDER_LINES} different items.")
    for (_, _), qty in merged.items():
        if qty < 1 or qty > settings.MAX_QTY_PER_LINE:
            _validation("items", f"Quantity per item must be between 1 and {settings.MAX_QTY_PER_LINE}.")
    return [(p, v, q) for (p, v), q in merged.items()]


def _request_hash(lines, customer, address, method, coupon_code):
    payload = {
        "lines": sorted([[p, v or 0, q] for p, v, q in lines]),
        "customer": customer, "address": address, "method": method, "coupon": (coupon_code or "").strip().upper(),
    }
    return hashlib.sha256(json.dumps(payload, sort_keys=True, default=str).encode()).hexdigest()


def _resolve_variant_ids(lines):
    """Pick the variant for each line (default variant when none given), validating it belongs to the product."""
    resolved = []
    for product_id, variant_id, qty in lines:
        qs = ProductVariant.objects.filter(
            product_id=product_id, is_active=True, product__status=Product.Status.PUBLISHED
        )
        variant = qs.filter(pk=variant_id).first() if variant_id else (qs.filter(is_default=True).first() or qs.first())
        if variant is None:
            _validation("items", "One of the items is not available.", code="item_unavailable")
        resolved.append((variant.pk, qty))
    merged = {}
    for vid, qty in resolved:  # the same variant could appear twice via default + explicit id
        merged[vid] = merged.get(vid, 0) + qty
    return merged


def _apply_coupon(code, subtotal, user, *, lock=True):
    if not code or not code.strip():
        return None, Decimal("0.00")
    qs = Coupon.objects.select_for_update() if lock else Coupon.objects
    coupon = qs.filter(code=code.strip().upper(), is_active=True).first()
    now = timezone.now()
    ok = coupon is not None
    if ok and coupon.valid_from and now < coupon.valid_from:
        ok = False
    if ok and coupon.valid_until and now > coupon.valid_until:
        ok = False
    if ok and coupon.max_uses is not None and coupon.used_count >= coupon.max_uses:
        ok = False
    if ok and subtotal < coupon.min_subtotal:
        ok = False
    if ok and Order.objects.filter(user=user, coupon=coupon).exclude(status=OS.CANCELLED).exists():
        ok = False  # one use per customer
    if not ok:
        _validation("coupon_code", "This coupon code is not valid for this order.", code="invalid_coupon")
    if coupon.kind == Coupon.Kind.PERCENT:
        discount = _money(subtotal * coupon.value / Decimal(100))
    else:
        discount = _money(coupon.value)
    return coupon, min(discount, subtotal)


@transaction.atomic
def create_order(user, *, items, customer, address, payment_method, coupon_code="", idempotency_key):
    """Returns (order, replayed: bool). Everything the customer sends about money is ignored/forbidden upstream."""
    if payment_method not in Order.Method.values:
        raise ApiError("This payment method is not available.", code="payment_method_unavailable", status_code=400)
    lines = _normalise_lines(items)
    req_hash = _request_hash(lines, customer, address, payment_method, coupon_code)

    existing = Order.objects.filter(user=user, idempotency_key=idempotency_key).first()
    if existing:
        if existing.request_hash != req_hash:
            raise ApiError("This Idempotency-Key was already used with a different request.", code="conflict", status_code=409)
        return existing, True

    wanted = _resolve_variant_ids(lines)  # {variant_id: qty}
    # Lock rows in a fixed order so concurrent orders cannot deadlock or both take the last unit.
    locked = {v.pk: v for v in ProductVariant.objects.select_for_update().select_related("product")
              .filter(pk__in=wanted.keys()).order_by("pk")}
    # A concurrent request with the same key may have committed while we waited for the locks: replay it.
    existing = Order.objects.filter(user=user, idempotency_key=idempotency_key).first()
    if existing and existing.request_hash == req_hash:
        return existing, True
    shortages = []
    for vid, qty in wanted.items():
        v = locked.get(vid)
        if v is None or not v.is_active or v.product.status != Product.Status.PUBLISHED:
            _validation("items", "One of the items is not available.", code="item_unavailable")
        if v.stock_on_hand < qty:
            shortages.append({"product_id": str(v.product_id), "variant_id": str(v.pk), "sku": v.sku,
                              "requested": qty, "available": v.stock_on_hand})
    if shortages:
        raise ApiError("Some items do not have enough stock.", code="insufficient_stock", errors={"items": shortages})

    subtotal = sum((_money(locked[vid].price * qty) for vid, qty in wanted.items()), Decimal("0.00"))
    coupon, discount = _apply_coupon(coupon_code, subtotal, user)
    shipping = _money(CommerceSettings.load().shipping_flat_fee)
    grand_total = subtotal - discount + shipping

    try:
        with transaction.atomic():  # savepoint: a concurrent identical request hits the unique constraint
            order = Order.objects.create(
                order_number=_next_order_number(timezone.localdate().year), user=user, payment_method=payment_method,
                customer_name=customer["name"], customer_email=customer["email"], customer_phone=customer["phone"],
                address_line=address["address_line"], city=address["city"], district=address["district"],
                province=address.get("province", ""), delivery_notes=address.get("notes", ""),
                subtotal=subtotal, discount_total=discount, shipping_total=shipping, grand_total=grand_total,
                coupon=coupon, idempotency_key=idempotency_key, request_hash=req_hash,
            )
    except IntegrityError:
        existing = Order.objects.filter(user=user, idempotency_key=idempotency_key).first()
        if existing and existing.request_hash == req_hash:
            return existing, True
        raise ApiError("This Idempotency-Key was already used.", code="conflict", status_code=409)

    for vid, qty in wanted.items():
        v = locked[vid]
        item = OrderItem.objects.create(
            order=order, variant=v, product_name=v.product.name, sku=v.sku, variant_label=v.label,
            unit_price=v.price, quantity=qty, line_total=_money(v.price * qty),
        )
        inventory.apply_movement(vid, -qty, StockMovement.Kind.SALE, reason=order.order_number, actor=user, order_item=item)
    if coupon:
        coupon.used_count += 1
        coupon.save(update_fields=["used_count"])
    PaymentRecord.objects.create(order=order, method=payment_method, amount=grand_total)
    Shipment.objects.create(order=order)
    audit("order.created", actor=user, target=order, changes={"number": order.order_number, "total": str(grand_total)})
    return order, False


# --- cancellation / stock release -----------------------------------------------------------------
@transaction.atomic
def _release_stock(order, *, actor=None):
    for item in order.items.select_related("variant").order_by("variant_id"):
        inventory.apply_movement(item.variant_id, item.quantity, StockMovement.Kind.CANCEL_RELEASE,
                                 reason=order.order_number, actor=actor, order_item=item)
    if order.coupon_id:
        Coupon.objects.filter(pk=order.coupon_id, used_count__gt=0).update(used_count=F("used_count") - 1)


@transaction.atomic
def cancel_order(order, *, actor=None, reason=""):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.status not in (OS.PENDING, OS.CONFIRMED, OS.PROCESSING):
        raise ApiError(f"An order that is {order.status} cannot be cancelled.", code="invalid_transition")
    _release_stock(order, actor=actor)
    order.status = OS.CANCELLED
    if order.payment_status in (PS.UNPAID, PS.PENDING_VERIFICATION, PS.FAILED):
        order.payment_status = PS.CANCELLED
        PaymentRecord.objects.filter(order=order).update(status=PS.CANCELLED)
    order.save(update_fields=["status", "payment_status", "updated_at"])
    audit("order.cancelled", actor=actor, target=order, changes={"reason": reason[:200], "payment_status": order.payment_status})
    return order


def cancel_unpaid_orders(*, older_than_hours=None, actor=None):
    """For cron: cancels pending orders that are still unpaid/failed after the timeout. Returns the count."""
    hours = older_than_hours if older_than_hours is not None else settings.UNPAID_ORDER_TIMEOUT_HOURS
    cutoff = timezone.now() - timedelta(hours=hours)
    stale = Order.objects.filter(status=OS.PENDING, payment_status__in=[PS.UNPAID, PS.FAILED], created_at__lt=cutoff)
    n = 0
    for order in stale:
        try:
            cancel_order(order, actor=actor, reason="Unpaid order expired")
            n += 1
        except ApiError:
            continue
    return n


# --- status transitions ---------------------------------------------------------------------------
@transaction.atomic
def transition_order(order, new_status, *, actor=None, note=""):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if new_status == OS.CANCELLED:
        return cancel_order(order, actor=actor, reason=note)
    if new_status not in Order.TRANSITIONS[order.status]:
        raise ApiError(f"Cannot change an order from {order.status} to {new_status}.", code="invalid_transition")
    if new_status in (OS.CONFIRMED, OS.PROCESSING, OS.SHIPPED, OS.DELIVERED) and order.payment_status != PS.PAID:
        raise ApiError("The order must be paid before it can move forward.", code="payment_required")
    old = order.status
    order.status = new_status
    order.save(update_fields=["status", "updated_at"])
    shipment = order.shipment
    now = timezone.now()
    if new_status == OS.SHIPPED:
        shipment.status, shipment.shipped_at = Shipment.Status.SHIPPED, now
    elif new_status == OS.DELIVERED:
        shipment.status, shipment.delivered_at = Shipment.Status.DELIVERED, now
    elif new_status == OS.RETURNED:
        shipment.status = Shipment.Status.RETURNED
    shipment.save()
    audit("order.status_changed", actor=actor, target=order, changes={"from": old, "to": new_status, "note": note[:200]})
    return order


# --- payments -----------------------------------------------------------------------------------
@transaction.atomic
def submit_payment_proof(order, user, image):
    order = Order.objects.select_for_update().get(pk=order.pk)
    if order.user_id != user.pk:
        raise ApiError("Order not found.", code="not_found", status_code=404)
    if order.status != OS.PENDING or order.payment_status not in (PS.UNPAID, PS.FAILED):
        raise ApiError("A payment screenshot cannot be uploaded for this order now.", code="payment_not_accepted")
    payment = order.payment
    if payment.proof_image:
        payment.proof_image.delete(save=False)
    payment.proof_image = image
    payment.proof_uploaded_at = timezone.now()
    payment.status = PS.PENDING_VERIFICATION
    payment.save()
    order.payment_status = PS.PENDING_VERIFICATION
    order.save(update_fields=["payment_status", "updated_at"])
    audit("payment.proof_uploaded", actor=user, target=order)
    return order


@transaction.atomic
def set_payment_status(order, new_status, *, actor=None, reference="", note=""):
    """Staff verify a payment. Only this path (never a client redirect or callback) can mark an order paid."""
    order = Order.objects.select_for_update().get(pk=order.pk)
    allowed = {
        PS.UNPAID: {PS.PAID, PS.FAILED},
        PS.PENDING_VERIFICATION: {PS.PAID, PS.FAILED},
        PS.FAILED: {PS.PAID},
        PS.PAID: {PS.REFUNDED},
    }
    if new_status not in allowed.get(order.payment_status, set()):
        raise ApiError(f"Cannot change payment from {order.payment_status} to {new_status}.", code="invalid_transition")
    if new_status == PS.PAID and order.status == OS.CANCELLED:
        raise ApiError("A cancelled order cannot be marked paid.", code="invalid_transition")
    payment = order.payment
    old = order.payment_status
    payment.status = new_status
    payment.reference = reference or payment.reference
    payment.note = note[:300]
    payment.verified_by, payment.verified_at = actor, timezone.now()
    payment.save()
    order.payment_status = new_status
    order.save(update_fields=["payment_status", "updated_at"])
    audit("payment.status_changed", actor=actor, target=order, changes={"from": old, "to": new_status, "reference": reference})
    if new_status == PS.PAID and order.status == OS.PENDING:
        transition_order(order, OS.CONFIRMED, actor=actor, note="Payment verified")
    return Order.objects.get(pk=order.pk)


@transaction.atomic
def update_shipment(order, *, actor=None, carrier=None, tracking_note=None):
    shipment = Order.objects.select_for_update().get(pk=order.pk).shipment
    if carrier is not None:
        shipment.carrier = carrier
    if tracking_note is not None:
        shipment.tracking_note = tracking_note
    shipment.save()
    audit("shipment.updated", actor=actor, target=order, changes={"carrier": shipment.carrier})
    return shipment
