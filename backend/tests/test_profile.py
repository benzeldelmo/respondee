from datetime import date, timedelta

from app.profile import derived, tags
from conftest import CICS, DEFAULT_PROFILE, MORE, h, make_study, signup, years_ago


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
    client.put("/api/me/profile", json={**DEFAULT_PROFILE, "birth_date": years_ago(21, days=3)}, headers=h(u))
    p = client.get("/api/me", headers=h(u)).json()["profile"]
    assert p["age"] == 21 and p["traits"] == MORE["traits"]


def test_step1_validation(client):
    u = signup(client, profile=False)
    for patch in ({"year_level": 7}, {"birth_date": years_ago(15)}, {"sex": "Q"}, {"campus": ""}, {"college": ""}):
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
    assert author == {"name": "Res", "program": "BS Information Technology", "photo": None}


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


def put1(client, u, **patch):
    return client.put("/api/me/profile", json={**DEFAULT_PROFILE, **patch}, headers=h(u))


def test_birth_date_rules(client):
    u = signup(client, profile=False)
    assert put1(client, u).json()["profile"]["age"] == 20
    assert put1(client, u, birth_date=years_ago(18)).status_code == 200
    assert put1(client, u, birth_date=years_ago(17, days=-1)).status_code == 422  # 18th birthday is tomorrow
    assert put1(client, u, birth_date=years_ago(17)).status_code == 422  # universities only: 18 and over
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    assert put1(client, u, birth_date=tomorrow).status_code == 422
    assert put1(client, u, birth_date="2004-02-29").status_code == 200
    assert put1(client, u, birth_date="not a date").status_code == 422


def test_program_must_match_catalog_unless_other(client):
    u = signup(client, profile=False)
    r = put1(client, u, program="BS Basket Weaving")
    assert r.status_code == 422 and "isn't listed" in r.json()["detail"]
    r = put1(client, u, program="BS Basket Weaving", program_other=True)
    assert r.status_code == 200 and r.json()["profile"]["program_field"] == "Others"


def test_campus_and_college_must_exist_when_catalog_exists(client):
    u = signup(client, profile=False)
    assert put1(client, u, campus="Atlantis").status_code == 422
    assert put1(client, u, college="College of Law").status_code == 422  # not at Alangilan
    ok = put1(client, u, campus="Pablo Borbon", college="College of Nursing and Allied Health", program="BS Nursing")
    assert ok.status_code == 200 and ok.json()["profile"]["program_field"] == "Health Sciences"


def test_free_text_when_university_has_no_catalog(client):
    u = signup(client, "Ana", email="ana@up.edu.ph", profile=False)
    r = put1(client, u, campus="Diliman", college="College of Engineering", program="BS Geodetic Engineering")
    assert r.status_code == 200 and r.json()["profile"]["program_field"] == "Engineering"


def test_name_updates_account_name(client):
    u = signup(client, "Ana", profile=False)
    assert put1(client, u, name="Ana Cruz").json()["name"] == "Ana Cruz"
    assert put1(client, u).json()["name"] == "Ana Cruz"  # leaving it out keeps it


def test_program_field_derived():
    from app.profile import program_field_for
    cases = {"BS Information Technology": "Information Technology", "BS Computer Science": "Computer Science",
             "BS Computer Engineering": "Engineering", "BS Nursing": "Health Sciences",
             "Bachelor of Industrial Technology major in Computer Technology": "Engineering",
             "Bachelor of Secondary Education": "Education", "BS Management Accounting": "Business and Management",
             "BA Communication": "Communication and Media", "BS Forestry": "Agriculture", "Juris Doctor": "Social Sciences",
             "BS Psychology": "Psychology", "BS Architecture": "Arts and Humanities", "Underwater Basketry": "Others"}
    assert {k: program_field_for(k) for k in cases} == cases


def test_city_moves_to_step2(client):
    u = signup(client)
    r = client.put("/api/me/profile/more", json={**MORE, "city": "Lipa City", "province": "Batangas", "region": "CALABARZON"}, headers=h(u))
    assert r.status_code == 200 and r.json()["profile"]["city"] == "Lipa City"
