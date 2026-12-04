import pytest
from rest_framework.test import APIClient

from apps.accounts.constants import ADMIN, STUDENT
from apps.accounts.models import User
from apps.accounts.services import assign_role


@pytest.fixture(autouse=True)
def _clear_throttle_cache():
    from django.core.cache import cache

    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def csrf_client():
    """Client that enforces CSRF like a real browser."""
    return APIClient(enforce_csrf_checks=True)


@pytest.fixture
def make_user(db):
    def _make(email="user@example.test", password="S3cure-pass-phrase", roles=(), **extra):
        user = User.objects.create_user(email=email, password=password, **extra)
        for role in roles:
            assign_role(user, role)
        user.refresh_from_db()
        return user

    return _make


@pytest.fixture
def student(make_user):
    return make_user("student@example.test", roles=[STUDENT])


@pytest.fixture
def admin_user(make_user):
    return make_user("admin@example.test", roles=[ADMIN])


# --- academy fixtures -------------------------------------------------------------------------
from datetime import date  # noqa: E402

from apps.academy.models import Batch, Enrollment, Program, StudentProfile  # noqa: E402
from apps.accounts.constants import ACADEMY_MANAGER, INSTRUCTOR  # noqa: E402
from apps.academy import services as academy_services  # noqa: E402


@pytest.fixture
def program(db):
    return Program.objects.create(title="Robotics", slug="robotics", summary="s", status="published")


@pytest.fixture
def batch(program):
    return Batch.objects.create(
        program=program, name="Batch A", start_date=date(2026, 11, 1), end_date=date(2026, 12, 31),
        capacity=2, status="running",
    )


@pytest.fixture
def other_batch(program):
    return Batch.objects.create(program=program, name="Batch B", start_date=date(2026, 11, 1), status="running")


@pytest.fixture
def manager(make_user):
    return make_user("manager@example.test", roles=[ACADEMY_MANAGER])


@pytest.fixture
def instructor(make_user):
    return make_user("instructor@example.test", roles=[INSTRUCTOR], name="Ms Instructor")


@pytest.fixture
def make_student(db):
    def _make(name="Student One", user=None, **kw):
        return StudentProfile.objects.create(full_name=name, user=user, **kw)

    return _make


@pytest.fixture
def active_enrollment(make_student, program, batch):
    def _make(name="Student One", user=None, batch_=None):
        student = make_student(name, user=user)
        e = academy_services.enroll_student(student, program, batch=batch_ or batch, status=Enrollment.Status.PENDING)
        return academy_services.change_enrollment_status(e, Enrollment.Status.ACTIVE)

    return _make


# --- certificate / staff fixtures -------------------------------------------------------------------
from apps.academy import services as _acad  # noqa: E402
from apps.certificates import services as cert_services  # noqa: E402
from apps.employees.models import StaffProfile  # noqa: E402


@pytest.fixture
def completed_enrollment(make_student, program, batch):
    def _make(name="Alice Student", **student_kw):
        student = make_student(name, **student_kw)
        e = _acad.enroll_student(student, program, batch=batch)
        e = _acad.change_enrollment_status(e, Enrollment.Status.ACTIVE)
        return _acad.complete_enrollment(e, grade="A", remarks="secret remark")

    return _make


@pytest.fixture
def certificate(completed_enrollment):
    return cert_services.issue_certificate(completed_enrollment(phone="9800000000", email="alice@example.test"))


@pytest.fixture
def staff_member(db):
    return StaffProfile.objects.create(
        full_name="Sam Staff", designation="Instructor", work_email="sam.private@example.test",
        phone="9877777777", internal_notes="SECRET HR NOTE",
    )


@pytest.fixture
def admin_client(client, admin_user):
    client.force_authenticate(admin_user)
    return client


# --- commerce fixtures --------------------------------------------------------------------------------
import io  # noqa: E402
from decimal import Decimal  # noqa: E402

from django.core.files.uploadedfile import SimpleUploadedFile  # noqa: E402

from apps.accounts.constants import CUSTOMER, SHOP_MANAGER  # noqa: E402
from apps.commerce import inventory  # noqa: E402
from apps.commerce.models import Category, Product, ProductVariant, StockMovement  # noqa: E402


@pytest.fixture
def customer(make_user):
    return make_user("buyer@example.test", roles=[CUSTOMER], name="Buyer One")


@pytest.fixture
def customer2(make_user):
    return make_user("buyer2@example.test", roles=[CUSTOMER], name="Buyer Two")


@pytest.fixture
def shop_manager(make_user):
    return make_user("shop@example.test", roles=[SHOP_MANAGER])


@pytest.fixture
def make_product(db):
    def _make(name="ESP32 Board", price="650.00", stock=10, sku=None, status="published", category=None, threshold=5):
        slug = name.lower().replace(" ", "-")
        product = Product.objects.create(name=name, slug=slug, status=status, category=category)
        variant = ProductVariant.objects.create(
            product=product, sku=sku or f"SKU-{slug}".upper(), price=Decimal(price), is_default=True, low_stock_threshold=threshold)
        if stock:
            inventory.apply_movement(variant.pk, stock, StockMovement.Kind.RECEIPT, reason="seed")
            variant.refresh_from_db()
        return product, variant

    return _make


@pytest.fixture
def product_and_variant(make_product):
    return make_product()


def png_bytes():
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (8, 8), "white").save(buf, "PNG")
    return buf.getvalue()


@pytest.fixture
def png_upload():
    return lambda name="proof.png": SimpleUploadedFile(name, png_bytes(), content_type="image/png")


ORDER_BODY = {
    "customer": {"name": "Buyer One", "email": "buyer@example.test", "phone": "9800000000"},
    "delivery_address": {"address_line": "Imadol-6", "city": "Lalitpur", "district": "Lalitpur", "province": "Bagmati"},
    "payment_method": "qr_payment",
}


@pytest.fixture
def order_body():
    def _body(*lines, **extra):
        return {**ORDER_BODY, "items": [{"product_id": p.pk, "quantity": q, **({"variant_id": v} if v else {})} for p, q, v in lines], **extra}

    return _body


@pytest.fixture
def place_order(client):
    import uuid

    def _place(user, body, key=None):
        client.force_authenticate(user)
        return client.post("/api/v1/orders/", body, format="json", HTTP_IDEMPOTENCY_KEY=key or str(uuid.uuid4()))

    return _place
