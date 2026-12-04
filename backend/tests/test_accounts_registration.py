import pytest
from django.core import mail

PW = "Correct-horse-battery-9"


@pytest.mark.django_db
def test_register_creates_customer_and_logs_in(client):
    r = client.post("/api/v1/auth/register/", {"email": "New@Example.test", "name": "New Customer", "password": PW}, format="json")
    assert r.status_code == 201 and r.json()["roles"] == ["customer"] and r.json()["email"] == "new@example.test"
    assert client.get("/api/v1/auth/me/").status_code == 200


@pytest.mark.django_db
def test_register_rejects_duplicates_and_weak_passwords(client, student, settings):
    settings.AUTH_PASSWORD_VALIDATORS = [{"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator", "OPTIONS": {"min_length": 10}}]
    dup = client.post("/api/v1/auth/register/", {"email": student.email.upper(), "name": "x", "password": PW}, format="json")
    assert dup.status_code == 400 and "email" in dup.json()["errors"]
    weak = client.post("/api/v1/auth/register/", {"email": "weak@example.test", "name": "x", "password": "short"}, format="json")
    assert weak.status_code == 400 and "password" in weak.json()["errors"]


@pytest.mark.django_db
def test_register_cannot_choose_roles(client):
    r = client.post("/api/v1/auth/register/", {"email": "evil@example.test", "name": "x", "password": PW, "roles": ["super_admin"], "is_staff": True}, format="json")
    assert r.status_code == 201 and r.json()["roles"] == ["customer"]


@pytest.mark.django_db
def test_password_reset_does_not_reveal_accounts_and_works(client, student):
    unknown = client.post("/api/v1/auth/password-reset/", {"email": "ghost@example.test"}, format="json")
    assert unknown.status_code == 204 and len(mail.outbox) == 0
    known = client.post("/api/v1/auth/password-reset/", {"email": student.email}, format="json")
    assert known.status_code == 204 and len(mail.outbox) == 1
    link = [line for line in mail.outbox[0].body.splitlines() if "reset-password?" in line][0]
    uid = link.split("uid=")[1].split("&")[0]
    token = link.split("token=")[1].strip()
    bad = client.post("/api/v1/auth/password-reset/confirm/", {"uid": uid, "token": "bad", "new_password": PW}, format="json")
    assert bad.status_code == 400 and bad.json()["code"] == "invalid_token"
    ok = client.post("/api/v1/auth/password-reset/confirm/", {"uid": uid, "token": token, "new_password": PW}, format="json")
    assert ok.status_code == 204
    assert client.post("/api/v1/auth/login/", {"email": student.email, "password": PW}, format="json").status_code == 200
    reuse = client.post("/api/v1/auth/password-reset/confirm/", {"uid": uid, "token": token, "new_password": PW + "x"}, format="json")
    assert reuse.status_code == 400  # a token works once


@pytest.mark.django_db
def test_change_password(client, student):
    client.force_authenticate(student)
    assert client.post("/api/v1/auth/change-password/", {"old_password": "wrong", "new_password": PW}, format="json").status_code == 400
    assert client.post("/api/v1/auth/change-password/", {"old_password": "S3cure-pass-phrase", "new_password": PW}, format="json").status_code == 204
    student.refresh_from_db()
    assert student.check_password(PW)
