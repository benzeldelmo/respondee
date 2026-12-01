import json

from app import ai
from app.matching import match
from conftest import ANY, DEFAULT_PROFILE, MORE, agree, h, make_study, signup


def user_obj(client, u):
    return client.app.state.store.users[u["id"]]


def test_match_eligible_maybe_no(client):
    crit = {**ANY, "traits_any": ["Working student"]}
    worker = signup(client, "W")
    client.put("/api/me/profile/more", json={**MORE, "traits": ["Working student"]}, headers=h(worker))
    skipped = signup(client, "S")
    other = signup(client, "O", more=True)  # Full-time student only
    assert match(user_obj(client, worker), crit) == ("eligible", [])
    assert match(user_obj(client, skipped), crit) == ("maybe", ["more"])
    assert match(user_obj(client, other), crit)[0] == "no"


def test_employed_rules(client):
    crit = {**ANY, "employed": True}
    worker = signup(client, "W")
    client.put("/api/me/profile/more", json={**MORE, "traits": ["Working student"]}, headers=h(worker))
    assert match(user_obj(client, worker), crit) == ("maybe", ["employment"])
    client.put("/api/me/profile/extra", json={"employment": {"type": "Part-time", "industry": "IT", "support": "Personal income"}}, headers=h(worker))
    assert match(user_obj(client, worker), crit) == ("eligible", [])
    fulltime = signup(client, "F", more=True)
    assert match(user_obj(client, fulltime), crit)[0] == "no"
    assert match(user_obj(client, fulltime), {**ANY, "employed": False}) == ("eligible", [])


def test_levels_programs_public(client):
    u = user_obj(client, signup(client, more=True))
    assert match(u, {**ANY, "levels": ["Graduate"]})[0] == "no"
    assert match(u, {**ANY, "programs": ["Information Technology"]})[0] == "eligible"
    assert match(u, {**ANY, "programs": ["Psychology"]})[0] == "no"
    assert match(u, {**ANY, "public_only": True})[0] == "eligible"
    u.community = "school.edu"
    assert match(u, {**ANY, "public_only": True})[0] == "no"


def test_may_qualify_endpoint(client):
    res = signup(client, "Res")
    make_study(client, res["id"], title="Workers", criteria={**ANY, "traits_any": ["Working student"]})
    make_study(client, res["id"], title="Private", criteria={**ANY, "sensitive": {"pwd": ["Yes"]}})
    me = signup(client, "Me")
    body = client.get("/api/me/may-qualify", headers=h(me)).json()
    assert body["count"] == 2 and body["groups"] == ["more", "private:pwd"]
    assert {s["title"] for s in body["studies"]} == {"Workers", "Private"}
    assert client.get("/api/feed", headers=h(me)).json() == []


def test_private_requires_consent(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"], criteria={**ANY, "sensitive": {"civil_status": ["Married"]}})
    other = make_study(client, res["id"])
    me = signup(client, "Me")
    base = {"field": "civil_status", "value": "Married", "study_id": s.id}
    assert client.put("/api/me/private", json={**base, "consent": False}, headers=h(me)).status_code == 422
    assert client.put("/api/me/private", json={**base, "study_id": other.id, "consent": True}, headers=h(me)).status_code == 422
    assert client.put("/api/me/private", json={**base, "value": "Complicated", "consent": True}, headers=h(me)).status_code == 422
    assert client.put("/api/me/private", json={**base, "consent": True}, headers=h(me)).status_code == 200
    assert s.id in [x["id"] for x in client.get("/api/feed", headers=h(me)).json()]
    assert client.get("/api/me", headers=h(me)).json()["private_fields"] == ["civil_status"]


def test_respond_requires_eligible(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"], criteria={**ANY, "traits_any": ["Working student"]})
    me = signup(client, "Me")
    client.app.state.store.starts[(s.id, me["id"])] = 0
    agree(client, s.id, me)
    r = client.post(f"/api/studies/{s.id}/responses", json={"answers": {"q1": "Yes", "q2": 4, "q3": 2}}, headers=h(me))
    assert r.status_code == 403


def test_private_never_leaks(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"], criteria={**ANY, "sensitive": {"civil_status": ["Married"]}})
    me = signup(client, "Me")
    client.put("/api/me/private", json={"field": "civil_status", "value": "Married", "study_id": s.id, "consent": True}, headers=h(me))
    client.app.state.store.starts[(s.id, me["id"])] = 0
    agree(client, s.id, me)
    client.post(f"/api/studies/{s.id}/responses", json={"answers": {"q1": "Yes", "q2": 4, "q3": 2}}, headers=h(me))
    seen = json.dumps([
        client.get(f"/api/studies/{s.id}/results", headers=h(res)).json(),
        client.get("/api/my-studies", headers=h(res)).json(),
        client.get(f"/api/studies/{s.id}/comments", headers=h(res)).json(),
        client.get(f"/api/public/invites/{s.invite_token}").json()["author"],
    ])
    assert "Married" not in seen.replace('"Married"]', "")  # the criteria list itself may name the accepted value
    assert '"private' not in seen


class _Stub:
    def __init__(self, text):
        self.models = self
        self._text = text

    def generate_content(self, **kw):
        return type("R", (), {"text": self._text})()


def test_parse_accepts_new_keys(monkeypatch):
    monkeypatch.setattr(ai, "_client", lambda: _Stub('{"levels": ["Undergraduate"], "traits_any": ["Working student", "Wizard"], "employed": true}'))
    out = ai.parse_eligibility("working undergrads")
    assert out["levels"] == ["Undergraduate"] and out["traits_any"] == ["Working student"] and out["employed"] is True


def test_study_detail_has_eligibility(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"], criteria={**ANY, "traits_any": ["Working student"]})
    me = signup(client, "Me")
    body = client.get(f"/api/studies/{s.id}", headers=h(me)).json()
    assert body["eligibility"] == {"status": "maybe", "missing": ["more"]}
    other = signup(client, "O", more=True)
    assert client.get(f"/api/studies/{s.id}", headers=h(other)).json()["eligibility"]["status"] == "no"


def test_results_hide_respondent_ids(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    me = signup(client, "Me")
    client.app.state.store.starts[(s.id, me["id"])] = 0
    agree(client, s.id, me)
    client.post(f"/api/studies/{s.id}/responses", json={"answers": {"q1": "Yes", "q2": 4, "q3": 2}}, headers=h(me))
    body = client.get(f"/api/studies/{s.id}/results", headers=h(res)).json()
    assert body["responses"] and "user_id" not in body["responses"][0]
    assert me["id"] not in json.dumps(body)
