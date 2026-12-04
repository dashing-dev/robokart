import os
from datetime import timedelta

import pytest
from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.utils import timezone

from apps.commerce import services
from apps.commerce.models import CommerceSettings, Order, PaymentRecord, StockMovement
from apps.common.exceptions import ApiError


@pytest.fixture
def order(place_order, customer, product_and_variant, order_body):
    p, v = product_and_variant
    return Order.objects.get(pk=place_order(customer, order_body((p, 2, None))).json()["id"])


def _url(order, tail=""):
    return f"/api/v1/me/orders/{order.pk}/{tail}"


# ---- Pay now / QR placeholder -------------------------------------------------------------------------
@pytest.mark.django_db
def test_payment_instructions_show_placeholder_until_real_qr_exists(client, customer, order):
    client.force_authenticate(customer)
    body = client.get(_url(order, "payment-instructions/")).json()
    assert body["is_placeholder"] is True and body["qr_image_url"] is None
    assert body["amount"] == "1300.00" and body["reference"] == order.order_number and body["bank_details"] == ""
    assert "Scan" in body["instructions"]


@pytest.mark.django_db
def test_real_qr_url_and_bank_details_when_configured(client, customer, order, png_upload):
    cfg = CommerceSettings.load()
    cfg.payment_qr_image = png_upload("qr.png")
    cfg.bank_transfer_details = "Robokart / ACC 123"
    cfg.save()
    client.force_authenticate(customer)
    body = client.get(_url(order, "payment-instructions/")).json()
    assert body["is_placeholder"] is False and body["qr_image_url"].startswith("http")
    order.payment_method = "bank_transfer"
    order.save()
    body = client.get(_url(order, "payment-instructions/")).json()
    assert body["bank_details"] == "Robokart / ACC 123" and body["qr_image_url"] is None and body["is_placeholder"] is False


@pytest.mark.django_db
def test_payment_instructions_only_for_the_owner_and_unpaid_orders(client, customer, customer2, order):
    client.force_authenticate(customer2)
    assert client.get(_url(order, "payment-instructions/")).status_code == 404
    client.force_authenticate(None)
    assert client.get(_url(order, "payment-instructions/")).status_code == 401
    services.set_payment_status(order, "paid")
    client.force_authenticate(customer)
    r = client.get(_url(order, "payment-instructions/"))
    assert r.status_code == 400 and r.json()["code"] == "payment_not_required"


# ---- screenshots -------------------------------------------------------------------------------------
@pytest.mark.django_db
def test_screenshot_upload_moves_payment_to_pending_verification_privately(client, customer, order, png_upload):
    client.force_authenticate(customer)
    r = client.post(_url(order, "payment-proof/"), {"image": png_upload()}, format="multipart")
    assert r.status_code == 200 and r.json()["payment_status"] == "pending_verification"
    payment = PaymentRecord.objects.get(order=order)
    assert payment.proof_image and os.path.exists(os.path.join(settings.PRIVATE_MEDIA_ROOT, payment.proof_image.name))
    with pytest.raises(ValueError):
        payment.proof_image.url  # no public URL exists
    assert "proof" not in str(r.json()).replace("payment-proof", "")  # no file path leaked to the customer


@pytest.mark.django_db
def test_screenshot_must_be_a_real_image(client, customer, order):
    client.force_authenticate(customer)
    fake = SimpleUploadedFile("proof.png", b"<html>not an image</html>", content_type="image/png")
    assert client.post(_url(order, "payment-proof/"), {"image": fake}, format="multipart").status_code == 400
    svg = SimpleUploadedFile("proof.svg", b"<svg/>", content_type="image/svg+xml")
    assert client.post(_url(order, "payment-proof/"), {"image": svg}, format="multipart").status_code == 400
    assert PaymentRecord.objects.get(order=order).status == "unpaid"


@pytest.mark.django_db
def test_other_users_cannot_upload_for_my_order(client, customer2, order, png_upload):
    client.force_authenticate(customer2)
    assert client.post(_url(order, "payment-proof/"), {"image": png_upload()}, format="multipart").status_code == 404


@pytest.mark.django_db
def test_only_shop_staff_can_view_the_screenshot(client, customer, shop_manager, manager, order, png_upload):
    client.force_authenticate(customer)
    client.post(_url(order, "payment-proof/"), {"image": png_upload()}, format="multipart")
    url = f"/api/v1/admin/orders/{order.pk}/payment-proof/"
    client.force_authenticate(None)
    assert client.get(url).status_code == 401
    for user in (customer, manager):  # customer and an academy manager
        client.force_authenticate(user)
        assert client.get(url).status_code == 403
    client.force_authenticate(shop_manager)
    r = client.get(url)
    assert r.status_code == 200 and r["Content-Type"] == "image/png" and r["Cache-Control"] == "private, no-store"


