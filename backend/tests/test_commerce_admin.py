import pytest

from apps.audit.models import AuditLog
from apps.commerce.models import Product, ProductVariant, StockMovement


@pytest.mark.django_db
def test_admin_commerce_api_requires_shop_roles(client, student, instructor, manager, customer, shop_manager, admin_user,
                                                product_and_variant):
    paths = ["products", "variants", "orders", "categories", "coupons", "stock-movements"]
    for user, expected in ((None, 401), (student, 403), (customer, 403), (instructor, 403), (manager, 403)):
        client.force_authenticate(user)
        for path in paths:
            assert client.get(f"/api/v1/admin/{path}/").status_code == expected, (user, path)
    for user in (shop_manager, admin_user):
        client.force_authenticate(user)
        assert client.get("/api/v1/admin/products/").status_code == 200
    client.force_authenticate(shop_manager)
    assert client.get("/api/v1/admin/students/").status_code == 403  # no academy data for shop staff


@pytest.mark.django_db
def test_product_creation_needs_a_variant_and_records_initial_stock(client, shop_manager):
    client.force_authenticate(shop_manager)
    r = client.post("/api/v1/admin/products/", {"name": "Servo", "slug": "servo"}, format="json")
    assert r.status_code == 400 and "variants" in r.json()["errors"]
    r = client.post("/api/v1/admin/products/", {
        "name": "Servo", "slug": "servo", "status": "published",
        "variants": [{"sku": "SERVO-1", "price": "250.00", "initial_stock": 12}]}, format="json")
    assert r.status_code == 201
    variant = ProductVariant.objects.get(sku="SERVO-1")
    assert variant.is_default and variant.stock_on_hand == 12
    assert StockMovement.objects.filter(variant=variant, kind="receipt", delta=12, balance_after=12).exists()
    assert r.json()["variants"][0]["stock_on_hand"] == 12
    dup = client.post("/api/v1/admin/products/", {"name": "X", "slug": "x", "variants": [
        {"sku": "A", "price": "1"}, {"sku": "A", "price": "2"}]}, format="json")
    assert dup.status_code == 400


@pytest.mark.django_db
def test_stock_cannot_be_edited_directly_only_via_ledger(client, shop_manager, product_and_variant):
    p, v = product_and_variant
    client.force_authenticate(shop_manager)
    client.patch(f"/api/v1/admin/variants/{v.pk}/", {"stock_on_hand": 9999, "price": "700.00"}, format="json")
    v.refresh_from_db()
    assert v.stock_on_hand == 10 and str(v.price) == "700.00"
    assert AuditLog.objects.filter(action="variant.price_changed", target_id=str(v.pk)).exists()

    r = client.post(f"/api/v1/admin/variants/{v.pk}/stock-adjustments/", {"delta": -3, "reason": "Damaged"}, format="json")
    assert r.status_code == 201 and r.json()["balance_after"] == 7 and r.json()["kind"] == "adjustment"
    assert client.post(f"/api/v1/admin/variants/{v.pk}/stock-adjustments/", {"delta": -50, "reason": "Typo"}, format="json").json()["code"] == "insufficient_stock"
    assert client.post(f"/api/v1/admin/variants/{v.pk}/stock-adjustments/", {"delta": 5}, format="json").status_code == 400  # reason required
    assert client.post(f"/api/v1/admin/variants/{v.pk}/stock-adjustments/", {"delta": 0, "reason": "x"}, format="json").status_code == 400
    v.refresh_from_db()
    assert v.stock_on_hand == 7
    assert sum(m.delta for m in StockMovement.objects.filter(variant=v)) == v.stock_on_hand  # ledger == balance
    assert client.get(f"/api/v1/admin/stock-movements/?variant={v.pk}").json()["count"] == 2


@pytest.mark.django_db
def test_ledger_entries_are_immutable(product_and_variant):
    p, v = product_and_variant
    m = StockMovement.objects.first()
    m.reason = "tampered"
    with pytest.raises(PermissionError):
        m.save()
    with pytest.raises(PermissionError):
        m.delete()


@pytest.mark.django_db
def test_products_and_coupons_cannot_be_hard_deleted(client, shop_manager, product_and_variant):
    p, v = product_and_variant
    client.force_authenticate(shop_manager)
    assert client.delete(f"/api/v1/admin/products/{p.pk}/").status_code == 405
    assert client.delete("/api/v1/admin/coupons/1/").status_code == 405
    assert client.patch(f"/api/v1/admin/products/{p.pk}/", {"status": "archived"}, format="json").status_code == 200
    assert Product.objects.get(pk=p.pk).status == "archived"


@pytest.mark.django_db
def test_second_variant_and_default_switch(client, shop_manager, product_and_variant):
    p, v = product_and_variant
    client.force_authenticate(shop_manager)
    r = client.post(f"/api/v1/admin/products/{p.pk}/variants/", {"sku": "ESP-RED", "label": "Red", "price": "700", "initial_stock": 4}, format="json")
    assert r.status_code == 201 and r.json()["is_default"] is False and r.json()["stock_on_hand"] == 4
    r = client.patch(f"/api/v1/admin/variants/{r.json()['id']}/", {"is_default": True}, format="json")
    assert r.status_code == 200
    assert ProductVariant.objects.filter(product=p, is_default=True).count() == 1
    assert ProductVariant.objects.get(sku="ESP-RED").is_default


@pytest.mark.django_db
def test_coupon_validation_and_category_cycles(client, shop_manager):
    client.force_authenticate(shop_manager)
    assert client.post("/api/v1/admin/coupons/", {"code": "big", "kind": "percent", "value": "150"}, format="json").status_code == 400
    r = client.post("/api/v1/admin/coupons/", {"code": "big", "kind": "percent", "value": "15"}, format="json")
    assert r.status_code == 201 and r.json()["code"] == "BIG"
    a = client.post("/api/v1/admin/categories/", {"name": "A", "slug": "a"}, format="json").json()
    b = client.post("/api/v1/admin/categories/", {"name": "B", "slug": "b", "parent_id": a["id"]}, format="json").json()
    assert client.patch(f"/api/v1/admin/categories/{a['id']}/", {"parent_id": b["id"]}, format="json").status_code == 400


@pytest.mark.django_db
def test_order_list_filters_and_search(client, shop_manager, place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    place_order(customer, order_body((p, 1, None)))
    client.force_authenticate(shop_manager)
    assert client.get("/api/v1/admin/orders/?status=pending").json()["count"] == 1
    assert client.get("/api/v1/admin/orders/?payment_status=paid").json()["count"] == 0
    assert client.get("/api/v1/admin/orders/?search=buyer@example.test").json()["count"] == 1
    detail = client.get(f"/api/v1/admin/orders/{client.get('/api/v1/admin/orders/').json()['results'][0]['id']}/").json()
    assert detail["customer"]["phone"] == "9800000000" and detail["payment"]["has_proof"] is False


@pytest.mark.django_db
def test_django_admin_access_for_shop_manager(client, shop_manager, customer):
    client.force_login(shop_manager)
    assert client.get("/admin/commerce/product/").status_code == 200
    assert client.get("/admin/commerce/order/").status_code == 200
    assert client.get("/admin/academy/studentprofile/").status_code == 403
    assert client.get("/admin/commerce/order/add/").status_code == 403
    client.force_login(customer)
    assert client.get("/admin/commerce/order/").status_code == 302
