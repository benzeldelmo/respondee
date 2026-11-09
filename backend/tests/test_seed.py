from fastapi.testclient import TestClient

from app.main import create_app
from conftest import h, signup

DEMO = {"X-User-Id": "demo-researcher"}


def seeded():
    return TestClient(create_app(seed=True))


def demo_study(client):
    return client.get("/api/my-studies", headers=DEMO).json()[0]


def test_demo_study_responses():
    client = seeded()
    s = demo_study(client)
    rs = client.app.state.store.responses.values()
    mine = [r for r in rs if r.study_id == s["id"]]
    assert len(mine) == 25 and all(r.sample for r in mine)
    assert sorted(r.status for r in mine).count("flagged") == 2
    flags = sorted(r.flags[0] for r in mine if r.flags)
    assert flags[0].startswith("Straight-lining") and flags[1].startswith("Too fast")
    res = client.get(f"/api/studies/{s['id']}/results", headers=DEMO).json()
    assert res["has_sample"] is True
    assert res["stats"][0]["n"] == 23


def test_demo_researcher_wallet():
    client = seeded()
    s = demo_study(client)
    assert s["held"] == s["budget"] - 23 * s["reward"]
    assert client.get("/api/me", headers=DEMO).json()["balance"] == 40


def test_new_user_sees_full_feed():
    client = seeded()
    me = signup(client, "Newbie")
    feed = client.get("/api/feed", headers=h(me)).json()
    assert len(feed) >= 4
    assert len({s["category"] for s in feed}) >= 4
    assert all(s["post"]["caption"] and s["post"]["heart_count"] > 0 for s in feed)
    assert all(s["post"]["comment_count"] >= 1 for s in feed)


def test_seed_is_deterministic():
    a, b = seeded(), seeded()
    ta = sorted(s.title for s in a.app.state.store.studies.values())
    tb = sorted(s.title for s in b.app.state.store.studies.values())
    assert ta == tb
    ra = [r.answers for r in a.app.state.store.responses.values()]
    rb = [r.answers for r in b.app.state.store.responses.values()]
    assert ra == rb


def test_seed_categories_are_fields():
    from app.profile import FIELDS
    client = seeded()
    assert all(s.category in FIELDS for s in client.app.state.store.studies.values())


def test_seeded_authors_have_program():
    client = seeded()
    me = signup(client, "Newbie")
    assert all(s["post"]["author"]["program"] for s in client.get("/api/feed", headers=h(me)).json())


def test_seed_has_maybe_study():
    client = seeded()
    me = signup(client, "Skipper")  # step 1 only
    body = client.get("/api/me/may-qualify", headers=h(me)).json()
    assert body["count"] >= 1 and "more" in body["groups"]
    assert any(s["title"] == "Working students and academic load" for s in body["studies"])
