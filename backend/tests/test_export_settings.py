import base64
import csv
import io
import time

from app import ai
from app.store import Question
from conftest import agree, h, make_study, signup

QS = [
    Question(id="q1", type="mc", text="Do you work?", options=["Yes", "No"]),
    Question(id="q2", type="likert", text="I feel tired"),
    Question(id="q3", type="text", text="Anything else?"),
]


def answer(client, user, study, answers):
    client.app.state.store.starts[(study.id, user["id"])] = time.time() - 120
    agree(client, study.id, user)
    r = client.post(f"/api/studies/{study.id}/responses", json={"answers": answers}, headers=h(user))
    assert r.status_code == 200, r.text


def setup(client):
    res, a, b = signup(client, "Res"), signup(client, "Ana"), signup(client, "Bea")
    s = make_study(client, res["id"], questions=QS)
    answer(client, a, s, {"q1": "Yes", "q2": 4, "q3": "Long days"})
    answer(client, b, s, {"q1": "No", "q2": 2, "q3": "=SUM(A1:A9)"})
    return res, a, b, s


# ---- export ----

def test_export_owner_only(client):
    res, a, _, s = setup(client)
    assert client.get(f"/api/studies/{s.id}/export", headers=h(a)).status_code == 403
    assert client.get(f"/api/studies/{s.id}/export.csv", headers=h(a)).status_code == 403


def test_export_numbers_respondents_without_identity(client):
    res, a, b, s = setup(client)
    d = client.get(f"/api/studies/{s.id}/export", headers=h(res)).json()
    assert [q["id"] for q in d["study"]["questions"]] == ["q1", "q2", "q3"]
    assert [r["n"] for r in d["responses"]] == [1, 2]
    first = d["responses"][0]
    assert first["answers"] == {"q1": "Yes", "q2": 4, "q3": "Long days"}
    assert first["status"] == "valid" and first["submitted_at"] > 0 and first["sample"] is False
    text = str(d)
    for u in (a, b):
        assert u["id"] not in text and u["email"] not in text and u["name"] not in text
    assert d["stats"][0]["counts"] == {"Yes": 1, "No": 1}
    assert d["insight"] is None


def test_export_csv(client):
    res, _, _, s = setup(client)
    r = client.get(f"/api/studies/{s.id}/export.csv", headers=h(res))
    assert r.status_code == 200 and r.headers["content-type"].startswith("text/csv")
    assert "attachment" in r.headers["content-disposition"]
    rows = list(csv.reader(io.StringIO(r.text)))
    assert rows[0] == ["Respondent", "Name", "Submitted", "Status", "Sample", "Duration (s)", "Flags",
                       "1. Do you work?", "2. I feel tired", "3. Anything else?"]
    assert len(rows) == 3
    assert rows[1][0] == "1" and rows[1][1] == "Anonymous" and rows[1][7:] == ["Yes", "4", "Long days"]
    assert rows[2][9] == "'=SUM(A1:A9)"  # formula injection neutralised


def test_insight_kept_for_export(client, monkeypatch):
    res, _, _, s = setup(client)
    monkeypatch.setattr(ai, "summarize", lambda p: "Plain summary")
    client.post(f"/api/studies/{s.id}/insights", headers=h(res))
    assert client.get(f"/api/studies/{s.id}/export", headers=h(res)).json()["insight"] == "Plain summary"
    assert client.get(f"/api/studies/{s.id}/results", headers=h(res)).json()["insight"] == "Plain summary"


# ---- settings, account, photo ----

def test_settings_defaults_and_update(client):
    me = signup(client, "Ana")
    assert me["settings"] == {"theme": "system", "celebrations": True, "reduce_motion": False}
    r = client.put("/api/me/settings", json={"theme": "dark"}, headers=h(me))
    assert r.status_code == 200 and r.json()["settings"] == {"theme": "dark", "celebrations": True, "reduce_motion": False}
    assert client.put("/api/me/settings", json={"theme": "pink"}, headers=h(me)).status_code == 422


def test_account_update(client):
    me = signup(client, "Ana")
    r = client.put("/api/me/account", json={"name": "Ana Cruz", "bio": "Thesis on sleep and study habits"}, headers=h(me))
    assert r.status_code == 200 and r.json()["name"] == "Ana Cruz" and r.json()["bio"] == "Thesis on sleep and study habits"
    assert client.put("/api/me/account", json={"name": "  "}, headers=h(me)).status_code == 422
    assert client.put("/api/me/account", json={"bio": "x" * 161}, headers=h(me)).status_code == 422


PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 100).decode()


def test_photo_set_shown_and_removed(client):
    me = signup(client, "Ana")
    r = client.put("/api/me/photo", json={"data_url": PNG}, headers=h(me))
    assert r.status_code == 200 and r.json()["photo"] == PNG
    make_study(client, me["id"])
    other = signup(client, "Bea")
    feed = client.get("/api/feed", headers=h(other)).json()
    assert feed[0]["post"]["author"]["photo"] == PNG
    assert client.delete("/api/me/photo", headers=h(me)).json()["photo"] is None


def test_photo_rejects_bad_input(client):
    me = signup(client, "Ana")
    bad = ["data:text/html;base64,PGI+", "javascript:alert(1)", "data:image/png;base64,@@@",
           "data:image/svg+xml;base64," + base64.b64encode(b"<svg/>").decode()]
    for url in bad:
        assert client.put("/api/me/photo", json={"data_url": url}, headers=h(me)).status_code == 422, url
    big = "data:image/jpeg;base64," + base64.b64encode(b"0" * 400_001).decode()
    assert client.put("/api/me/photo", json={"data_url": big}, headers=h(me)).status_code == 413


def test_csv_lists_stimulus_names(client):
    owner = signup(client, name="Ana")
    study = make_study(client, owner["id"], stimuli=[
        {"id": "st1", "kind": "photo", "name": "a.png", "data_url": "x"},
        {"id": "st2", "kind": "model", "name": "proto.glb", "data_url": "x"},
    ])
    r = client.get(f"/api/studies/{study.id}/export.csv", headers=h(owner))
    assert "Stimuli: a.png; proto.glb" in r.text


def test_csv_without_stimuli_unchanged(client):
    owner = signup(client, name="Ana")
    study = make_study(client, owner["id"])
    r = client.get(f"/api/studies/{study.id}/export.csv", headers=h(owner))
    assert "Stimuli" not in r.text