# ---- payment verification and order flow --------------------------------------------------------------
@pytest.mark.django_db
def test_order_cannot_advance_until_staff_verify_payment(client, shop_manager, order):
    client.force_authenticate(shop_manager)
    r = client.post(f"/api/v1/admin/orders/{order.pk}/transition/", {"status": "confirmed"}, format="json")
    assert r.status_code == 400 and r.json()["code"] == "payment_required"
    r = client.post(f"/api/v1/admin/orders/{order.pk}/payment/", {"status": "paid", "reference": "TXN-1"}, format="json")
    body = r.json()
    assert r.status_code == 200 and body["payment_status"] == "paid" and body["status"] == "confirmed"
    assert body["payment"]["reference"] == "TXN-1" and body["payment"]["verified_by_name"] == shop_manager.email


@pytest.mark.django_db
def test_full_fulfilment_flow_and_shipment_timestamps(client, shop_manager, order):
    services.set_payment_status(order, "paid", actor=shop_manager)
    client.force_authenticate(shop_manager)
    t = lambda s: client.post(f"/api/v1/admin/orders/{order.pk}/transition/", {"status": s}, format="json")  # noqa: E731
    assert t("processing").status_code == 200
    assert client.put(f"/api/v1/admin/orders/{order.pk}/shipment/", {"carrier": "Pathao", "tracking_note": "AB123"}, format="json").status_code == 200
    r = t("shipped")
    assert r.json()["shipment"]["status"] == "shipped" and r.json()["shipment"]["shipped_at"] and r.json()["shipment"]["carrier"] == "Pathao"
    assert t("delivered").json()["shipment"]["delivered_at"]
    assert t("processing").status_code == 400  # no going backwards
    assert t("cancelled").status_code == 400  # delivered orders are returned, not cancelled
    assert t("returned").json()["status"] == "returned"


@pytest.mark.django_db
def test_invalid_transitions_are_rejected(client, shop_manager, order):
    client.force_authenticate(shop_manager)
    for target in ("shipped", "delivered", "returned", "processing"):
        r = client.post(f"/api/v1/admin/orders/{order.pk}/transition/", {"status": target}, format="json")
        assert r.status_code == 400
    assert client.post(f"/api/v1/admin/orders/{order.pk}/transition/", {"status": "bogus"}, format="json").status_code == 400


@pytest.mark.django_db
def test_payment_state_rules(order, shop_manager):
    with pytest.raises(ApiError):
        services.set_payment_status(order, "refunded")  # cannot refund unpaid
    services.set_payment_status(order, "failed")
    services.set_payment_status(order, "paid")
    with pytest.raises(ApiError):
        services.set_payment_status(order, "failed")  # paid can only be refunded
    assert services.set_payment_status(order, "refunded", actor=shop_manager).payment_status == "refunded"


@pytest.mark.django_db
def test_cancelled_order_cannot_be_marked_paid(order):
    services.cancel_order(order)
    with pytest.raises(ApiError):
        services.set_payment_status(order, "paid")


# ---- cancellation and stock release --------------------------------------------------------------------
@pytest.mark.django_db
def test_customer_cancel_releases_stock_once(client, customer, order, product_and_variant):
    p, v = product_and_variant
    v.refresh_from_db()
    assert v.stock_on_hand == 8
    client.force_authenticate(customer)
    r = client.post(_url(order, "cancel/"))
    assert r.status_code == 200 and r.json()["status"] == "cancelled" and r.json()["payment_status"] == "cancelled"
    v.refresh_from_db()
    assert v.stock_on_hand == 10 and StockMovement.objects.filter(variant=v, kind="cancel_release", delta=2).count() == 1
    assert client.post(_url(order, "cancel/")).status_code == 400  # not twice
    v.refresh_from_db()
    assert v.stock_on_hand == 10


@pytest.mark.django_db
def test_paid_orders_cannot_be_cancelled_by_the_customer(client, customer, order):
    services.set_payment_status(order, "paid")
    client.force_authenticate(customer)
    r = client.post(_url(order, "cancel/"))
    assert r.status_code == 400 and r.json()["code"] == "cancel_not_allowed"


@pytest.mark.django_db
def test_staff_cancel_of_paid_order_keeps_payment_status_for_manual_refund(order, product_and_variant):
    services.set_payment_status(order, "paid")
    cancelled = services.cancel_order(order, reason="Out of stock at supplier")
    assert cancelled.status == "cancelled" and cancelled.payment_status == "paid"
    p, v = product_and_variant
    v.refresh_from_db()
    assert v.stock_on_hand == 10


@pytest.mark.django_db
def test_unpaid_orders_expire_and_release_stock(order, product_and_variant, make_user):
    p, v = product_and_variant
    Order.objects.filter(pk=order.pk).update(created_at=timezone.now() - timedelta(hours=49))
    assert services.cancel_unpaid_orders() == 1
    order.refresh_from_db()
    v.refresh_from_db()
    assert order.status == "cancelled" and v.stock_on_hand == 10
    assert services.cancel_unpaid_orders() == 0


@pytest.mark.django_db
def test_recent_and_paid_orders_do_not_expire(order):
    assert services.cancel_unpaid_orders() == 0
    services.set_payment_status(order, "paid")
    Order.objects.filter(pk=order.pk).update(created_at=timezone.now() - timedelta(days=30))
    assert services.cancel_unpaid_orders() == 0
