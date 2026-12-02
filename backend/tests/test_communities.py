import pytest

from app.communities import community_of, school_info
from conftest import DEFAULT_PROFILE, h, make_study


@pytest.mark.parametrize(
    "email,expected",
    [
        ("a@g.batstate-u.edu.ph", "batstate-u.edu.ph"),
        ("A@G.BATSTATE-U.EDU.PH", "batstate-u.edu.ph"),
        ("a@up.edu.ph", "up.edu.ph"),
        ("a@cs.stanford.edu", "stanford.edu"),
        ("a@school.edu", "school.edu"),
        ("a@edu.ph", None),
        ("a@gmail.com", None),
        ("a@batstate-u.edu.ph.evil.com", None),
        ("nope", None),
        ("@up.edu.ph", None),
    ],
)
def test_community_of(email, expected):
    assert community_of(email) == expected


def test_school_info(client):  # client binds a fresh, unseeded store: no license
    assert school_info("batstate-u.edu.ph") == {
        "domain": "batstate-u.edu.ph", "name": "BatStateU", "short": "BatStateU",
        "full_name": "Batangas State University – The National Engineering University",
        "logo": "/logos/batstateu.png", "public": True, "official": False}
    assert school_info("stanford.edu")["name"] == "stanford.edu" and school_info("stanford.edu")["public"] is None


def test_signup_rejects_non_edu(client):
    r = client.post("/api/signup", json={"email": "ana@gmail.com", "name": "Ana"})
    assert r.status_code == 400 and ".edu or .edu.ph" in r.json()["detail"]


def test_only_recognized_universities_sign_up(client):
    r = client.post("/api/signup", json={"email": "ana@up.edu.ph", "name": "Ana"})
    assert r.status_code == 200 and r.json()["community"] == "up.edu.ph"
    r = client.post("/api/signup", json={"email": "bo@stanford.edu", "name": "Bo"})
    assert r.status_code == 403


def test_isolation(client):
    res = client.post("/api/signup", json={"email": "res@g.batstate-u.edu.ph", "name": "Res"}).json()
    client.put("/api/me/profile", json=DEFAULT_PROFILE, headers=h(res))
    up = client.post("/api/signup", json={"email": "bea@up.edu.ph", "name": "Bea"}).json()
    client.put("/api/me/profile", json=DEFAULT_PROFILE, headers=h(up))
    s = make_study(client, res["id"])
    assert s.community == "batstate-u.edu.ph"
    assert client.get("/api/feed", headers=h(up)).json() == []
    for method, path, body in [
        ("get", f"/api/studies/{s.id}", None),
        ("post", f"/api/studies/{s.id}/start", None),
        ("post", f"/api/studies/{s.id}/responses", {"answers": {"q1": "Yes", "q2": 4, "q3": 2}}),
        ("post", f"/api/studies/{s.id}/heart", None),
        ("post", f"/api/studies/{s.id}/comments", {"text": "hi"}),
        ("get", f"/api/studies/{s.id}/comments", None),
    ]:
        r = getattr(client, method)(path, headers=h(up), **({"json": body} if body else {}))
        assert r.status_code == 403, (path, r.status_code)
        assert "only open to students at BatStateU" in r.json()["detail"]
