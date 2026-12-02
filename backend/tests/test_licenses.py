from datetime import date, timedelta

from app import universities
from conftest import h, signup
from test_admin import A, boss

NEXT_YEAR = (date.today() + timedelta(days=365)).isoformat()
BSU_EMAIL = "x@g.batstate-u.edu.ph"


def official(client):
    return client.post("/api/universities/lookup", json={"email": BSU_EMAIL}).json()["official"]


def test_no_license_is_none(client):
    assert universities.license_of(client.app.state.store, "up.edu.ph") is None


def test_active_and_expired(client):
    store = client.app.state.store
    store.licenses["up.edu.ph"] = {"tier": "campus", "until": (date.today() + timedelta(days=1)).isoformat()}
    assert universities.license_of(store, "up.edu.ph")["active"] is True
    store.licenses["up.edu.ph"]["until"] = (date.today() - timedelta(days=2)).isoformat()
    assert universities.license_of(store, "up.edu.ph")["active"] is False


def test_admin_sets_and_removes_license(client):
    admin = boss(client)
    assert official(client) is False
    r = A(client, "put", "/universities/batstate-u.edu.ph/license", admin, {"tier": "university", "until": NEXT_YEAR})
    assert r.status_code == 200 and r.json()["license"]["tier"] == "university"
    assert official(client) is True
    assert A(client, "delete", "/universities/batstate-u.edu.ph/license", admin).status_code == 200
    assert official(client) is False
    log = A(client, "get", "/audit", admin).json()
    assert [e["action"] for e in log][:2] == ["remove_license", "set_license"]


def test_license_unknown_domain_404(client):
    admin = boss(client)
    r = A(client, "put", "/universities/dlsu.edu.ph/license", admin, {"tier": "campus", "until": NEXT_YEAR})
    assert r.status_code == 404 and "dlsu.edu.ph" not in client.app.state.store.licenses


def test_bad_tier_422(client):
    admin = boss(client)
    r = A(client, "put", "/universities/batstate-u.edu.ph/license", admin, {"tier": "gold", "until": NEXT_YEAR})
    assert r.status_code == 422


def test_non_admin_403(client):
    ana = signup(client, "Ana")
    r = client.put("/api/admin/universities/batstate-u.edu.ph/license", json={"tier": "campus", "until": NEXT_YEAR}, headers=h(ana))
    assert r.status_code == 403


def test_me_shows_official_university(client):
    ana = signup(client, "Ana")
    assert client.get("/api/me", headers=h(ana)).json()["university"]["official"] is False
    client.app.state.store.licenses["batstate-u.edu.ph"] = {"tier": "pilot", "until": NEXT_YEAR}
    assert client.get("/api/me", headers=h(ana)).json()["university"]["official"] is True
