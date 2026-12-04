import uuid
from concurrent.futures import ThreadPoolExecutor
from decimal import Decimal

import pytest
from django.db import IntegrityError, connection, transaction

from apps.commerce import services
from apps.commerce.models import CommerceSettings, Coupon, Order, OrderItem, ProductVariant, StockMovement
from apps.common.exceptions import ApiError


@pytest.mark.django_db
def test_checkout_requires_login(client, product_and_variant, order_body):
    p, v = product_and_variant
    r = client.post("/api/v1/orders/", order_body((p, 1, None)), format="json", HTTP_IDEMPOTENCY_KEY="k1")
    assert r.status_code == 401


@pytest.mark.django_db
def test_order_totals_are_calculated_by_the_server(place_order, customer, make_product, order_body):
    p1, v1 = make_product("Board", price="650.00", stock=10)
    p2, v2 = make_product("Sensor", price="99.50", stock=10)
    r = place_order(customer, order_body((p1, 2, None), (p2, 3, v2.pk)))
    assert r.status_code == 201
    body = r.json()
    assert body["subtotal"] == "1598.50" and body["grand_total"] == "1598.50" and body["discount_total"] == "0.00"
    assert body["status"] == "pending" and body["payment_status"] == "unpaid" and body["payment_method"] == "qr_payment"
    assert body["order_number"].startswith("RK-") and len(body["items"]) == 2
    assert {i["sku"]: i["unit_price"] for i in body["items"]} == {v1.sku: "650.00", v2.sku: "99.50"}
    v1.refresh_from_db()
    assert v1.stock_on_hand == 8  # stock deducted, and recorded in the ledger
    assert StockMovement.objects.filter(variant=v1, kind="sale", delta=-2).exists()


@pytest.mark.django_db
@pytest.mark.parametrize("field,value", [("total", "1"), ("grand_total", "1"), ("subtotal", "1"), ("discount_total", "1"),
                                         ("shipping_total", "0"), ("payment_status", "paid"), ("status", "delivered")])
def test_client_supplied_money_or_status_is_rejected(place_order, customer, product_and_variant, order_body, field, value):
    p, v = product_and_variant
    r = place_order(customer, order_body((p, 1, None), **{field: value}))
    assert r.status_code == 400 and field in r.json()["errors"]
    assert Order.objects.count() == 0


