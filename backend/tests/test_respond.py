import time

from app.quality import estimated_seconds, quality_flags
from app.store import Question, Response
from conftest import ANY, agree, h, make_study, signup

QS = [Question(f"l{i}", "likert", f"L{i}") for i in range(4)] + [Question("t", "text", "T")]
GOOD = {"q1": "Yes", "q2": 4, "q3": 2}


def test_quality_flags_unit():
    assert estimated_seconds(QS) == 90
    varied = {"l0": 1, "l1": 2, "l2": 3, "l3": 4, "t": "x"}
    same = {"l0": 3, "l1": 3, "l2": 3, "l3": 3, "t": "x"}
    assert quality_flags(QS, varied, 20) == ["Too fast: 20s vs 90s estimated"]
    assert quality_flags(QS, same, 60) == ["Straight-lining: all Likert answers identical"]
    assert quality_flags(QS, varied, 60) == []


def test_single_likert_never_straightlining():
    qs = [Question("l", "likert", "L")]
    assert quality_flags(qs, {"l": 3}, 100) == []


def submit(client, user, study, answers=GOOD, ago=60):
    client.app.state.store.starts[(study.id, user["id"])] = time.time() - ago
    agree(client, study.id, user)
    return client.post(f"/api/studies/{study.id}/responses", json={"answers": answers}, headers=h(user))


def test_start_records_time(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    assert client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me)).json()["ok"] is True
    assert (s.id, me["id"]) in client.app.state.store.starts


def test_valid_response_paid(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    r = submit(client, me, s)
    assert r.status_code == 200, r.text
    assert r.json() == {"status": "valid", "reward": 2, "flags": []}
    assert client.get("/api/me", headers=h(me)).json()["balance"] == 52
    assert s.held == 8


def test_flagged_response_held(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me))
    agree(client, s.id, me)
    r = client.post(f"/api/studies/{s.id}/responses", json={"answers": GOOD}, headers=h(me))
    assert r.json()["status"] == "flagged"
    assert r.json()["flags"][0].startswith("Too fast")
    assert client.get("/api/me", headers=h(me)).json()["balance"] == 50
    assert s.held == 10


def test_no_start_counts_as_zero_duration(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    agree(client, s.id, me)
    r = client.post(f"/api/studies/{s.id}/responses", json={"answers": GOOD}, headers=h(me))
    assert r.json()["status"] == "flagged"


def test_duplicate_submit_409(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    assert submit(client, me, s).status_code == 200
    assert submit(client, me, s).status_code == 409
    assert client.get("/api/me", headers=h(me)).json()["balance"] == 52


def test_own_study_403(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    assert submit(client, res, s).status_code == 403


def test_ineligible_403(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"], criteria={**ANY, "year_levels": [4]})
    assert submit(client, me, s).status_code == 403


def test_full_or_closed_409(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    full = make_study(client, res["id"], required_respondents=1)
    client.app.state.store.responses["x"] = Response("x", full.id, res["id"], {}, 50, [], "valid")
    closed = make_study(client, res["id"], status="closed")
    assert submit(client, me, full).status_code == 409
    assert submit(client, me, closed).status_code == 409


def test_invalid_answers_422(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    assert submit(client, me, s, {**GOOD, "q2": 6}).status_code == 422
    assert submit(client, me, s, {**GOOD, "q1": "Maybe"}).status_code == 422
    assert submit(client, me, s, {"q1": "Yes", "q2": 4}).status_code == 422
    assert submit(client, me, s, {**GOOD, "q2": "4"}).status_code == 422

