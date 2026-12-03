import os

os.environ["SUPABASE_DB_URL"] = ""  # before app.main loads .env: tests never touch the real database

from datetime import date, timedelta

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.store import Question, Study

def in_days(n: int) -> str:
    """ISO date n days from today, so fixtures never fall past their deadline."""
    return (date.today() + timedelta(days=n)).isoformat()


def years_ago(n: int, days: int = 0) -> str:
    """ISO date n years (and `days` more days) before today; Feb 29 falls back to Feb 28."""
    t = date.today()
    try:
        d = t.replace(year=t.year - n)
    except ValueError:
        d = t.replace(year=t.year - n, day=28)
    return (d - timedelta(days=days)).isoformat()


CICS = "College of Informatics and Computing Sciences"
# Step-1 request body. `age` and `program_field` are what the server stores; the API ignores them on input,
# and unit tests of stored profiles (matching, tags) read them.
DEFAULT_PROFILE = {
    "birth_date": years_ago(20, days=30),
    "sex": "F",
    "campus": "Alangilan",
    "college": CICS,
    "program": "BS Information Technology",
    "year_level": 3,
    "age": 20,
    "program_field": "Information Technology",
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
    monkeypatch.setenv("RESPONDEE_LIVE_AI", "1")  # existing AI tests exercise the live path; demo tests clear it
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.delenv("SUPABASE_DB_URL", raising=False)  # tests never touch the real database
    monkeypatch.setenv("RESPONDEE_ADMIN_EMAILS", "boss@g.batstate-u.edu.ph, Chief@up.edu.ph")


@pytest.fixture
def client():
    return TestClient(create_app(seed=False))


def h(user):
    return {"X-User-Id": user["id"]}


def agree(client, study_id, user):
    """Record consent the way the start screen does, without starting the timer."""
    client.app.state.store.consents[(study_id, user["id"])] = 0.0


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
        deadline=in_days(30), required_respondents=5, budget=10, reward=2, held=10,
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
