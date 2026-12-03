import pytest

from app import ai
from conftest import ANY, h, in_days, signup

CRIT = {"courses": ["BS Information Technology"], "year_levels": [3], "age_min": 19, "age_max": 22, "sex": []}


def study_body(**over):
    body = {
        "title": "Social media and study habits",
        "abstract": "A short survey.",
        "category": "Information Technology",
        "deadline": in_days(30),
        "required_respondents": 5,
        "budget": 10,
        "eligibility_text": "3rd-year IT students aged 19-22",
        "criteria": CRIT,
        "caption": "Need 6 more IT folks!",
        "questions": [
            {"type": "mc", "text": "Do you study at night?", "options": ["Yes", "No"]},
            {"type": "likert", "text": "I check social media while studying."},
            {"type": "text", "text": "Anything else?"},
        ],
    }
    body.update(over)
    return body


def test_parse_eligibility_route(client, monkeypatch):
    u = signup(client)
    monkeypatch.setattr(ai, "parse_eligibility", lambda text: CRIT)
    r = client.post("/api/eligibility/parse", json={"text": "3rd-year IT"}, headers=h(u))
    assert r.status_code == 200 and r.json() == CRIT


def test_parse_eligibility_ai_error(client, monkeypatch):
    u = signup(client)

    def boom(text):
        raise ai.AIError("down")

    monkeypatch.setattr(ai, "parse_eligibility", boom)
    r = client.post("/api/eligibility/parse", json={"text": "x"}, headers=h(u))
    assert r.status_code == 502
    assert "manually" in r.json()["detail"]


class _Stub:
    def __init__(self, text):
        self.models = self
        self._text = text

    def generate_content(self, **kw):
        return type("R", (), {"text": self._text})()


def test_parse_eligibility_bad_json(monkeypatch):
    monkeypatch.setattr(ai, "_client", lambda: _Stub("not json"))
    with pytest.raises(ai.AIError):
        ai.parse_eligibility("anything")


def test_parse_eligibility_fills_defaults(monkeypatch):
    monkeypatch.setattr(ai, "_client", lambda: _Stub('{"year_levels": [3], "age_min": 19}'))
    assert ai.parse_eligibility("x") == {**ANY, "year_levels": [3], "age_min": 19}


def test_parse_eligibility_wrong_types(monkeypatch):
    monkeypatch.setattr(ai, "_client", lambda: _Stub('{"year_levels": "third"}'))
    with pytest.raises(ai.AIError):
        ai.parse_eligibility("x")


def test_publish_saves_caption(client):
    u = signup(client, "Mika")
    r = client.post("/api/studies", json=study_body(), headers=h(u))
    assert r.status_code == 200, r.text
    post = r.json()["post"]
    assert post["caption"] == "Need 6 more IT folks!"
    assert post["author"] == {"name": "Mika", "program": "BS Information Technology", "photo": None}


def test_publish_holds_budget(client):
    u = signup(client)
    s = client.post("/api/studies", json=study_body(), headers=h(u)).json()
    assert s["reward"] == 2 and s["held"] == 10
    assert [q["id"] for q in s["questions"]] == ["q1", "q2", "q3"]
    w = client.get("/api/wallet", headers=h(u)).json()
    assert w["balance"] == 40
    assert w["transactions"][0]["kind"] == "hold" and w["transactions"][0]["amount"] == -10


def test_publish_budget_below_minimum(client):
    u = signup(client)
    r = client.post("/api/studies", json=study_body(budget=9), headers=h(u))
    assert r.status_code == 400


def test_publish_insufficient_balance(client):
    u = signup(client)
    r = client.post("/api/studies", json=study_body(budget=60), headers=h(u))
    assert r.status_code == 400
    assert client.get("/api/me", headers=h(u)).json()["balance"] == 50
    assert client.get("/api/my-studies", headers=h(u)).json() == []


def test_publish_requires_question(client):
    u = signup(client)
    r = client.post("/api/studies", json=study_body(questions=[]), headers=h(u))
    assert r.status_code in (400, 422)


def test_publish_mc_needs_two_options(client):
    u = signup(client)
    q = [{"type": "mc", "text": "Pick", "options": ["Only"]}]
    assert client.post("/api/studies", json=study_body(questions=q), headers=h(u)).status_code in (400, 422)


def test_publish_drops_blank_courses(client):
    u = signup(client, "Res")
    body = study_body(criteria={**ANY, "courses": ["", "  "]})
    s = client.post("/api/studies", json=body, headers=h(u)).json()
    assert s["criteria"]["courses"] == []
    me = signup(client, "Me")
    assert [x["id"] for x in client.get("/api/feed", headers=h(me)).json()] == [s["id"]]
