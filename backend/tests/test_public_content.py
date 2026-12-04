import pytest

from apps.academy.models import Program, ProgramCategory
from apps.content.models import Page, SiteSettings, SiteStat


@pytest.mark.django_db
def test_site_settings_exposes_only_verified_active_stats(client):
    SiteSettings.load()
    SiteStat.objects.create(label="Verified", value="10+", is_verified=True)
    SiteStat.objects.create(label="Unverified", value="99+", is_verified=False)
    SiteStat.objects.create(label="Hidden", value="5+", is_verified=True, is_active=False)
    body = client.get("/api/v1/site/settings/").json()
    assert [s["label"] for s in body["stats"]] == ["Verified"]
    assert set(body) == {"name", "tagline", "phone", "email", "address", "social", "report_contact_email", "policy_pages", "stats"}
    assert set(body["stats"][0]) == {"id", "label", "value", "source_note"}


@pytest.mark.django_db
def test_site_settings_is_singleton():
    a = SiteSettings.load()
    b = SiteSettings.objects.create(name="Other")
    assert a.pk == b.pk == 1 and SiteSettings.objects.count() == 1


@pytest.mark.django_db
def test_only_published_pages_are_public(client):
    Page.objects.create(slug="privacy", title="Privacy", status="published")
    Page.objects.create(slug="secret", title="Draft", status="draft")
    assert client.get("/api/v1/pages/").json()["count"] == 1
    assert client.get("/api/v1/pages/secret/").status_code == 404
    assert client.get("/api/v1/pages/privacy/").status_code == 200


def _program(slug, **kw):
    defaults = dict(title=slug.title(), slug=slug, summary="s", status="published")
    defaults.update(kw)
    return Program.objects.create(**defaults)


@pytest.mark.django_db
def test_programs_list_shape_pagination_and_published_only(client):
    cat = ProgramCategory.objects.create(name="Robotics", slug="robotics")
    _program("robotics-101", category=cat, audience=["Grade 8-10"], delivery_modes=["in_person"], duration="3 months")
    _program("draft-one", status="draft")
    _program("old-one", status="archived")
    body = client.get("/api/v1/programs/").json()
    assert set(body) == {"count", "next", "previous", "results"}
    assert body["count"] == 1
    item = body["results"][0]
    assert item["id"].isdigit() and isinstance(item["id"], str)
    assert item["category"] == {"slug": "robotics", "name": "Robotics"}
    assert item["enrollment_cta"] == "inquiry"
    assert "fee" not in item and "is_demo" not in item and "created_at" not in item
    assert client.get("/api/v1/programs/draft-one/").status_code == 404


@pytest.mark.django_db
def test_program_fee_only_shown_when_set(client):
    from decimal import Decimal

    _program("priced", fee=Decimal("12000"))
    item = client.get("/api/v1/programs/priced/").json()
    assert item["fee"] == "12000.00" and item["currency"] == "NPR"


@pytest.mark.django_db
def test_program_filters_search_and_ordering(client):
    cat = ProgramCategory.objects.create(name="IoT", slug="iot")
    _program("alpha", category=cat, audience=["Grade 3-5"], delivery_modes=["online"])
    _program("beta", audience=["Undergraduate"], delivery_modes=["in_person"], summary="arduino basics")
    assert [p["slug"] for p in client.get("/api/v1/programs/?category=iot").json()["results"]] == ["alpha"]
    assert [p["slug"] for p in client.get("/api/v1/programs/?audience=Undergraduate").json()["results"]] == ["beta"]
    assert [p["slug"] for p in client.get("/api/v1/programs/?delivery_mode=online").json()["results"]] == ["alpha"]
    assert [p["slug"] for p in client.get("/api/v1/programs/?search=arduino").json()["results"]] == ["beta"]
    assert [p["slug"] for p in client.get("/api/v1/programs/?ordering=-title").json()["results"]] == ["beta", "alpha"]


@pytest.mark.django_db
def test_program_json_fields_are_validated():
    from django.core.exceptions import ValidationError

    p = Program(title="x", slug="x", summary="s", delivery_modes=["teleport"])
    with pytest.raises(ValidationError):
        p.full_clean()


@pytest.mark.django_db
def test_public_endpoints_are_read_only(client):
    assert client.post("/api/v1/programs/", {}, format="json").status_code in (403, 405)
    assert client.delete("/api/v1/pages/privacy/").status_code in (403, 404, 405)


@pytest.mark.django_db
def test_openapi_schema_generates(client):
    r = client.get("/api/schema/")
    assert r.status_code == 200
