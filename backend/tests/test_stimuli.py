import base64

from app import stimuli

PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 20).decode()
GLB = "data:model/gltf-binary;base64," + base64.b64encode(b"glTF" + b"0" * 20).decode()


def test_accepts_png_photo():
    assert stimuli.check("photo", "screen.png", PNG) is None


def test_rejects_photo_with_model_bytes():
    assert stimuli.check("photo", "x.png", GLB) == "That image couldn't be read"


def test_accepts_glb():
    assert stimuli.check("model", "proto.glb", GLB) is None


def test_rejects_non_glb_name():
    assert stimuli.check("model", "proto.obj", GLB) is not None


def test_rejects_oversize_photo():
    big = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 400_001).decode()
    assert stimuli.check("photo", "big.png", big) == "Photo is too large"


def test_count_limits():
    photos = [{"kind": "photo"}] * 5
    assert stimuli.count_error(photos, "photo") is not None
    assert stimuli.count_error([{"kind": "model"}], "model") is not None
    assert stimuli.count_error([], "model") is None


# ---- Task 2: store field and study API ----
from app.store import Response  # noqa: E402
from conftest import h, make_study, signup  # noqa: E402
from test_publish import study_body  # noqa: E402


def with_stimuli(body, items):
    return {**body, "stimuli": items}


def photo_item(name="a.png", data_url=PNG):
    return {"kind": "photo", "name": name, "data_url": data_url}


def test_publish_with_stimuli_returns_them(client):
    user = signup(client, name="Ana")
    r = client.post("/api/studies", json=with_stimuli(study_body(budget=10), [photo_item()]), headers=h(user))
    assert r.status_code == 200, r.text
    assert r.json()["stimuli"][0]["name"] == "a.png"
    assert r.json()["stimuli"][0]["kind"] == "photo"


def test_sixth_photo_rejected(client):
    user = signup(client, name="Ana")
    items = [photo_item(f"{i}.png") for i in range(6)]
    assert client.post("/api/studies", json=with_stimuli(study_body(), items), headers=h(user)).status_code == 422


def test_publish_rejects_bad_photo_without_debit(client):
    user = signup(client, name="Ana")
    before = client.app.state.store.users[user["id"]].balance
    bad = photo_item(data_url=GLB)
    r = client.post("/api/studies", json=with_stimuli(study_body(), [bad]), headers=h(user))
    assert r.status_code == 422
    assert client.app.state.store.users[user["id"]].balance == before


def test_add_then_delete_before_responses(client):
    user = signup(client, name="Ana")
    study = make_study(client, user["id"])
    r = client.post(f"/api/studies/{study.id}/stimuli", json=photo_item(), headers=h(user))
    assert r.status_code == 200, r.text
    assert len(r.json()["stimuli"]) == 1
    sid = r.json()["stimuli"][0]["id"]
    r = client.delete(f"/api/studies/{study.id}/stimuli/{sid}", headers=h(user))
    assert r.status_code == 200 and r.json()["stimuli"] == []


def test_add_blocked_after_response(client):
    user = signup(client, name="Ana")
    study = make_study(client, user["id"])
    client.app.state.store.responses["x"] = Response("x", study.id, "someone", {}, 50, [], "valid")
    r = client.post(f"/api/studies/{study.id}/stimuli", json=photo_item(), headers=h(user))
    assert r.status_code == 409


def test_non_owner_cannot_add(client):
    owner = signup(client, name="Ana")
    other = signup(client, name="Bo")
    study = make_study(client, owner["id"])
    r = client.post(f"/api/studies/{study.id}/stimuli", json=photo_item(), headers=h(other))
    assert r.status_code == 403


# ---- attachments only for people taking part ----
def _study_with_photo(client, owner):
    return make_study(client, owner["id"], stimuli=[{"id": "st1", "kind": "photo", "name": "a.png", "data_url": PNG}])


def test_attachments_hidden_before_consent(client):
    owner, me = signup(client, name="Ana"), signup(client, name="Bo")
    s = _study_with_photo(client, owner)
    d = client.get(f"/api/studies/{s.id}", headers=h(me)).json()
    assert "stimuli" not in d
    assert d["stimulus_count"] == 1


def test_owner_sees_attachments(client):
    owner = signup(client, name="Ana")
    s = _study_with_photo(client, owner)
    assert client.get(f"/api/studies/{s.id}", headers=h(owner)).json()["stimuli"][0]["name"] == "a.png"


def test_start_returns_attachments(client):
    owner, me = signup(client, name="Ana"), signup(client, name="Bo")
    s = _study_with_photo(client, owner)
    r = client.post(f"/api/studies/{s.id}/start", json={"consent": True}, headers=h(me))
    assert r.json()["stimuli"][0]["name"] == "a.png"
    assert client.get(f"/api/studies/{s.id}", headers=h(me)).json()["stimuli"][0]["name"] == "a.png"
