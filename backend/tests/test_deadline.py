from datetime import date, timedelta

from conftest import DEFAULT_PROFILE, h, in_days, make_study, signup
from test_publish import study_body


def answers(study):
    return {"q1": "Yes", "q2": 4, "q3": 2}


def test_publish_rejects_past_deadline(client):
    res = signup(client, "Res")
    yesterday = (date.today() - timedelta(days=2)).isoformat()
    r = client.post("/api/studies", json=study_body(deadline=yesterday), headers=h(res))
    assert r.status_code == 422 and "deadline" in r.json()["detail"].lower()


def test_publish_rejects_malformed_deadline(client):
    res = signup(client, "Res")
    r = client.post("/api/studies", json=study_body(deadline="banana"), headers=h(res))
    assert r.status_code == 422


def test_past_deadline_study_leaves_feed_and_refuses_answers(client):
    res = signup(client, "Res")
    me = signup(client, "Me")
    s = make_study(client, res["id"], deadline=(date.today() - timedelta(days=2)).isoformat())
    assert client.get("/api/feed", headers=h(me)).json() == []
    client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me))
    r = client.post(f"/api/studies/{s.id}/responses", json={"answers": answers(s)}, headers=h(me))
    assert r.status_code == 409 and "no longer taking responses" in r.json()["detail"]


def test_deadline_day_itself_still_open(client):
    res = signup(client, "Res")
    me = signup(client, "Me")
    s = make_study(client, res["id"], deadline=in_days(0))
    assert [x["title"] for x in client.get("/api/feed", headers=h(me)).json()] == ["T"]
