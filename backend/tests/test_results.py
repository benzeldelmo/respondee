from app import ai
from app.analysis import compute_stats
from app.store import Question, Response, Study
from conftest import agree, h, make_study, signup


def R(i, answers, status="valid"):
    return Response(f"r{i}", "s", f"u{i}", answers, 60, [], status)


def test_compute_stats():
    study = Study("s", "o", "T", "A", "c", "d", 5, 10, 2, 10, "", {}, [
        Question("q1", "mc", "MC", ["Yes", "No"]),
        Question("q2", "likert", "L"),
        Question("q3", "text", "T"),
    ])
    rs = [
        R(1, {"q1": "Yes", "q2": 4, "q3": "a"}),
        R(2, {"q1": "Yes", "q2": 5, "q3": "b"}, "approved"),
        R(3, {"q1": "No", "q2": 3, "q3": "c"}),
        R(4, {"q1": "No", "q2": 1, "q3": "x"}, "flagged"),
        R(5, {"q1": "No", "q2": 1, "q3": "y"}, "rejected"),
    ]
    mc, lk, tx = compute_stats(study, rs)
    assert mc["n"] == 3 and mc["counts"] == {"Yes": 2, "No": 1}
    assert mc["percents"] == {"Yes": 66.7, "No": 33.3}
    assert lk["counts"] == {"1": 0, "2": 0, "3": 1, "4": 1, "5": 1} and lk["mean"] == 4.0
    assert tx["answers"] == ["a", "b", "c"]


def test_compute_stats_empty():
    study = Study("s", "o", "T", "A", "c", "d", 5, 10, 2, 10, "", {}, [Question("q", "likert", "L")])
    (lk,) = compute_stats(study, [])
    assert lk["n"] == 0 and lk["mean"] is None


def setup(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    store = client.app.state.store
    store.responses["f1"] = Response("f1", s.id, me["id"], {"q1": "Yes", "q2": 3, "q3": 3}, 2, ["Too fast"], "flagged")
    return res, me, s


def test_results_owner_only(client):
    res, me, s = setup(client)
    assert client.get(f"/api/studies/{s.id}/results", headers=h(me)).status_code == 403
    body = client.get(f"/api/studies/{s.id}/results", headers=h(res)).json()
    assert body["has_sample"] is False
    assert body["responses"][0]["flags"] == ["Too fast"]
    assert "answers" not in body["responses"][0]


def test_approve_pays(client):
    res, me, s = setup(client)
    r = client.post("/api/responses/f1/approve", headers=h(res))
    assert r.json()["status"] == "approved"
    assert client.get("/api/me", headers=h(me)).json()["balance"] == 52 and s.held == 8


def test_reject_returns_to_held(client):
    res, me, s = setup(client)
    assert client.post("/api/responses/f1/reject", headers=h(res)).json()["status"] == "rejected"
    assert client.get("/api/me", headers=h(me)).json()["balance"] == 50 and s.held == 10


def test_review_rules(client):
    res, me, s = setup(client)
    assert client.post("/api/responses/f1/approve", headers=h(me)).status_code == 403
    client.post("/api/responses/f1/approve", headers=h(res))
    assert client.post("/api/responses/f1/approve", headers=h(res)).status_code == 409
    assert client.post("/api/responses/nope/approve", headers=h(res)).status_code == 404


def test_insights_charges_3(client, monkeypatch):
    res, me, s = setup(client)
    seen = {}
    monkeypatch.setattr(ai, "summarize", lambda p: seen.setdefault("p", p) and "Summary text")
    r = client.post(f"/api/studies/{s.id}/insights", headers=h(res))
    assert r.json() == {"summary": "Summary text", "cost": 3}
    assert client.get("/api/me", headers=h(res)).json()["balance"] == 47
    assert seen["p"]["title"] == "T" and "stats" in seen["p"]


def test_insights_ai_error_refunds(client, monkeypatch):
    res, me, s = setup(client)

    def boom(p):
        raise ai.AIError("x")

    monkeypatch.setattr(ai, "summarize", boom)
    assert client.post(f"/api/studies/{s.id}/insights", headers=h(res)).status_code == 502
    assert client.get("/api/me", headers=h(res)).json()["balance"] == 50


def test_insights_insufficient_400(client, monkeypatch):
    res, me, s = setup(client)
    client.app.state.store.users[res["id"]].balance = 2
    monkeypatch.setattr(ai, "summarize", lambda p: "x")
    assert client.post(f"/api/studies/{s.id}/insights", headers=h(res)).status_code == 400


def test_close_refunds_held(client):
    res, me, s = setup(client)
    other = signup(client, "Other")
    client.app.state.store.starts[(s.id, other["id"])] = 0  # long ago: valid
    agree(client, s.id, other)
    client.post(f"/api/studies/{s.id}/responses", json={"answers": {"q1": "No", "q2": 1, "q3": 5}}, headers=h(other))
    assert s.held == 8
    r = client.post(f"/api/studies/{s.id}/close", headers=h(res))
    # 2 tokens stay reserved for the pending flagged response f1
    assert r.json()["status"] == "closed" and r.json()["held"] == 2
    assert client.get("/api/me", headers=h(res)).json()["balance"] == 56
    assert client.post(f"/api/studies/{s.id}/close", headers=h(me)).status_code == 403


def test_reject_after_close_refunds_owner(client):
    res, me, s = setup(client)
    client.post(f"/api/studies/{s.id}/close", headers=h(res))
    client.post("/api/responses/f1/reject", headers=h(res))
    assert s.held == 0
    assert client.get("/api/me", headers=h(res)).json()["balance"] == 60
