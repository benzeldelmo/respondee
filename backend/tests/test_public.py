import pytest

from app.store import Response
from conftest import make_study, signup

KEYS = {"id", "token", "title", "abstract", "category", "deadline", "reward", "required_respondents",
        "answered_count", "est_minutes", "criteria", "status", "full", "community", "community_name",
        "author", "caption"}


def test_invite_no_auth(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"], caption="Help!")
    r = client.get(f"/api/public/invites/{s.invite_token}")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == KEYS
    assert "questions" not in body and body["community_name"] == "BatStateU"
    assert body["author"]["name"] == "Res" and body["full"] is False and body["status"] == "open"


def test_invite_tokens_are_random(client):
    res = signup(client, "Res")
    a, b = make_study(client, res["id"]), make_study(client, res["id"])
    assert a.invite_token != b.invite_token and len(a.invite_token) >= 12


def test_invite_by_id_404(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    assert client.get(f"/api/public/invites/{s.id}").status_code == 404
    assert client.get("/api/public/invites/nope").status_code == 404


def test_invite_closed_or_full(client):
    res = signup(client, "Res")
    closed = make_study(client, res["id"], status="closed")
    full = make_study(client, res["id"], required_respondents=1)
    client.app.state.store.responses["x"] = Response("x", full.id, "u9", {}, 50, [], "valid")
    assert client.get(f"/api/public/invites/{closed.invite_token}").json()["status"] == "closed"
    assert client.get(f"/api/public/invites/{full.invite_token}").json()["full"] is True


def test_published_study_has_token(client):
    from test_publish import study_body
    from conftest import h
    u = signup(client)
    s = client.post("/api/studies", json=study_body(), headers=h(u)).json()
    assert s["invite_token"]


GOOD = {"name": "Ana", "email": "ana@example.com", "topic": "Privacy request", "message": "Please delete my data."}


def test_contact_ok(client):
    assert client.post("/api/contact", json=GOOD).json() == {"ok": True}
    assert len(client.app.state.store.contacts) == 1


@pytest.mark.parametrize("patch", [
    {"email": "not-an-email"}, {"message": "too short"}, {"message": "x" * 2001}, {"topic": "Spam"}, {"name": ""},
])
def test_contact_validation(client, patch):
    assert client.post("/api/contact", json={**GOOD, **patch}).status_code == 422


def test_contact_accepts_pilot_request(client):
    body = {**GOOD, "topic": "University pilot", "message": "Our college would like a pilot."}
    assert client.post("/api/contact", json=body).json() == {"ok": True}
