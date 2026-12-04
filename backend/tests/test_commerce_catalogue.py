import pytest

from apps.commerce.models import Category, ProductVariant


@pytest.mark.django_db
def test_only_published_products_with_active_variant_are_public(client, make_product):
    make_product("Live One")
    make_product("Draft One", status="draft")
    make_product("Archived One", status="archived")
    p, v = make_product("No Active Variant")
    v.is_active = False
    v.save()
    body = client.get("/api/v1/products/").json()
    assert [x["slug"] for x in body["results"]] == ["live-one"]
    assert client.get("/api/v1/products/draft-one/").status_code == 404


@pytest.mark.django_db
def test_product_shape_money_strings_and_no_internal_fields(client, make_product):
    make_product("ESP32 Board", price="650", stock=3, sku="RB-ESP32-001")
    item = client.get("/api/v1/products/esp32-board/").json()
    assert item["sku"] == "RB-ESP32-001" and item["price"] == "650.00" and item["currency"] == "NPR"
    assert item["stock_status"] == "low_stock" and item["available_quantity"] == 3
    assert item["variants"][0]["price"] == "650.00" and isinstance(item["id"], str)
    text = str(item)
    assert "stock_on_hand" not in text and "is_demo" not in text and "low_stock_threshold" not in text


@pytest.mark.django_db
def test_public_stock_is_capped_and_out_of_stock_is_listed(client, make_product):
    make_product("Plenty", stock=500)
    make_product("Gone", stock=0)
    assert client.get("/api/v1/products/plenty/").json()["available_quantity"] == 20
    gone = client.get("/api/v1/products/gone/").json()
    assert gone["stock_status"] == "out_of_stock" and gone["available_quantity"] == 0


@pytest.mark.django_db
def test_filters_search_and_ordering(client, make_product):
    parent = Category.objects.create(name="Boards", slug="boards")
    child = Category.objects.create(name="ESP", slug="esp", parent=parent)
    make_product("Cheap Sensor", price="100", category=parent, stock=0)
    make_product("Pricey Board", price="900", category=child)
    make_product("Mid Motor", price="400")
    slugs = lambda q: [x["slug"] for x in client.get(f"/api/v1/products/{q}").json()["results"]]  # noqa: E731
    assert set(slugs("?category=boards")) == {"cheap-sensor", "pricey-board"}  # includes subcategories
    assert slugs("?category=esp") == ["pricey-board"]
    assert slugs("?category=nope") == []
    assert set(slugs("?in_stock=true")) == {"mid-motor", "pricey-board"}
    assert slugs("?in_stock=false") == ["cheap-sensor"]
    assert set(slugs("?min_price=300&max_price=500")) == {"mid-motor"}
    assert slugs("?ordering=price") == ["cheap-sensor", "mid-motor", "pricey-board"]
    assert slugs("?ordering=-price")[0] == "pricey-board"
    assert slugs("?search=motor") == ["mid-motor"]


@pytest.mark.django_db
def test_category_tree_hides_inactive(client):
    root = Category.objects.create(name="Root", slug="root")
    Category.objects.create(name="Kid", slug="kid", parent=root)
    Category.objects.create(name="Hidden", slug="hidden", parent=root, is_active=False)
    tree = client.get("/api/v1/categories/").json()
    assert [c["slug"] for c in tree] == ["root"] and [k["slug"] for k in tree[0]["children"]] == ["kid"]


@pytest.mark.django_db
def test_catalogue_is_read_only_and_payment_methods(client):
    assert client.post("/api/v1/products/", {}, format="json").status_code in (401, 403, 405)
    assert client.get("/api/v1/payment-methods/").json() == [
        {"code": "qr_payment", "label": "QR payment (screenshot)"}, {"code": "bank_transfer", "label": "Bank transfer"}]
