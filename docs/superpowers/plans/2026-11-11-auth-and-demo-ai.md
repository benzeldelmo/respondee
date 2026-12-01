# Auth and Demo AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students sign up and log in with Google (university accounts only) or email and password, with forgot-password and reset. All AI features return labelled demo output unless `RESPONDEE_LIVE_AI=1`.

**Architecture:** Password hashing and reset tokens live in a new `backend/app/passwords.py` (standard library `hashlib.scrypt`). Auth routes are added in `main.py` beside the existing Google route. AI demo output lives in `backend/app/ai_demo.py`; the AI routes choose demo or live output. Frontend adds email/password forms, a forgot page and a reset page.

**Tech Stack:** FastAPI, pydantic v2, pytest, `hashlib.scrypt`, `secrets`; React 19, Vite, plain CSS.

**Spec:** `docs/superpowers/specs/2026-11-11-auth-and-demo-ai-design.md`

## Global Constraints

- Password minimum 8 characters, no other rules.
- Reset token lifetime 30 minutes, one use.
- Reset link is in the response only when `RESPONDEE_DEV_AUTH=1`; otherwise it goes to the server log only.
- `RESPONDEE_LIVE_AI=1` re-enables the live Gemini path. Default is demo.
- Google sign-in and `communities.signup_error` stay unchanged.
- One account per email. Google sign-in with an existing password account logs into that account.
- No new dependencies in `requirements.txt`.

## Review Focus

1. Login with an unknown email and with a wrong password → the same 401 message, so emails cannot be enumerated.
2. Forgot password for an unknown email → same 200 response and no token created.
3. Reset token used twice, or after 30 minutes → 400, password unchanged.
4. Reset → all old sessions for that user stop working.
5. Demo AI endpoint called with no Gemini key and no `RESPONDEE_LIVE_AI` → demo output with `"demo": true`, no network call, no token charged.

---

### Task 1: Password hashing and reset tokens

**Files:**
- Create: `backend/app/passwords.py`
- Modify: `backend/app/store.py` (`User`: add `password_hash: str | None = None`; `Store`: add `reset_tokens: dict[str, dict] = {}`)
- Test: `backend/tests/test_passwords.py`

**Interfaces:**
- Produces:
  - `def hash_password(password: str) -> str` returns `"scrypt$<salt_hex>$<hash_hex>"`
  - `def check_password(password: str, stored: str | None) -> bool`
  - `def new_reset_token(store, user_id: str, now: float) -> str` stores `{user_id, expires_at: now + 1800, used: False}` and returns the token
  - `def use_reset_token(store, token: str, now: float) -> str | None` returns `user_id` and marks used, or None if missing, used or expired

- [ ] **Step 1: Write failing tests**

```python
from app import passwords
from app.store import Store

def test_hash_and_check():
    stored = passwords.hash_password("correct horse")
    assert passwords.check_password("correct horse", stored)
    assert not passwords.check_password("wrong", stored)
    assert not passwords.check_password("x", None)

def test_reset_token_once():
    s = Store()
    t = passwords.new_reset_token(s, "u1", now=1000.0)
    assert passwords.use_reset_token(s, t, now=1001.0) == "u1"
    assert passwords.use_reset_token(s, t, now=1002.0) is None

def test_reset_token_expires():
    s = Store()
    t = passwords.new_reset_token(s, "u1", now=1000.0)
    assert passwords.use_reset_token(s, t, now=1000.0 + 1801) is None
```

