from app.profile import derived, tags
from conftest import DEFAULT_PROFILE, MORE, h, make_study, signup


def bal(client, u):
    return client.get("/api/me", headers=h(u)).json()["balance"]


def test_step1_grants_welcome_once(client):
    u = signup(client)
    client.put("/api/me/profile", json=DEFAULT_PROFILE, headers=h(u))
    client.put("/api/me/profile", json=DEFAULT_PROFILE, headers=h(u))
    assert bal(client, u) == 50  # first 10 students get 50; the second save adds nothing


def test_step2_grants_nothing_extra(client):
    u = signup(client, more=True)  # step 1 + step 2
    client.put("/api/me/profile/more", json=MORE, headers=h(u))
    assert bal(client, u) == 50  # the welcome gift came with step 1 only
    assert client.get("/api/me", headers=h(u)).json()["profile"]["more_done"] is True


def test_step1_edit_keeps_step2(client):
    u = signup(client, more=True)
    client.put("/api/me/profile", json={**DEFAULT_PROFILE, "age": 21}, headers=h(u))
    p = client.get("/api/me", headers=h(u)).json()["profile"]
    assert p["age"] == 21 and p["traits"] == MORE["traits"]


def test_step1_validation(client):
    u = signup(client, profile=False)
    for patch in ({"year_level": 7}, {"program_field": "Astrology"}, {"age": 15}, {"sex": "Q"}, {"city": ""}):
        assert client.put("/api/me/profile", json={**DEFAULT_PROFILE, **patch}, headers=h(u)).status_code == 422


def test_step2_rejects_unknown_trait(client):
    u = signup(client, more=False)
    r = client.put("/api/me/profile/more", json={**MORE, "traits": ["Wizard"]}, headers=h(u))
    assert r.status_code == 422


def test_derived_and_tags():
    p = {**DEFAULT_PROFILE, **MORE, "more_done": True, "employment": None}
    assert derived(p, "batstate-u.edu.ph") == {"level": "Undergraduate", "age_group": "18–24", "public": True}
    assert {"18–24", "Undergraduate", "3rd year", "Information Technology student", "Full-time student"} <= set(tags(p, "batstate-u.edu.ph"))


def test_graduate_level():
    assert derived({**DEFAULT_PROFILE, "year_level": 6}, "x.edu")["level"] == "Graduate"
    assert "Graduate" in tags({**DEFAULT_PROFILE, "year_level": 6}, "x.edu")


def test_extra_employment_adds_employed_tag(client):
    u = signup(client, more=True)
    body = {"employment": {"type": "Part-time", "industry": "IT", "support": "Personal income"}}
    assert client.put("/api/me/profile/extra", json=body, headers=h(u)).status_code == 200
    me = client.get("/api/me", headers=h(u)).json()
    assert "Employed" in me["tags"] and me["balance"] == 50


def test_extra_validation(client):
    u = signup(client)
    assert client.put("/api/me/profile/extra", json={"enrollment": "Sometimes"}, headers=h(u)).status_code == 422


def test_feed_author_uses_program(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    make_study(client, res["id"])
    author = client.get("/api/feed", headers=h(me)).json()[0]["post"]["author"]
    assert author == {"name": "Res", "program": "BS Information Technology"}


def test_me_has_derived_and_tags(client):
    me = client.get("/api/me", headers=h(signup(client))).json()
    assert me["derived"]["level"] == "Undergraduate" and "3rd year" in me["tags"]


def test_welcome_gift_first_10_get_50_then_20(client):
    balances = []
    for i in range(11):
        u = signup(client, f"S{i}", email=f"s{i}@g.batstate-u.edu.ph")
        balances.append(client.get("/api/me", headers=h(u)).json()["balance"])
    assert balances[:10] == [50] * 10
    assert balances[10] == 20
