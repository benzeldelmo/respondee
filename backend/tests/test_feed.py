import pytest

from app.matching import is_eligible
from app.store import Response
from conftest import ANY, DEFAULT_PROFILE, h, make_study, signup, in_days

C = {"courses": [], "year_levels": [3], "age_min": 19, "age_max": 22, "sex": []}


@pytest.mark.parametrize(
    "profile,criteria,expected",
    [
        (DEFAULT_PROFILE, C, True),
        ({**DEFAULT_PROFILE, "year_level": 2}, C, False),
        ({**DEFAULT_PROFILE, "age": 23}, C, False),
        (DEFAULT_PROFILE, {**ANY, "courses": ["bs information technology"]}, True),
        (DEFAULT_PROFILE, {**ANY, "courses": ["BS Nursing"]}, False),
        (DEFAULT_PROFILE, {**ANY, "sex": ["M"]}, False),
        (None, ANY, False),
    ],
)
def test_is_eligible(profile, criteria, expected):
    assert is_eligible(profile, criteria) is expected


def test_feed_excludes_own_ineligible_closed_full(client):
    res = signup(client, "Res")
    me = signup(client, "Me")
    store = client.app.state.store
    make_study(client, res["id"], title="A-own-of-me")  # owned by res, visible
    own = make_study(client, me["id"], title="MINE")
    b = make_study(client, res["id"], title="B")
    make_study(client, res["id"], title="C", criteria={**ANY, "year_levels": [4]})
    make_study(client, res["id"], title="D", status="closed")
    e = make_study(client, res["id"], title="E", required_respondents=1)
    store.responses["r1"] = Response("r1", e.id, res["id"], {}, 50, [], "valid")
    titles = [s["title"] for s in client.get("/api/feed", headers=h(me)).json()]
    assert "B" in titles and "A-own-of-me" in titles
    assert not {"MINE", "C", "D", "E"} & set(titles)
    assert own.id not in [s["id"] for s in client.get("/api/feed", headers=h(me)).json()]
    assert b.id in [s["id"] for s in client.get("/api/feed", headers=h(me)).json()]


def test_feed_excludes_answered(client):
    res = signup(client, "Res")
    me = signup(client, "Me")
    s = make_study(client, res["id"])
    client.app.state.store.responses["r1"] = Response("r1", s.id, me["id"], {}, 50, [], "valid")
    assert client.get("/api/feed", headers=h(me)).json() == []


def test_feed_ranks_by_interest(client):
    res = signup(client, "Res")
    me = signup(client, "Me", more=True)
    make_study(client, res["id"], title="health", category="Health Sciences", deadline=in_days(5))
    make_study(client, res["id"], title="tech", category="Information Technology", deadline=in_days(40))
    titles = [s["title"] for s in client.get("/api/feed", headers=h(me)).json()]
    assert titles == ["tech", "health"]


def test_feed_item_shape(client):
    res = signup(client, "Res")
    me = signup(client, "Me")
    make_study(client, res["id"], caption="Help!", hearts={me["id"]})
    item = client.get("/api/feed", headers=h(me)).json()[0]
    assert "questions" not in item
    assert item["question_count"] == 3
    post = item["post"]
    assert post["author"] == {"name": "Res", "program": "BS Information Technology", "photo": None}
    assert post["caption"] == "Help!"
    assert post["heart_count"] == 1 and post["hearted"] is True
    assert post["comment_count"] == 0 and post["answered_count"] == 0


def test_get_study_includes_questions(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    body = client.get(f"/api/studies/{s.id}", headers=h(res)).json()
    assert [q["id"] for q in body["questions"]] == ["q1", "q2", "q3"]
    assert client.get("/api/studies/nope", headers=h(res)).status_code == 404


def test_study_has_minutes_estimate(client):
    res = signup(client, "Res")
    make_study(client, res["id"])  # 3 questions x 15s = 45s -> 1 min
    me = signup(client, "Me")
    assert client.get("/api/feed", headers=h(me)).json()[0]["est_minutes"] == 1


def test_post_says_if_viewer_answered(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    url = f"/api/studies/{s.id}"
    assert client.get(url, headers=h(me)).json()["post"]["you_answered"] is False
    client.app.state.store.responses["r"] = Response("r", s.id, me["id"], {}, 50, [], "valid")
    assert client.get(url, headers=h(me)).json()["post"]["you_answered"] is True