- [ ] **Step 2: Run, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_passwords.py -q`
Expected: FAIL `ModuleNotFoundError: app.passwords`

- [ ] **Step 3: Implement**

Use `secrets.token_bytes(16)` for salt, `hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)`. Compare with `hmac.compare_digest`. Tokens via `secrets.token_urlsafe(24)`.

- [ ] **Step 4: Run, expect PASS**

Run: `cd backend && .venv/bin/pytest tests/test_passwords.py -q`
Expected: 3 passed

- [ ] **Step 5: Commit**

```bash
git add backend/app/passwords.py backend/app/store.py backend/tests/test_passwords.py
git commit -m "feat(auth): password hashing and one-use reset tokens"
```

---

### Task 2: Sign-up, log-in, forgot and reset routes

**Files:**
- Modify: `backend/app/main.py` (new models `EmailSignupIn`, `LoginIn`, `ForgotIn`, `ResetIn`; new routes beside `google_login`; `signup` dev route stays in place as the demo email-only path until the frontend switches over, then removed in Task 4)
- Test: `backend/tests/test_auth_password.py`

**Interfaces:**
- Consumes: `passwords.hash_password`, `check_password`, `new_reset_token`, `use_reset_token`; `communities.signup_error`; `start_session`; `find_or_create`.
- Produces:
  - `POST /api/auth/signup` `{email, password, name}` → session dict (`token`, `user`). 409 on duplicate email. 422 on password under 8 characters (pydantic `min_length=8`).
  - `POST /api/auth/login` `{email, password}` → session dict. 401 `"Email or password is incorrect"` for both unknown email and wrong password.
  - `POST /api/auth/forgot` `{email}` → `{"ok": true, "message": "If that account exists, a reset link is on its way."}`; when `RESPONDEE_DEV_AUTH=1` and the account exists, also `"reset_link": "/#/reset?token=<token>"`. The link is logged with `print(...)` otherwise.
  - `POST /api/auth/reset` `{token, password}` → session dict. 400 `"That reset link is invalid or expired"`. Ends all sessions for the user (`store.sessions` entries whose value is the user id).

- [ ] **Step 1: Write failing tests**

```python
def test_signup_then_login(client):
    r = client.post("/api/auth/signup", json={"email": "ana@g.batstate-u.edu.ph", "password": "longpass1", "name": "Ana"})
    assert r.status_code == 200 and r.json()["token"]
    r = client.post("/api/auth/login", json={"email": "ana@g.batstate-u.edu.ph", "password": "longpass1"})
    assert r.status_code == 200

def test_login_errors_are_identical(client):
    client.post("/api/auth/signup", json={"email": "ana@g.batstate-u.edu.ph", "password": "longpass1", "name": "Ana"})
    wrong = client.post("/api/auth/login", json={"email": "ana@g.batstate-u.edu.ph", "password": "nope"})
    unknown = client.post("/api/auth/login", json={"email": "bo@g.batstate-u.edu.ph", "password": "nope"})
    assert wrong.status_code == unknown.status_code == 401
    assert wrong.json() == unknown.json()

def test_non_university_email_refused(client):
    r = client.post("/api/auth/signup", json={"email": "ana@gmail.com", "password": "longpass1", "name": "Ana"})
    assert r.status_code in (400, 403)

def test_duplicate_signup_409(client):
    body = {"email": "ana@g.batstate-u.edu.ph", "password": "longpass1", "name": "Ana"}
    client.post("/api/auth/signup", json=body)
    assert client.post("/api/auth/signup", json=body).status_code == 409

def test_forgot_same_response_for_unknown_email(client):
    a = client.post("/api/auth/forgot", json={"email": "nobody@g.batstate-u.edu.ph"})
    assert a.status_code == 200 and "reset_link" not in a.json()