@pytest.mark.django_db
def test_client_supplied_line_price_is_rejected(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    body = order_body((p, 1, None))
    body["items"][0]["unit_price"] = "1.00"
    r = place_order(customer, body)
    assert r.status_code == 400 and Order.objects.count() == 0


@pytest.mark.django_db
def test_order_keeps_original_price_after_catalogue_changes(client, place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    order_id = place_order(customer, order_body((p, 2, None))).json()["id"]
    v.price = Decimal("9999.00")
    v.save()
    p.name = "Renamed Product"
    p.save()
    body = client.get(f"/api/v1/me/orders/{order_id}/").json()
    assert body["items"][0]["unit_price"] == "650.00" and body["items"][0]["product_name"] == "ESP32 Board"
    assert body["grand_total"] == "1300.00"


@pytest.mark.django_db
def test_insufficient_stock_creates_nothing(place_order, customer, make_product, order_body):
    p, v = make_product("Scarce", stock=2)
    r = place_order(customer, order_body((p, 3, None)))
    body = r.json()
    assert r.status_code == 400 and body["code"] == "insufficient_stock"
    assert body["errors"]["items"] == [{"product_id": str(p.pk), "variant_id": str(v.pk), "sku": v.sku, "requested": 3, "available": 2}]
    v.refresh_from_db()
    assert v.stock_on_hand == 2 and Order.objects.count() == 0 and not StockMovement.objects.filter(kind="sale").exists()


@pytest.mark.django_db
def test_unavailable_products_cannot_be_ordered(place_order, customer, make_product, order_body):
    p, _ = make_product("Hidden", status="draft")
    r = place_order(customer, order_body((p, 1, None)))
    assert r.status_code == 400 and r.json()["code"] == "item_unavailable"
    p2, v2 = make_product("Off", stock=5)
    v2.is_active = False
    v2.save()
    assert place_order(customer, order_body((p2, 1, None))).status_code == 400


@pytest.mark.django_db
def test_quantity_and_line_limits(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    assert place_order(customer, order_body((p, 0, None))).status_code == 400
    assert place_order(customer, order_body((p, 11, None))).status_code == 400
    assert place_order(customer, order_body()).status_code == 400  # empty cart


@pytest.mark.django_db
def test_duplicate_lines_are_merged(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    r = place_order(customer, order_body((p, 2, None), (p, 3, v.pk)))
    assert r.status_code == 201 and len(r.json()["items"]) == 1 and r.json()["items"][0]["quantity"] == 5


@pytest.mark.django_db
def test_idempotent_replay_and_conflict(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    body = order_body((p, 2, None))
    first = place_order(customer, body, key="same-key")
    again = place_order(customer, body, key="same-key")
    assert first.status_code == 201 and again.status_code == 200 and again.json()["id"] == first.json()["id"]
    assert Order.objects.count() == 1
    v.refresh_from_db()
    assert v.stock_on_hand == 8  # deducted once
    other = place_order(customer, order_body((p, 3, None)), key="same-key")
    assert other.status_code == 409 and other.json()["code"] == "conflict"


@pytest.mark.django_db
def test_idempotency_key_header_is_required(client, customer, product_and_variant, order_body):
    p, v = product_and_variant
    client.force_authenticate(customer)
    r = client.post("/api/v1/orders/", order_body((p, 1, None)), format="json")
    assert r.status_code == 400 and "Idempotency-Key" in r.json()["errors"]


@pytest.mark.django_db
def test_invalid_payment_method_and_phone(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    assert place_order(customer, order_body((p, 1, None), payment_method="cash_on_delivery")).status_code == 400
    body = order_body((p, 1, None))
    body["customer"]["phone"] = "abc"
    assert place_order(customer, body).status_code == 400


@pytest.mark.django_db
def test_shipping_fee_from_settings_is_added(place_order, customer, product_and_variant, order_body):
    cfg = CommerceSettings.load()
    cfg.shipping_flat_fee = Decimal("150.00")
    cfg.save()
    p, v = product_and_variant
    body = place_order(customer, order_body((p, 1, None))).json()
    assert body["shipping_total"] == "150.00" and body["grand_total"] == "800.00"


@pytest.mark.django_db
def test_coupons(place_order, customer, customer2, product_and_variant, order_body):
    p, v = product_and_variant
    Coupon.objects.create(code="SAVE10", kind="percent", value=Decimal("10"))
    Coupon.objects.create(code="FLAT100", kind="fixed", value=Decimal("100"), min_subtotal=Decimal("2000"))
    Coupon.objects.create(code="ONCE", kind="fixed", value=Decimal("50"), max_uses=1)
    r = place_order(customer, order_body((p, 2, None), coupon_code="save10"))
    assert r.json()["discount_total"] == "130.00" and r.json()["grand_total"] == "1170.00"
    assert place_order(customer, order_body((p, 1, None), coupon_code="SAVE10")).json()["code"] == "invalid_coupon"  # once per user
    assert place_order(customer2, order_body((p, 2, None), coupon_code="FLAT100")).json()["code"] == "invalid_coupon"  # min subtotal
    assert place_order(customer2, order_body((p, 1, None), coupon_code="NOPE")).status_code == 400
    assert place_order(customer2, order_body((p, 1, None), coupon_code="ONCE")).json()["discount_total"] == "50.00"
    assert place_order(customer, order_body((p, 1, None), coupon_code="ONCE")).json()["code"] == "invalid_coupon"  # max uses


@pytest.mark.django_db
def test_customers_only_see_their_own_orders(client, place_order, customer, customer2, product_and_variant, order_body):
    p, v = product_and_variant
    mine = place_order(customer, order_body((p, 1, None))).json()["id"]
    client.force_authenticate(customer2)
    assert client.get("/api/v1/me/orders/").json()["count"] == 0
    assert client.get(f"/api/v1/me/orders/{mine}/").status_code == 404
    assert client.get("/api/v1/me/orders/not-a-uuid/").status_code == 404
    client.force_authenticate(customer)
    assert client.get(f"/api/v1/me/orders/{mine}/").status_code == 200
    assert client.patch(f"/api/v1/me/orders/{mine}/", {"payment_status": "paid"}, format="json").status_code == 405


@pytest.mark.django_db
def test_database_rejects_inconsistent_money(customer):
    with pytest.raises(IntegrityError), transaction.atomic():
        Order.objects.create(order_number="X", user=customer, payment_method="qr_payment", customer_name="a",
                             customer_email="a@b.co", customer_phone="1234567", address_line="a", city="a", district="a",
                             subtotal=100, discount_total=0, shipping_total=0, grand_total=1, idempotency_key="k", request_hash="h")


@pytest.mark.django_db
def test_database_rejects_negative_stock_and_price(product_and_variant):
    p, v = product_and_variant
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductVariant.objects.filter(pk=v.pk).update(stock_on_hand=-1)
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductVariant.objects.filter(pk=v.pk).update(price=-5)


# ---- concurrency (needs real PostgreSQL) -------------------------------------------------------------
@pytest.mark.django_db(transaction=True)
def test_simultaneous_orders_cannot_oversell():
    from apps.accounts.models import User
    from apps.commerce import inventory
    from apps.commerce.models import Product

    product = Product.objects.create(name="Last One", slug="last-one", status="published")
    variant = ProductVariant.objects.create(product=product, sku="LAST-1", price=Decimal("100"), is_default=True)
    inventory.apply_movement(variant.pk, 1, "receipt", reason="seed")
    users = [User.objects.create_user(f"u{i}@example.test", "S3cure-pass-phrase") for i in range(4)]
    customer = {"name": "A", "email": "a@b.co", "phone": "9800000000"}
    address = {"address_line": "x", "city": "y", "district": "z"}

    def worker(user):
        try:
            services.create_order(user, items=[{"product_id": product.pk, "variant_id": None, "quantity": 1}],
                                  customer=customer, address=address, payment_method="qr_payment",
                                  idempotency_key=str(uuid.uuid4()))
            return "ok"
        except ApiError as exc:
            return exc.api_code
        finally:
            connection.close()

    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(worker, users))
    variant.refresh_from_db()
    assert results.count("ok") == 1 and results.count("insufficient_stock") == 3
    assert variant.stock_on_hand == 0 and Order.objects.count() == 1
    assert sum(m.delta for m in StockMovement.objects.filter(variant=variant)) == 0


@pytest.mark.django_db(transaction=True)
def test_double_submit_with_same_key_creates_one_order():
    from apps.accounts.models import User
    from apps.commerce import inventory
    from apps.commerce.models import Product

    product = Product.objects.create(name="Dbl", slug="dbl", status="published")
    variant = ProductVariant.objects.create(product=product, sku="DBL-1", price=Decimal("100"), is_default=True)
    inventory.apply_movement(variant.pk, 5, "receipt", reason="seed")
    user = User.objects.create_user("dbl@example.test", "S3cure-pass-phrase")

    def worker(_):
        try:
            order, replayed = services.create_order(
                user, items=[{"product_id": product.pk, "variant_id": None, "quantity": 2}],
                customer={"name": "A", "email": "a@b.co", "phone": "9800000000"},
                address={"address_line": "x", "city": "y", "district": "z"}, payment_method="qr_payment", idempotency_key="dbl-key")
            return str(order.pk)
        finally:
            connection.close()

    with ThreadPoolExecutor(2) as pool:
        ids = list(pool.map(worker, range(2)))
    variant.refresh_from_db()
    assert len(set(ids)) == 1 and Order.objects.count() == 1 and variant.stock_on_hand == 3
