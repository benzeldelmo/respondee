import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.store import Question, Study

DEFAULT_PROFILE = {
    "age": 20,
    "sex": "F",
    "city": "Batangas City",
    "province": "Batangas",
    "region": "CALABARZON",
    "program": "BS Information Technology",
    "program_field": "Information Technology",
    "year_level": 3,
}

MORE = {
    "traits": ["Full-time student"],
    "interests": ["Information Technology", "Education"],
    "languages": ["Filipino", "English"],
    "answered_before": False,
    "conducted_before": False,
}

ANY = {"courses": [], "year_levels": [], "age_min": None, "age_max": None, "sex": [],
       "programs": [], "levels": [], "traits_any": [], "employed": None, "languages_any": [],
       "public_only": None, "sensitive": {}}


@pytest.fixture(autouse=True)
def _env(monkeypatch):
    monkeypatch.setenv("RESPONDEE_DEV_AUTH", "1")
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("RESPONDEE_OPEN_SCHOOLS", raising=False)


@pytest.fixture
def client():
    return TestClient(create_app(seed=False))


def h(user):
    return {"X-User-Id": user["id"]}


def signup(client, name="Ana", email=None, profile=True, profile_data=None, more=False):
    email = email or f"{name.lower()}@g.batstate-u.edu.ph"
    r = client.post("/api/signup", json={"email": email, "name": name})
    assert r.status_code == 200, r.text
    user = r.json()
    if profile:
        r = client.put("/api/me/profile", json=profile_data or DEFAULT_PROFILE, headers=h(user))
        assert r.status_code == 200, r.text
        user = r.json()
        if more:
            r = client.put("/api/me/profile/more", json=MORE, headers=h(user))
            assert r.status_code == 200, r.text
            user = r.json()
    return user


def make_study(client, owner_id, **overrides):
    store = client.app.state.store
    sid = store.new_id("s")
    fields = dict(
        id=sid, owner_id=owner_id, title="T", abstract="A", category="Information Technology",
        deadline="2026-12-01", required_respondents=5, budget=10, reward=2, held=10,
        eligibility_text="", criteria=dict(ANY),
        questions=[
            Question(id="q1", type="mc", text="Q1", options=["Yes", "No"]),
            Question(id="q2", type="likert", text="Q2"),
            Question(id="q3", type="likert", text="Q3"),
        ],
    )
    fields["community"] = store.users[owner_id].community if owner_id in store.users else "batstate-u.edu.ph"
    fields.update(overrides)
    study = Study(**fields)
    store.studies[sid] = study
    return study
