from app import privacy
from app.store import Question

from conftest import agree, h, make_study, signup
from test_auth_password import BODY, UNI, register


# --- email ownership -------------------------------------------------------

def test_signup_creates_no_account_until_code_confirmed(client):
    r = client.post("/api/auth/signup", json=BODY)
    assert r.json()["verify"] is True and "token" not in r.json()
    assert not any(u.email == UNI for u in client.app.state.store.users.values())


def test_wrong_code_refused_then_locked_after_five(client):
    code = client.post("/api/auth/signup", json=BODY).json()["dev_code"]
    wrong = "000000" if code != "000000" else "111111"
    for _ in range(5):
        assert client.post("/api/auth/verify", json={"email": UNI, "code": wrong}).status_code == 400
    assert client.post("/api/auth/verify", json={"email": UNI, "code": code}).status_code == 400


def test_signup_without_mail_creates_unverified_account(client, monkeypatch):
    monkeypatch.setenv("RESPONDEE_DEV_AUTH", "0")
    monkeypatch.delenv("RESPONDEE_SMTP_HOST", raising=False)
    r = client.post("/api/auth/signup", json=BODY).json()
    assert "verify" not in r and "dev_code" not in r
    assert r["token"]
    user = client.app.state.store.users[r["user"]["id"]]
    assert user.email_verified is False  # nothing proved the person owns the address


def test_code_is_emailed_not_shown_in_production(client, monkeypatch):
    sent = []
    monkeypatch.setenv("RESPONDEE_DEV_AUTH", "0")
    monkeypatch.setenv("RESPONDEE_SMTP_HOST", "smtp.example")
    monkeypatch.setattr("app.mailer.send", lambda to, subject, body: sent.append((to, body)) or True)
    r = client.post("/api/auth/signup", json=BODY)
    assert r.status_code == 200 and "dev_code" not in r.json()
    assert sent and sent[0][0] == UNI


# --- log-in rate limit -----------------------------------------------------

def test_login_locks_after_five_failures(client):
    register(client)
    for _ in range(5):
        assert client.post("/api/auth/login", json={"email": UNI, "password": "wrongpass"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": UNI, "password": "longpass1"}).status_code == 429


# --- AI gets only consented, masked written answers ------------------------

def test_redact_masks_identifiers():
    out = privacy.redact("Email ana@g.batstate-u.edu.ph or 0917 123 4567, ID 21-12345, see https://x.y/z")
    assert "ana@" not in out and "0917" not in out and "21-12345" not in out and "https" not in out
    assert privacy.redact("I study 3 hours a day") == "I study 3 hours a day"


def _answer(client, study, user, text, ai_ok):
    client.post(f"/api/studies/{study.id}/start", json={"consent": True, "ai_ok": ai_ok}, headers=h(user))
    r = client.post(f"/api/studies/{study.id}/responses", json={"answers": {"q1": text}}, headers=h(user))
    assert r.status_code == 200, r.text


def test_insights_send_only_consented_masked_text(client, monkeypatch):
    owner = signup(client, "Res")
    client.app.state.store.users[owner["id"]].balance = 50
    study = make_study(client, owner["id"], questions=[Question(id="q1", type="paragraph", text="Why?")])
    _answer(client, study, signup(client, "Yes1"), "Call me at 09171234567 please", True)
    _answer(client, study, signup(client, "No1"), "My secret answer", False)
    for r in client.app.state.store.responses.values():
        r.status = "valid"  # answered instantly in the test, so flagged as too fast
    seen = {}
    monkeypatch.setattr("app.ai.summarize", lambda payload: seen.update(payload) or "ok")
    assert client.post(f"/api/studies/{study.id}/insights", headers=h(owner)).status_code == 200
    q = seen["stats"][0]
    assert q["n"] == 2
    assert q["answers"] == ["Call me at [phone] please"]


def test_start_defaults_to_no_ai(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    user = signup(client, "Bo")
    client.post(f"/api/studies/{study.id}/start", json={"consent": True}, headers=h(user))
    assert client.app.state.store.ai_ok[(study.id, user["id"])] is False


# --- data download and account deletion ------------------------------------

def test_download_my_data(client):
    user = signup(client, "Ana")
    data = client.get("/api/me/data", headers=h(user)).json()
    assert data["account"]["email"] == user["email"] and "responses" in data and "transactions" in data


def test_delete_needs_confirm_and_open_studies_closed(client):
    user = signup(client, "Ana")
    assert client.post("/api/me/delete", json={}, headers=h(user)).status_code == 400
    make_study(client, user["id"])
    assert client.post("/api/me/delete", json={"confirm": True}, headers=h(user)).status_code == 409


def test_delete_removes_account_and_unnames_answers(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"], questions=[Question(id="q1", type="text", text="Hi?")])
    user = signup(client, "Ana")
    client.post(f"/api/studies/{study.id}/start", json={"consent": True, "share_name": True}, headers=h(user))
    client.post(f"/api/studies/{study.id}/responses", json={"answers": {"q1": "hello"}}, headers=h(user))
    client.post(f"/api/studies/{study.id}/comments", json={"text": "nice"}, headers=h(user))
    assert client.post("/api/me/delete", json={"confirm": True}, headers=h(user)).status_code == 200
    store = client.app.state.store
    assert user["id"] not in store.users
    assert not any(c.user_id == user["id"] for c in store.comments.values())
    resp = next(r for r in store.responses.values() if r.study_id == study.id)
    assert resp.user_id == "" and resp.respondent_name is None and resp.answers == {"q1": "hello"}
    assert client.get("/api/me", headers=h(user)).status_code == 401


def test_approving_deleted_respondent_keeps_reward_held(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    user = signup(client, "Ana")
    agree(client, study.id, user)  # no start time: the response is flagged as too fast
    client.post(f"/api/studies/{study.id}/responses", json={"answers": {"q1": "Yes", "q2": 3, "q3": 3}}, headers=h(user))
    resp = next(r for r in client.app.state.store.responses.values() if r.study_id == study.id)
    client.post("/api/me/delete", json={"confirm": True}, headers=h(user))
    held = study.held
    assert client.post(f"/api/responses/{resp.id}/approve", headers=h(owner)).status_code == 200
    assert study.held == held
