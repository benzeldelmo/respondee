"""Keeps the whole Store in one Supabase Postgres row, so data survives restarts and is shared by every server copy.

On when SUPABASE_DB_URL is set. Each API request reloads the row if another copy changed it; a request that can
change data locks the row, runs, and saves the new snapshot before the lock is released.

shortcut: one JSON snapshot for the whole app, saved on every write. Fine for a pilot (thousands of rows);
move to real tables when the snapshot passes a few MB or writes start queueing behind each other.
"""
import itertools
import json
import os
from dataclasses import fields, is_dataclass

from .store import (AuditEntry, Comment, ContactMessage, Question, Report, Response, Store, Study, Txn,
                    UniversityRequest, User)

TYPES = {c.__name__: c for c in (AuditEntry, Comment, ContactMessage, Question, Report, Response, Study, Txn,
                                 UniversityRequest, User)}
TABLE = "respondee_state"


def enabled() -> bool:
    return bool(os.environ.get("SUPABASE_DB_URL"))


# --- snapshot codec: plain JSON, never pickle (a row someone edits must not be able to run code) ---

def _enc(v):
    if is_dataclass(v):
        return {"__dc__": type(v).__name__, "f": {f.name: _enc(getattr(v, f.name)) for f in fields(v)}}
    if isinstance(v, (set, frozenset)):
        return {"__set__": sorted((_enc(x) for x in v), key=json.dumps)}
    if isinstance(v, tuple):
        return {"__tuple__": [_enc(x) for x in v]}
    if isinstance(v, dict):
        if all(isinstance(k, str) and not k.startswith("__") for k in v):
            return {k: _enc(x) for k, x in v.items()}
        return {"__map__": [[_enc(k), _enc(x)] for k, x in v.items()]}
    if isinstance(v, list):
        return [_enc(x) for x in v]
    return v


def _dec(v):
    if isinstance(v, list):
        return [_dec(x) for x in v]
    if not isinstance(v, dict):
        return v
    if "__dc__" in v:
        cls = TYPES.get(v["__dc__"])
        if cls is None:
            raise ValueError(f"Unknown type in snapshot: {v['__dc__']!r}")
        return cls(**{k: _dec(x) for k, x in v["f"].items()})
    if "__set__" in v:
        return {_dec(x) for x in v["__set__"]}
    if "__tuple__" in v:
        return tuple(_dec(x) for x in v["__tuple__"])
    if "__map__" in v:
        return {_dec(k): _dec(x) for k, x in v["__map__"]}
    return {k: _dec(x) for k, x in v.items()}


def dump(store: Store) -> dict:
    nxt = next(store._ids)
    store._ids = itertools.count(nxt)  # peeking consumed one id: put it back
    out = {k: _enc(v) for k, v in vars(store).items() if k != "_ids"}
    out["_next_id"] = nxt
    return out


def load(store: Store, data: dict) -> None:
    fresh = vars(Store())  # attributes a newer build added keep their empty default
    decoded = {k: _dec(v) for k, v in data.items() if k != "_next_id"}
    store.__dict__.clear()
    store.__dict__.update({**fresh, **decoded, "_ids": itertools.count(data.get("_next_id", 1))})


# --- database ---

class Persist:
    def __init__(self, store: Store):
        self.store = store
        self.version = -1
        self.conn = None

    def _connect(self):
        import psycopg
        if self.conn is None or self.conn.closed:
            # prepare_threshold=None: Supabase's pooler (port 6543) can't keep prepared statements
            self.conn = psycopg.connect(os.environ["SUPABASE_DB_URL"], prepare_threshold=None, connect_timeout=10)
        return self.conn

    def _run(self, fn):
        """Run fn(conn) in a transaction, reconnecting once if the pooled connection went stale."""
        import psycopg
        for attempt in (1, 2):
            conn = self._connect()
            try:
                with conn.transaction():
                    return fn(conn)
            except psycopg.OperationalError:
                self.conn = None
                if attempt == 2:
                    raise

    def boot(self, seed_fn=None) -> None:
        from psycopg.types.json import Jsonb

        def go(conn):
            conn.execute(f"create table if not exists {TABLE} (id int primary key, version bigint not null, "
                         "data jsonb not null, updated_at timestamptz not null default now())")
            row = conn.execute(f"select version, data from {TABLE} where id = 1").fetchone()
            if row is None:
                if seed_fn:
                    seed_fn(self.store)
                conn.execute(f"insert into {TABLE} (id, version, data) values (1, 1, %s) on conflict (id) do nothing",
                             (Jsonb(dump(self.store)),))
                row = conn.execute(f"select version, data from {TABLE} where id = 1").fetchone()
            load(self.store, row[1])
            self.version = row[0]
        self._run(go)

    def refresh(self) -> None:
        """Before a read: pick up changes another server copy saved."""
        def go(conn):
            v = conn.execute(f"select version from {TABLE} where id = 1").fetchone()[0]
            if v != self.version:
                load(self.store, conn.execute(f"select data from {TABLE} where id = 1").fetchone()[0])
                self.version = v
        self._run(go)

    def begin_write(self) -> None:
        """Lock the row (other copies wait) and bring the store up to date before a request that may change data."""
        import psycopg
        for attempt in (1, 2):
            conn = self._connect()
            try:
                v = conn.execute(f"select version from {TABLE} where id = 1 for update").fetchone()[0]
                break
            except psycopg.OperationalError:
                self.conn = None
                if attempt == 2:
                    raise
        if v != self.version:
            load(self.store, conn.execute(f"select data from {TABLE} where id = 1").fetchone()[0])
            self.version = v

    def commit_write(self) -> None:
        from psycopg.types.json import Jsonb
        self.version = self.conn.execute(f"update {TABLE} set version = version + 1, data = %s, updated_at = now() "
                                         "where id = 1 returning version", (Jsonb(dump(self.store)),)).fetchone()[0]
        self.conn.commit()

    def abort_write(self) -> None:
        """The request failed: drop the lock and reload on the next request, since the store may hold half a change."""
        self.version = -1
        if self.conn is not None and not self.conn.closed:
            self.conn.rollback()
