import pytest
from fastapi.testclient import TestClient

from app import auth
from app.main import create_app

CLAIMS = {"email": "ana@g.batstate-u.edu.ph", "email_verified": True, "name": "Ana Cruz"}


@pytest.fixture
def stub(monkeypatch):
    claims = {"value": dict(CLAIMS)}

    def fake(credential):
        if credential == "bad":
            raise ValueError("invalid")
        return claims["value"]

    monkeypatch.setattr(auth, "verify_google", fake)
    return claims


def login(client, cred="good"):
    return client.post("/api/auth/google", json={"credential": cred})


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_google_login_creates_user(client, stub):
    r = login(client)
    assert r.status_code == 200
    body = r.json()
    assert body["token"] and body["user"]["community"] == "batstate-u.edu.ph"
    assert body["user"]["name"] == "Ana Cruz" and body["user"]["balance"] == 0


def test_google_login_existing_user_same_id(client, stub):
    a = login(client).json()
    b = login(client).json()
    assert a["user"]["id"] == b["user"]["id"] and a["token"] != b["token"]


def test_google_unverified_400(client, stub):
    stub["value"] = {**CLAIMS, "email_verified": False}
    assert login(client).status_code == 400


def test_google_bad_token_401(client, stub):
    assert login(client, "bad").status_code == 401


def test_google_unrecognized_university_403(client, stub):
    stub["value"] = {**CLAIMS, "email": "bea@dlsu.edu.ph"}
    r = login(client)
    assert r.status_code == 403 and "isn't on Respondee yet" in r.json()["detail"]


def test_bearer_session_works(client, stub):
    token = login(client).json()["token"]
    assert client.get("/api/me", headers=bearer(token)).json()["name"] == "Ana Cruz"


def test_logout_kills_session(client, stub):
    token = login(client).json()["token"]
    assert client.post("/api/auth/logout", headers=bearer(token)).json() == {"ok": True}
    assert client.get("/api/me", headers=bearer(token)).status_code == 401


def test_dev_signup_returns_token(client):
    r = client.post("/api/signup", json={"email": "x@g.batstate-u.edu.ph", "name": "X"})
    token = r.json()["token"]
    assert client.get("/api/me", headers=bearer(token)).status_code == 200


def test_dev_auth_off_blocks_header_and_signup(monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid.apps.googleusercontent.com")
    monkeypatch.delenv("RESPONDEE_DEV_AUTH", raising=False)
    c = TestClient(create_app(seed=True))
    assert c.get("/api/me", headers={"X-User-Id": "demo-researcher"}).status_code == 401
    assert c.post("/api/signup", json={"email": "x@g.batstate-u.edu.ph", "name": "X"}).status_code == 404


def test_auth_config(client, monkeypatch):
    assert client.get("/api/auth/config").json() == {"google_client_id": None, "dev_auth": True}
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "cid")
    assert client.get("/api/auth/config").json() == {"google_client_id": "cid", "dev_auth": True}


def test_demo_password_lets_seeded_accounts_log_in(monkeypatch):
    monkeypatch.setenv("RESPONDEE_DEMO_PASSWORD", "demo-pass-123")
    client = TestClient(create_app())
    for email in ("researcher@g.batstate-u.edu.ph", "admin@g.batstate-u.edu.ph"):
        r = client.post("/api/auth/login", json={"email": email, "password": "demo-pass-123"})
        assert r.status_code == 200, r.text
    assert client.post("/api/auth/login", json={"email": "admin@g.batstate-u.edu.ph",
                                                "password": "wrong"}).status_code == 401


def test_seeded_accounts_have_no_password_without_env(monkeypatch):
    monkeypatch.delenv("RESPONDEE_DEMO_PASSWORD", raising=False)
    client = TestClient(create_app())
    r = client.post("/api/auth/login", json={"email": "admin@g.batstate-u.edu.ph", "password": "anything"})
    assert r.status_code == 401
