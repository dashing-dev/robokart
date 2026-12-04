import pytest

PASSWORD = "S3cure-pass-phrase"


@pytest.mark.django_db
def test_login_me_logout_flow(client, student):
    r = client.post("/api/v1/auth/login/", {"email": "Student@Example.test", "password": PASSWORD}, format="json")
    assert r.status_code == 200
    assert r.json()["roles"] == ["student"]
    assert set(r.json().keys()) == {"id", "email", "name", "roles", "permissions", "email_verified"}
    assert isinstance(r.json()["id"], str)

    assert client.get("/api/v1/auth/me/").status_code == 200
    assert client.post("/api/v1/auth/logout/").status_code == 204
    assert client.get("/api/v1/auth/me/").status_code == 401


@pytest.mark.django_db
def test_wrong_password_and_unknown_email_look_identical(client, student):
    bad_pw = client.post("/api/v1/auth/login/", {"email": student.email, "password": "nope-nope-nope"}, format="json")
    unknown = client.post("/api/v1/auth/login/", {"email": "ghost@example.test", "password": "nope-nope-nope"}, format="json")
    assert bad_pw.status_code == unknown.status_code == 400
    assert bad_pw.json() == unknown.json()
    assert bad_pw.json()["code"] == "invalid_credentials"


@pytest.mark.django_db
def test_inactive_user_cannot_login(client, make_user):
    make_user("off@example.test", is_active=False)
    r = client.post("/api/v1/auth/login/", {"email": "off@example.test", "password": PASSWORD}, format="json")
    assert r.status_code == 400 and r.json()["code"] == "invalid_credentials"


@pytest.mark.django_db
def test_login_requires_csrf_token(csrf_client, student):
    r = csrf_client.post("/api/v1/auth/login/", {"email": student.email, "password": PASSWORD}, format="json")
    assert r.status_code == 403 and r.json()["code"] == "csrf_failed"

    token = csrf_client.get("/api/v1/auth/csrf/").json()["csrf_token"]
    r = csrf_client.post(
        "/api/v1/auth/login/", {"email": student.email, "password": PASSWORD}, format="json", HTTP_X_CSRFTOKEN=token
    )
    assert r.status_code == 200


@pytest.mark.django_db
def test_logout_requires_csrf_when_authenticated(csrf_client, student):
    token = csrf_client.get("/api/v1/auth/csrf/").json()["csrf_token"]
    csrf_client.post("/api/v1/auth/login/", {"email": student.email, "password": PASSWORD}, format="json", HTTP_X_CSRFTOKEN=token)
    r = csrf_client.post("/api/v1/auth/logout/")
    assert r.status_code == 403 and r.json()["code"] == "csrf_failed"


@pytest.mark.django_db
def test_login_is_throttled(client, student, settings):
    from django.core.cache import cache

    cache.clear()
    codes = [
        client.post("/api/v1/auth/login/", {"email": student.email, "password": "wrong-wrong-1"}, format="json").status_code
        for _ in range(12)
    ]
    assert 429 in codes
    assert client.post("/api/v1/auth/login/", {"email": student.email, "password": "x"}, format="json").json()["code"] == "throttled"
    cache.clear()
