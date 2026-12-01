from conftest import h, make_study, signup


def test_heart_toggles(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    url = f"/api/studies/{s.id}/heart"
    assert client.post(url, headers=h(me)).json() == {"hearted": True, "heart_count": 1}
    assert client.post(url, headers=h(me)).json() == {"hearted": False, "heart_count": 0}
    client.post(url, headers=h(me))
    assert client.post(url, headers=h(res)).json() == {"hearted": True, "heart_count": 2}


def test_feed_shows_hearted(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    client.post(f"/api/studies/{s.id}/heart", headers=h(me))
    assert client.get("/api/feed", headers=h(me)).json()[0]["post"]["hearted"] is True


def test_comment_roundtrip(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    r = client.post(f"/api/studies/{s.id}/comments", json={"text": "  Done! Good luck  "}, headers=h(me))
    assert r.status_code == 200 and r.json()["text"] == "Done! Good luck"
    got = client.get(f"/api/studies/{s.id}/comments", headers=h(me)).json()
    assert got[0]["author"] == {"name": "Me", "program": "BS Information Technology", "photo": None}
    assert client.get(f"/api/studies/{s.id}", headers=h(me)).json()["post"]["comment_count"] == 1


def test_comments_oldest_first(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    for t in ("one", "two"):
        client.post(f"/api/studies/{s.id}/comments", json={"text": t}, headers=h(res))
    assert [c["text"] for c in client.get(f"/api/studies/{s.id}/comments", headers=h(res)).json()] == ["one", "two"]


def test_comment_validation(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    url = f"/api/studies/{s.id}/comments"
    assert client.post(url, json={"text": "   "}, headers=h(res)).status_code == 422
    assert client.post(url, json={"text": "x" * 501}, headers=h(res)).status_code == 422


def test_social_unknown_study_404(client):
    u = signup(client)
    assert client.post("/api/studies/nope/heart", headers=h(u)).status_code == 404
    assert client.get("/api/studies/nope/comments", headers=h(u)).status_code == 404
    assert client.post("/api/studies/nope/comments", json={"text": "hi"}, headers=h(u)).status_code == 404
