from conftest import MORE, h, make_study, signup

GOOD = {"q1": "Yes", "q2": 4, "q3": 2}


def test_start_needs_consent(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    r = client.post(f"/api/studies/{s.id}/start", headers=h(me))
    assert r.status_code == 400
    assert (s.id, me["id"]) not in client.app.state.store.consents


def test_start_records_consent(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    r = client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me))
    assert r.status_code == 200
    assert (s.id, me["id"]) in client.app.state.store.consents


def test_answer_without_consent_refused(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    r = client.post(f"/api/studies/{s.id}/responses", json={"answers": GOOD}, headers=h(me))
    assert r.status_code == 400


def test_response_keeps_consent_time(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me))
    client.post(f"/api/studies/{s.id}/responses", json={"answers": GOOD}, headers=h(me))
    resp = next(r for r in client.app.state.store.responses.values() if r.study_id == s.id)
    assert resp.consented_at is not None


def test_match_details_required(client):
    me = signup(client, "Me")
    for missing in ("traits", "interests", "languages"):
        r = client.put("/api/me/profile/more", json={**MORE, missing: []}, headers=h(me))
        assert r.status_code == 422, missing
    for missing in ("answered_before", "conducted_before"):
        r = client.put("/api/me/profile/more", json={**MORE, missing: None}, headers=h(me))
        assert r.status_code == 422, missing
    assert client.put("/api/me/profile/more", json=MORE, headers=h(me)).status_code == 200


def _answer(client, s, me, share_name=None):
    body = {"consent": True} if share_name is None else {"consent": True, "share_name": share_name}
    client.post(f"/api/studies/{s.id}/start", json=body, headers=h(me))
    return client.post(f"/api/studies/{s.id}/responses", json={"answers": GOOD}, headers=h(me))


def test_anonymous_by_default(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    _answer(client, s, me)
    rows = client.get(f"/api/studies/{s.id}/results", headers=h(res)).json()["responses"]
    assert rows[0]["name"] is None
    assert "Anonymous" in client.get(f"/api/studies/{s.id}/export.csv", headers=h(res)).text


def test_respondent_can_share_name(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    _answer(client, s, me, share_name=True)
    rows = client.get(f"/api/studies/{s.id}/results", headers=h(res)).json()["responses"]
    assert rows[0]["name"] == "Me"
    assert client.get(f"/api/studies/{s.id}/export", headers=h(res)).json()["responses"][0]["name"] == "Me"
