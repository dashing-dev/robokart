"""The ONLY place stock changes. Every change locks the variant row and writes a ledger entry."""
from django.db import transaction

from apps.common.exceptions import ApiError

from .models import ProductVariant, StockMovement


@transaction.atomic
def apply_movement(variant_id, delta, kind, *, reason="", actor=None, order_item=None):
    if delta == 0:
        raise ApiError("A stock movement cannot be zero.", code="validation_error", errors={"delta": ["Must not be zero."]})
    variant = ProductVariant.objects.select_for_update().get(pk=variant_id)
    new_balance = variant.stock_on_hand + delta
    if new_balance < 0:
        raise ApiError(
            "Not enough stock.", code="insufficient_stock",
            errors={"items": [{"variant_id": str(variant.pk), "sku": variant.sku, "requested": -delta,
                               "available": variant.stock_on_hand}]},
        )
    variant.stock_on_hand = new_balance
    variant.save(update_fields=["stock_on_hand"])
    return StockMovement.objects.create(
        variant=variant, kind=kind, delta=delta, balance_after=new_balance, reason=reason[:250],
        created_by=actor, order_item=order_item,
    )
