from app import ai
from conftest import h, make_study, signup


def boom(*a, **k):
    raise AssertionError("live AI was called")


def test_parse_returns_demo(client, monkeypatch):
    monkeypatch.delenv("RESPONDEE_LIVE_AI", raising=False)
    monkeypatch.setattr(ai, "parse_eligibility", boom)
    user = signup(client, name="Ana")
    r = client.post("/api/eligibility/parse", json={"text": "IT students 18-25"}, headers=h(user))
    assert r.status_code == 200 and r.json()["demo"] is True


def test_import_returns_demo(client, monkeypatch):
    monkeypatch.delenv("RESPONDEE_LIVE_AI", raising=False)
    monkeypatch.setattr(ai, "questions_from_document", boom)
    user = signup(client, name="Ana")
    r = client.post("/api/ai/import-questions", data={"text": "1. Do you study at night?"}, headers=h(user))
    assert r.status_code == 200 and r.json()["demo"] is True
    assert len(r.json()["questions"]) >= 1


def test_insights_demo_charges_tokens(client, monkeypatch):
    monkeypatch.delenv("RESPONDEE_LIVE_AI", raising=False)
    monkeypatch.setattr(ai, "summarize", boom)
    owner = signup(client, name="Ana")
    study = make_study(client, owner["id"])
    before = client.app.state.store.users[owner["id"]].balance
    r = client.post(f"/api/studies/{study.id}/insights", headers=h(owner))
    assert r.status_code == 200 and r.json()["demo"] is True
    assert client.app.state.store.users[owner["id"]].balance == before - 3  # designated AI feature costs tokens
    assert study.insight


def test_live_flag_calls_ai(client, monkeypatch):
    monkeypatch.setenv("RESPONDEE_LIVE_AI", "1")
    monkeypatch.setattr(ai, "parse_eligibility", lambda text: {"courses": ["BS Information Technology"]})
    user = signup(client, name="Ana")
    r = client.post("/api/eligibility/parse", json={"text": "x"}, headers=h(user))
    assert r.status_code == 200 and "demo" not in r.json()
