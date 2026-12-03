import json

from app import persistence
from app.main import create_app


def test_snapshot_round_trip_keeps_every_type():
    store = create_app(seed=True).state.store
    store.starts[("s1", "u1")] = 12.5
    store.ad_claims.add(("u1", "ad1", 3))
    data = json.loads(json.dumps(persistence.dump(store)))
    copy = create_app(seed=False).state.store
    persistence.load(copy, data)
    assert persistence.dump(copy) == persistence.dump(store)
    study = next(iter(copy.studies.values()))
    assert isinstance(study.hearts, set) and type(study.questions[0]).__name__ == "Question"
    assert copy.starts[("s1", "u1")] == 12.5 and ("u1", "ad1", 3) in copy.ad_claims
    assert copy.new_id("x") == store.new_id("x")  # ids keep counting from where they were


def test_load_refuses_unknown_types():
    store = create_app(seed=False).state.store
    bad = {"users": {"__dc__": "os.system", "f": {}}}
    try:
        persistence.load(store, bad)
    except ValueError:
        return
    raise AssertionError("unknown type was loaded")


def test_off_without_database_url(monkeypatch):
    monkeypatch.delenv("SUPABASE_DB_URL", raising=False)
    assert persistence.enabled() is False
