import time

from app import ads
from conftest import h, make_study, signup


def boss(client):
    return signup(client, "Boss", email="boss@g.batstate-u.edu.ph", profile=False)


def A(client, method, path, admin, body=None):
    """Admin calls use a real session token: the demo X-User-Id header is not enough."""
    headers = {"Authorization": f"Bearer {admin['token']}"} if admin.get("token") else h(admin)
    return getattr(client, method)(f"/api/admin{path}", headers=headers, **({"json": body} if body is not None else {}))


def test_admin_needs_a_session_not_the_demo_header(client):
    admin = boss(client)
    assert client.get("/api/admin/overview", headers=h(admin)).status_code == 403
    assert A(client, "get", "/overview", admin).status_code == 200


def test_admin_only(client):
    student = signup(client, "Ana")
    assert client.get("/api/admin/overview", headers=h(student)).status_code == 403
    admin = boss(client)
    assert A(client, "get", "/overview", admin).status_code == 200
    assert client.get("/api/me", headers=h(admin)).json()["is_admin"] is True
    assert client.get("/api/me", headers=h(student)).json()["is_admin"] is False
    chief = signup(client, "Chief", email="chief@up.edu.ph", profile=False)  # case-insensitive list
    assert A(client, "get", "/overview", chief).status_code == 200


def test_overview_counts(client):
    admin, res = boss(client), signup(client, "Res")
    make_study(client, res["id"])
    make_study(client, res["id"], status="closed")
    client.post("/api/university-requests", json={"email": "x@dlsu.edu.ph", "university_name": "DLSU"})
    o = A(client, "get", "/overview", admin).json()
    assert o["counts"]["users"] == 2 and o["counts"]["studies_open"] == 1 and o["counts"]["studies_closed"] == 1
    assert o["counts"]["pending_requests"] == 1 and o["counts"]["open_reports"] == 0
    assert o["counts"]["tokens_in_wallets"] == client.get("/api/me", headers=h(res)).json()["balance"]
    assert o["recent_actions"] == []


def request_dlsu(client, email="x@dlsu.edu.ph"):
    client.post("/api/university-requests", json={"email": email, "university_name": "De La Salle University"})
    return next(r for r in client.app.state.store.uni_requests.values() if r.email == email)


def test_approve_request_lets_domain_sign_up(client):
    admin = boss(client)
    req = request_dlsu(client)
    assert A(client, "get", "/university-requests", admin).json()[0]["domain"] == "dlsu.edu.ph"
    r = A(client, "post", f"/university-requests/{req.id}/approve", admin, {"name": "De La Salle University", "short": "DLSU", "public": False})
    assert r.status_code == 200
    s = client.post("/api/signup", json={"email": "x@dlsu.edu.ph", "name": "X"})
    assert s.status_code == 200 and s.json()["community_name"] == "DLSU"
    assert any(u["domain"] == "dlsu.edu.ph" for u in A(client, "get", "/universities", admin).json())


def test_approve_twice_conflicts(client):
    admin = boss(client)
    req = request_dlsu(client)
    body = {"name": "De La Salle University", "short": "DLSU", "public": False}
    assert A(client, "post", f"/university-requests/{req.id}/approve", admin, body).status_code == 200
    assert A(client, "post", f"/university-requests/{req.id}/approve", admin, body).status_code == 409
    assert len(client.app.state.store.universities) == 1


def test_reject_request(client):
    admin = boss(client)
    req = request_dlsu(client)
    assert A(client, "post", f"/university-requests/{req.id}/reject", admin, {"reason": ""}).status_code == 422
    assert A(client, "post", f"/university-requests/{req.id}/reject", admin, {"reason": "Not a university"}).status_code == 200
    assert req.status == "rejected" and req.reason == "Not a university"
    assert client.post("/api/signup", json={"email": "x@dlsu.edu.ph", "name": "X"}).status_code == 403


