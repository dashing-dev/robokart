import pytest


@pytest.mark.django_db
def test_not_found_uses_standard_error_shape(client):
    r = client.get("/api/v1/programs/does-not-exist/")
    assert r.status_code == 404
    assert r.json()["code"] == "not_found"
    assert "detail" in r.json()


@pytest.mark.django_db
def test_unauthenticated_is_401_with_code(client):
    r = client.get("/api/v1/auth/me/")
    assert r.status_code == 401
    assert r.json()["code"] == "not_authenticated"


@pytest.mark.django_db
def test_validation_error_shape(client):
    r = client.post("/api/v1/auth/login/", {"email": "not-an-email"}, format="json")
    body = r.json()
    assert r.status_code == 400
    assert body["code"] == "validation_error"
    assert "email" in body["errors"] and "password" in body["errors"]


def test_health_and_version_header(client):
    r = client.get("/api/v1/health/")
    assert r.status_code == 200 and r.json() == {"status": "ok"}
    assert r["X-API-Version"] == "1"
