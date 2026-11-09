from conftest import DEFAULT_PROFILE, h, signup


def test_signup_rejects_other_domain(client):
    r = client.post("/api/signup", json={"email": "ana@gmail.com", "name": "Ana"})
    assert r.status_code == 400


def test_signup_grants_15(client):
    r = client.post("/api/signup", json={"email": "ana@G.BATSTATE-U.EDU.PH", "name": "Ana"})
    assert r.status_code == 200
    assert r.json()["balance"] == 15


def test_existing_email_logs_in(client):
    body = {"email": "ana@g.batstate-u.edu.ph", "name": "Ana"}
    first = client.post("/api/signup", json=body).json()
    again = client.post("/api/signup", json={**body, "email": "ANA@g.batstate-u.edu.ph"})
    assert again.status_code == 200
    assert again.json()["id"] == first["id"] and again.json()["balance"] == 15
    assert len(client.app.state.store.users) == 1


def test_profile_grants_5_once(client):
    u = signup(client)  # profile set once inside
    client.put("/api/me/profile", json=DEFAULT_PROFILE, headers=h(u))
    assert client.get("/api/me", headers=h(u)).json()["balance"] == 20


def test_wallet_lists_txns(client):
    u = signup(client)
    txns = client.get("/api/wallet", headers=h(u)).json()["transactions"]
    assert [t["kind"] for t in txns] == ["profile", "welcome"]


def test_unknown_user_401(client):
    assert client.get("/api/me", headers={"X-User-Id": "nope"}).status_code == 401