def test_suspended_session_blocked(client):
    admin, ana = boss(client), signup(client, "Ana")
    token = client.post("/api/signup", json={"email": ana["email"], "name": "Ana"}).json()["token"]
    assert client.get("/api/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    assert A(client, "post", f"/users/{ana['id']}/suspend", admin, {"reason": "Spam"}).status_code == 200
    r = client.get("/api/me", headers={"Authorization": f"Bearer {token}"})
    assert r.status_code in (401, 403)
    assert client.get("/api/me", headers=h(ana)).status_code == 403
    assert client.post("/api/signup", json={"email": ana["email"], "name": "Ana"}).status_code == 403


def test_restore_user(client):
    admin, ana = boss(client), signup(client, "Ana")
    A(client, "post", f"/users/{ana['id']}/suspend", admin, {"reason": "Spam"})
    assert A(client, "post", f"/users/{ana['id']}/restore", admin, {"reason": "Appeal accepted"}).status_code == 200
    assert client.get("/api/me", headers=h(ana)).status_code == 200


def test_cannot_suspend_admin(client):
    admin = boss(client)
    assert A(client, "post", f"/users/{admin['id']}/suspend", admin, {"reason": "oops"}).status_code == 400


def test_adjust_tokens_never_negative(client):
    admin, ana = boss(client), signup(client, "Ana")
    bal = client.get("/api/me", headers=h(ana)).json()["balance"]
    assert A(client, "post", f"/users/{ana['id']}/tokens", admin, {"amount": -(bal + 1), "reason": "x"}).status_code == 400
    assert client.get("/api/me", headers=h(ana)).json()["balance"] == bal
    assert A(client, "post", f"/users/{ana['id']}/tokens", admin, {"amount": 5, "reason": "Bug refund"}).json()["balance"] == bal + 5
    assert client.get("/api/wallet", headers=h(ana)).json()["transactions"][0]["kind"] == "admin"


def test_adjust_tokens_needs_reason(client):
    admin, ana = boss(client), signup(client, "Ana")
    assert A(client, "post", f"/users/{ana['id']}/tokens", admin, {"amount": 5, "reason": " "}).status_code == 422
    assert A(client, "post", f"/users/{ana['id']}/tokens", admin, {"amount": 0, "reason": "x"}).status_code == 422


def test_user_search_and_detail_has_no_private_answers(client):
    admin, ana = boss(client), signup(client, "Ana")
    client.app.state.store.users[ana["id"]].private = {"civil_status": "Married"}
    found = A(client, "get", "/users?q=ana", admin).json()
    assert [u["id"] for u in found] == [ana["id"]]
    d = A(client, "get", f"/users/{ana['id']}", admin).json()
    assert d["user"]["email"] == ana["email"] and "Married" not in str(d) and "private" not in d["user"]
    assert {"studies", "responses", "transactions"} <= set(d)


def test_hide_study_removes_from_feed(client):
    admin, res, me = boss(client), signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    assert len(client.get("/api/feed", headers=h(me)).json()) == 1
    assert A(client, "post", f"/studies/{s.id}/hide", admin, {"reason": "Misleading"}).status_code == 200
    assert client.get("/api/feed", headers=h(me)).json() == []
    assert client.get(f"/api/studies/{s.id}", headers=h(me)).status_code == 404
    assert client.get(f"/api/studies/{s.id}", headers=h(res)).status_code == 200  # owner still sees it
    assert client.get(f"/api/public/invites/{s.invite_token}").status_code == 404
    A(client, "post", f"/studies/{s.id}/unhide", admin, {"reason": "Fixed"})
    assert len(client.get("/api/feed", headers=h(me)).json()) == 1


def test_close_study_refunds_owner(client):
    admin, res = boss(client), signup(client, "Res")
    s = make_study(client, res["id"], held=10)
    before = client.get("/api/me", headers=h(res)).json()["balance"]
    assert A(client, "post", f"/studies/{s.id}/close", admin, {"reason": "Ended by request"}).status_code == 200
    assert s.status == "closed" and client.get("/api/me", headers=h(res)).json()["balance"] == before + 10


def test_studies_list_filters(client):
    admin, res = boss(client), signup(client, "Res")
    make_study(client, res["id"])
    make_study(client, res["id"], status="closed")
    assert len(A(client, "get", "/studies", admin).json()) == 2
    assert [x["status"] for x in A(client, "get", "/studies?status=closed", admin).json()] == ["closed"]


def test_report_and_resolve_hide(client):
    admin, res, me = boss(client), signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    body = {"kind": "study", "target_id": s.id, "reason": "misleading", "note": "Promises cash"}
    assert client.post("/api/reports", json=body, headers=h(me)).status_code == 200
    assert client.post("/api/reports", json=body, headers=h(me)).status_code == 409
    rep = A(client, "get", "/reports", admin).json()[0]
    assert rep["status"] == "open" and rep["target_title"] == s.title
    assert A(client, "post", f"/reports/{rep['id']}/resolve", admin, {"action": "delete_comment", "reason": "x"}).status_code == 400
    assert A(client, "post", f"/reports/{rep['id']}/resolve", admin, {"action": "hide_study", "reason": "Misleading"}).status_code == 200
    assert s.hidden is True and A(client, "get", "/reports", admin).json()[0]["status"] == "actioned"


def test_report_other_community_study_refused(client):
    res = signup(client, "Res")
    s = make_study(client, res["id"])
    up = signup(client, "Bea", email="bea@up.edu.ph")
    r = client.post("/api/reports", json={"kind": "study", "target_id": s.id, "reason": "spam"}, headers=h(up))
    assert r.status_code in (403, 404)


def test_report_comment_delete(client):
    admin, res, me = boss(client), signup(client, "Res"), signup(client, "Me")
    s = make_study(client, res["id"])
    c = client.post(f"/api/studies/{s.id}/comments", json={"text": "buy followers"}, headers=h(res)).json()
    assert client.post("/api/reports", json={"kind": "comment", "target_id": c["id"], "reason": "spam"}, headers=h(me)).status_code == 200
    rep = A(client, "get", "/reports", admin).json()[0]
    assert A(client, "post", f"/reports/{rep['id']}/resolve", admin, {"action": "delete_comment", "reason": "Spam"}).status_code == 200
    assert client.get(f"/api/studies/{s.id}/comments", headers=h(me)).json() == []


def test_messages_resolve(client):
    admin = boss(client)
    client.post("/api/contact", json={"name": "Ana", "email": "ana@x.com", "topic": "General", "message": "Hello there, a question."})
    m = A(client, "get", "/messages", admin).json()[0]
    assert m["resolved"] is False
    A(client, "post", f"/messages/{m['id']}/resolve", admin, {"reason": "Answered"})
    assert A(client, "get", "/messages", admin).json()[0]["resolved"] is True


def test_ads_crud_and_inactive_hidden_from_students(client):
    admin, me = boss(client), signup(client, "Ana")
    new = A(client, "post", "/ads", admin, {"sponsor": "Print Co", "title": "Binding sale", "body": "20% off this week."}).json()
    ids = [a["id"] for a in client.get("/api/ads", headers=h(me)).json()["ads"]]
    assert new["id"] in ids and len(ids) == len(ads.SAMPLE_ADS) + 1
    A(client, "put", f"/ads/{new['id']}", admin, {"active": False})
    assert new["id"] not in [a["id"] for a in client.get("/api/ads", headers=h(me)).json()["ads"]]
    assert client.post(f"/api/ads/{new['id']}/start", headers=h(me)).status_code == 404
    listed = A(client, "get", "/ads", admin).json()
    assert any(a["id"] == new["id"] and a["active"] is False and a["claims"] == 0 for a in listed)


def test_every_write_is_audited(client):
    admin, ana = boss(client), signup(client, "Ana")
    A(client, "post", f"/users/{ana['id']}/tokens", admin, {"amount": 3, "reason": "Thanks"})
    A(client, "post", f"/users/{ana['id']}/suspend", admin, {"reason": "Spam"})
    log = A(client, "get", "/audit", admin).json()
    assert [e["action"] for e in log] == ["suspend_user", "adjust_tokens"]
    assert log[0]["admin_id"] == admin["id"] and log[0]["target"] == ana["id"] and log[0]["reason"] == "Spam" and log[0]["at"] <= time.time()
    assert A(client, "get", "/overview", admin).json()["recent_actions"][0]["action"] == "suspend_user"
