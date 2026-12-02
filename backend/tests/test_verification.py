from app.store import Response
from conftest import agree, h, make_study, signup
from test_auth_password import BODY, UNI, register


def store_of(client):
    return client.app.state.store


def answer(client, study, user):
    agree(client, study.id, user)
    r = client.post(f"/api/studies/{study.id}/responses", json={"answers": {"q1": "Yes", "q2": 3, "q3": 4}}, headers=h(user))
    assert r.status_code == 200, r.text


def verification(client, owner, study):
    for r in store_of(client).responses.values():
        if r.status == "flagged":
            r.status = "valid"
    return client.get(f"/api/studies/{study.id}/results", headers=h(owner)).json()["verification"]


def test_mailed_code_marks_verified(client, monkeypatch):
    sent = []
    monkeypatch.setenv("RESPONDEE_SMTP_HOST", "smtp.example")
    monkeypatch.setattr("app.mailer.send", lambda to, subject, body: sent.append(body) or True)
    client.post("/api/auth/signup", json=BODY)
    code = sent[0].split("code is ")[1][:6]
    assert client.post("/api/auth/verify", json={"email": UNI, "code": code}).status_code == 200
    assert next(u for u in store_of(client).users.values() if u.email == UNI).email_verified is True


def test_on_screen_demo_code_not_verified(client):
    register(client)  # demo mode: the code is shown on screen, so nobody proved they own the inbox
    assert next(u for u in store_of(client).users.values() if u.email == UNI).email_verified is False


def test_results_rows_say_who_is_verified(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    user = signup(client, "Ana")
    store_of(client).users[user["id"]].email_verified = True
    answer(client, study, user)
    rows = client.get(f"/api/studies/{study.id}/results", headers=h(owner)).json()["responses"]
    assert [r["verified"] for r in rows] == [True]


def test_demo_signup_not_verified(client):
    user = signup(client, "Ana")
    assert store_of(client).users[user["id"]].email_verified is False


def test_results_count_only_verified_real_responses(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    real, demo = signup(client, "Real"), signup(client, "Demo")
    store_of(client).users[real["id"]].email_verified = True
    answer(client, study, real)
    answer(client, study, demo)
    assert verification(client, owner, study) == {"verified": 1, "total": 2, "short": "BatStateU", "official": False}


def test_sample_and_rejected_excluded(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    store = store_of(client)
    store.responses["rs"] = Response("rs", study.id, "", {}, 100.0, [], "valid", sample=True)
    store.responses["rx"] = Response("rx", study.id, "", {}, 100.0, [], "rejected", verified=True)
    assert verification(client, owner, study) == {"verified": 0, "total": 0, "short": "BatStateU", "official": False}


def test_count_survives_account_deletion(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    user = signup(client, "Ana")
    store_of(client).users[user["id"]].email_verified = True
    answer(client, study, user)
    assert client.post("/api/me/delete", json={"confirm": True}, headers=h(user)).status_code == 200
    assert verification(client, owner, study)["verified"] == 1


def test_export_has_verification(client):
    owner = signup(client, "Res")
    study = make_study(client, owner["id"])
    assert client.get(f"/api/studies/{study.id}/export", headers=h(owner)).json()["verification"]["total"] == 0