def test_reset_changes_password_and_ends_sessions(client):
    body = {"email": "ana@g.batstate-u.edu.ph", "password": "longpass1", "name": "Ana"}
    old = client.post("/api/auth/signup", json=body).json()["token"]
    link = client.post("/api/auth/forgot", json={"email": body["email"]}).json()["reset_link"]
    token = link.split("token=")[1]
    assert client.post("/api/auth/reset", json={"token": token, "password": "newpass123"}).status_code == 200
    assert client.get("/api/me", headers={"Authorization": f"Bearer {old}"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": body["email"], "password": "newpass123"}).status_code == 200
    assert client.post("/api/auth/reset", json={"token": token, "password": "again1234"}).status_code == 400
```

Set `RESPONDEE_DEV_AUTH=1` (already set by the `_env` fixture in `conftest.py`) for the `reset_link` assertions.

- [ ] **Step 2: Run, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_auth_password.py -q`
Expected: FAIL (404 on the new routes)

- [ ] **Step 3: Implement**

Use `communities.signup_error(email)` for the domain check on signup, login does not re-check it. Suspended users (`user.suspended`) get 403 on login and reset, with the same message used in `signup`. Reset ends sessions with `for tok, uid in list(store.sessions.items()): if uid == user.id: del store.sessions[tok]`.

- [ ] **Step 4: Run, expect PASS, then whole suite**

Run: `cd backend && .venv/bin/pytest -q`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app/main.py backend/tests/test_auth_password.py
git commit -m "feat(auth): email and password sign-up, log-in, forgot and reset"
```

---

### Task 3: Demo AI output

**Files:**
- Create: `backend/app/ai_demo.py` (fixed outputs)
- Modify: `backend/app/main.py` (`/api/eligibility/parse`, `/api/ai/import-questions`, `/api/studies/{id}/insights` choose demo or live by `RESPONDEE_LIVE_AI`)
- Test: `backend/tests/test_ai_demo.py`

**Interfaces:**
- Produces:
  - `ai_demo.criteria() -> dict` returns a fixed criteria dict in the same shape `ai.parse_eligibility` returns (copy its keys from `ai.DEFAULT_CRITERIA`).
  - `ai_demo.questions() -> dict` returns `{"title": "Sample questionnaire", "questions": [...]}` with 3 questions in the shape `ai.clean_questions` returns.
  - `ai_demo.summary() -> str` returns a fixed short paragraph ending with "This is demo output."
- `main.py`: when `RESPONDEE_LIVE_AI != "1"`, each route returns `{**demo_output, "demo": true}` (for the summary route, `{"summary": ..., "cost": INSIGHT_COST, "demo": true}`) and does not call `ai.*` and does not debit tokens for insights.

- [ ] **Step 1: Write failing tests**

```python
def test_parse_returns_demo(client, monkeypatch):
    monkeypatch.delenv("RESPONDEE_LIVE_AI", raising=False)
    monkeypatch.setattr("app.ai.parse_eligibility", lambda text: (_ for _ in ()).throw(AssertionError("live call")))
    user = signed_in_student(client)
    r = client.post("/api/eligibility/parse", json={"text": "IT students 18-25"}, headers=h(user))
    assert r.status_code == 200 and r.json()["demo"] is True

def test_insights_demo_costs_nothing(client, monkeypatch):
    monkeypatch.delenv("RESPONDEE_LIVE_AI", raising=False)
    user, study = published_study_with_response(client)
    before = client.get("/api/wallet", headers=h(user)).json()["balance"]
    r = client.post(f"/api/studies/{study['id']}/insights", headers=h(user))
    assert r.json()["demo"] is True
    assert client.get("/api/wallet", headers=h(user)).json()["balance"] == before
```

- [ ] **Step 2: Run, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_ai_demo.py -q`
Expected: FAIL (`demo` key missing)

- [ ] **Step 3: Implement**

Add a helper `def live() -> bool: return os.environ.get("RESPONDEE_LIVE_AI") == "1"` in `main.py`. Each AI route branches on it. Demo summary is stored on `study.insight` like the live one.

- [ ] **Step 4: Run, expect PASS, then whole suite**

Run: `cd backend && .venv/bin/pytest -q`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app backend/tests
git commit -m "feat(ai): labelled demo output by default, live with RESPONDEE_LIVE_AI=1"
```

---

### Task 4: Frontend sign-up, log-in, forgot and reset

**Files:**
- Modify: `frontend/src/views/SignUp.jsx` (replace the name+email demo form with: university email check (existing lookup), then "Continue with Google" and an email+password form)
- Create: `frontend/src/views/Login.jsx` (email+password, "Forgot password?" link)
- Create: `frontend/src/views/Forgot.jsx` (email form; in demo shows `reset_link` on screen as a link)
- Create: `frontend/src/views/Reset.jsx` (new password + confirm, reads `token` from the hash query)
- Modify: `frontend/src/router.js` (routes `#/login`, `#/forgot`, `#/reset`)
- Modify: `frontend/src/App.jsx` (public routes)
- Modify: `frontend/src/api.js` (no change expected; use `api`)
- Modify: `frontend/src/styles.css` (append `.auth-*` rules only if no existing class fits)

**Interfaces:**
- Consumes: `POST /api/auth/signup`, `/api/auth/login`, `/api/auth/forgot`, `/api/auth/reset`, `/api/auth/google`.
- On success: `localStorage.setItem('session', data.token)` and `localStorage.setItem('userId', data.user.id)`, then the same `signedIn(...)` path SignUp uses today.

- [ ] **Step 1: Build the forms**

Email+password forms show server errors from `api()` as text. Confirm password must match before sending. Both sign-up and log-in show the same "Email or password is incorrect" text from the server.

- [ ] **Step 2: Remove the old demo-only sign-up call**

Delete the `api('/signup', ...)` call from `SignUp.jsx`. Keep `/api/signup` in the backend until Task 2's tests are green, then delete the route and its tests in this same task.

- [ ] **Step 3: Verify in the browser**

Run: `cd frontend && npm run dev`. Sign up with a `@g.batstate-u.edu.ph` email, log out, log in, forgot password, follow the link on screen, set new password, log in with it. Expect no console errors at 390 px and 1440 px.
Run: `cd frontend && npx vite build && npm run contrast`.
Expected: build succeeds; contrast passes.

- [ ] **Step 4: Commit**

```bash
git add frontend/src backend/app backend/tests
git commit -m "feat(auth): sign-up, log-in and reset screens; remove email-only demo sign-up"
```

---

## Verification (before handing over)

- `cd backend && .venv/bin/pytest -q` all pass.
- `cd frontend && npx vite build` succeeds.
- Manual: sign up, log in, forgot, reset, log in again; AI parse, import and insights return demo output with no tokens charged.
