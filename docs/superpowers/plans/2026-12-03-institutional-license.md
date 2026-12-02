# Institutional License Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the app show what the business model sells: a university pays a yearly license, Respondee becomes its official research participation tool, and every result proves its respondents are verified students of that university.

**Architecture:** Licenses live in the in-memory `Store` keyed by university domain, read through `universities.license_of()`. A response records at submit time whether its respondent confirmed their school email, so the results and the printed report can state "N of M respondents are verified <school> students" even after accounts are deleted. The UI shows an "Official research platform" mark wherever a licensed university appears. Product copy says "research", not "thesis".

**Tech Stack:** Python 3.11, FastAPI, Pydantic v2, pytest (backend); React 19 + Vite, plain CSS (frontend).

**Spec:** Business model section of the Project Brief, https://claude.ai/artifact/XQBvuEhuSo55noYUPNtMd3 (Dec 3, 2026), plus the decisions below.

## Decisions to confirm before starting

1. **A license does not gate access.** Recognised universities without a license keep working exactly as today. An active license adds the "Official research platform" mark. Gating comes later, once pricing is tested in a pilot.
2. **BatStateU gets a pilot license in the seed data,** valid 180 days from server start, so the demo shows the official mark.
3. **"Verified" means the account confirmed its school email:** a sign-up code (`/api/auth/verify`) or Google with `email_verified`. Demo sign-in (`/api/signup`) and seeded sample users are not verified.

## Global Constraints

- Tiers, exactly: `pilot`, `campus`, `university`, `system`.
- A license is active when `until` (ISO date) is on or after today in Philippine time (UTC+8).
- Mark text, exactly: `Official research platform`.
- Results line, exactly: `{verified} of {total} respondents are verified {short} students.` `{short}` is the university's short name, e.g. `BatStateU`.
- Print report row: label `Verified respondents`, value `{verified} of {total} confirmed a {short} email`.
- Copy says "research" or "research paper", never "thesis", in user-facing text and AI prompts. Leave user-typed data in tests alone.
- No new dependencies.

## Review Focus

1. **License that ended yesterday:** `until` earlier than today in PH time must read as inactive, including just after midnight UTC+8. Tested in Task 1.
2. **Unrecognised domain:** setting a license for a domain that isn't a recognised university must return 404, not create a phantom university. Tested in Task 1.
3. **Respondent deleted their account:** the verified count must not change after deletion, because `verified` is stored on the response. Tested in Task 2.
4. **Sample responses:** seeded responses never count as verified, and the total excludes them. Tested in Task 2.
5. **Study with zero real responses:** the results line must not say "0 of 0 … verified" as if that were a guarantee. Hide the line when `total == 0`. Tested in Task 2 (API) and checked by hand in Task 3.

---

### Task 1: Licenses in the backend

**Files:**
- Modify: `backend/app/store.py` (add `licenses` to `Store.__init__`)
- Modify: `backend/app/universities.py` (add `TIERS`, `license_of`)
- Modify: `backend/app/communities.py:29-34` (`school_info` adds `official`)
- Modify: `backend/app/admin.py` (license routes, `license` in `GET /api/admin/universities`)
- Modify: `backend/app/main.py` (`/api/universities/lookup` returns `official`)
- Modify: `backend/app/seed.py` (BatStateU pilot license)
- Create: `backend/tests/test_licenses.py`
- Modify: `backend/tests/test_universities.py` (lookup dict gains `"official"`)

**Interfaces:**
- Produces: `Store.licenses: dict[str, dict]`, domain to `{"tier": str, "until": "YYYY-MM-DD"}`
- Produces: `universities.license_of(store, domain: str) -> dict | None`, returning `{"tier", "until", "active": bool}`, or None when there is no license. A `store` of None falls back to `_active_store`, like `find`.
- Produces: `communities.school_info(community)["official"] -> bool`, true only for an active license
- Produces: `PUT /api/admin/universities/{domain}/license` with body `{"tier": Literal[TIERS], "until": date}`, returning the admin university row. `DELETE` on the same path removes it. Both are audit-logged as `set_license` and `remove_license`.

- [ ] **Step 1: Write the failing tests** in `backend/tests/test_licenses.py`:

```python
from datetime import date, timedelta
from app import universities

def test_no_license_is_none(client):
    assert universities.license_of(client.app.state.store, "up.edu.ph") is None

def test_active_and_expired(client):
    store = client.app.state.store
    store.licenses["up.edu.ph"] = {"tier": "campus", "until": (date.today() + timedelta(days=1)).isoformat()}
    assert universities.license_of(store, "up.edu.ph")["active"] is True
    store.licenses["up.edu.ph"]["until"] = (date.today() - timedelta(days=2)).isoformat()
    assert universities.license_of(store, "up.edu.ph")["active"] is False

def test_admin_sets_and_removes_license(client):  # admin = signup(client, "Boss", email="boss@g.batstate-u.edu.ph")
    # PUT {"tier": "university", "until": <today+365>} → 200, row["license"]["tier"] == "university"
    # lookup for a @g.batstate-u.edu.ph email → "official" is True
    # DELETE → 200, lookup "official" is False; audit has set_license then remove_license

def test_license_unknown_domain_404(client):
    # PUT on "dlsu.edu.ph" → 404; store.licenses has no "dlsu.edu.ph"

def test_bad_tier_422(client):
    # PUT {"tier": "gold", ...} → 422

def test_non_admin_403(client):
    # a regular signup user calling PUT → 403
```

Also update `test_lookup_batstateu_subdomain` in `test_universities.py`: the expected dict gains `"official": False`. Tests use `seed=False`, so there is no license.

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd backend && .venv/bin/pytest tests/test_licenses.py tests/test_universities.py -q`
Expected: FAIL. `license_of` doesn't exist and the lookup has no `official` key.

- [ ] **Step 3: Implement.** "Today" is `datetime.now(timezone(timedelta(hours=8))).date()` (the same PH offset as `main.PH`). Compare `date.fromisoformat(until) >= today`. The admin route checks `communities.universities.find(store, domain)` first and returns 404 for an unknown domain. Seed: `store.licenses["batstate-u.edu.ph"] = {"tier": "pilot", "until": (today + 180 days).isoformat()}`.

- [ ] **Step 4: Run the full suite**

Run: `cd backend && .venv/bin/pytest -q`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app backend/tests
git commit -m "feat(license): institutional licenses per university with an official mark"
```

### Task 2: Verified respondents on results and exports

**Files:**
- Modify: `backend/app/store.py` (`User.email_verified: bool = False`, `Response.verified: bool = False`)
- Modify: `backend/app/main.py`:
  - `verify_email` and `google_login` (through `find_or_create`) set `email_verified=True`. Demo `/api/signup` doesn't.
  - `respond` stores `verified=user.email_verified`.
  - The `results` and `export` responses gain `"verification"`.
- Modify: `backend/app/analysis.py` (add `verification`)
- Create: `backend/tests/test_verification.py`

**Interfaces:**
- Consumes: `communities.school_info(community)` with `short` and `official` (Task 1)
- Produces: `analysis.verification(study, responses: list[Response]) -> dict`, returning `{"verified": int, "total": int, "short": str, "official": bool}`. `total` counts non-sample responses with status not `rejected`. `verified` counts the subset with `r.verified`.
- Produces: `GET /api/studies/{id}/results` and `GET /api/studies/{id}/export` JSON key `"verification"` with that dict.

- [ ] **Step 1: Write the failing tests** in `backend/tests/test_verification.py`:

```python
def test_code_signup_marks_verified(client):
    # signup + verify (see test_auth_password.register) → store user.email_verified is True

def test_demo_signup_not_verified(client):
    # conftest.signup (uses /api/signup) → email_verified is False

def test_results_count_only_verified_real_responses(client):
    # owner + study; one verified respondent (set store user.email_verified=True before answering)
    # and one unverified; answer both; mark responses valid
    # results["verification"] == {"verified": 1, "total": 2, "short": "BatStateU", "official": False}

def test_sample_and_rejected_excluded(client):
    # add a Response(sample=True, verified=False) and a rejected verified one → total unchanged

def test_count_survives_account_deletion(client):
    # verified respondent answers, deletes account (POST /api/me/delete {"confirm": true}) → verified count unchanged

def test_zero_real_responses(client):
    # new study → verification == {"verified": 0, "total": 0, ...}
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `cd backend && .venv/bin/pytest tests/test_verification.py -q`
Expected: FAIL with `KeyError: 'verification'`, plus an `AttributeError` on `email_verified`.

- [ ] **Step 3: Implement the fields, `analysis.verification`, and the two response keys**

- [ ] **Step 4: Run the full suite**

Run: `cd backend && .venv/bin/pytest -q`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app backend/tests
git commit -m "feat(results): state how many respondents are verified students"
```

### Task 3: Show the official mark and the verified line

**Files:**
- Modify: `frontend/src/views/Results.jsx:83-86` (chip row; the line under the stat panels)
- Modify: `frontend/src/views/PrintReport.jsx:22-28` (meta row)
- Modify: `frontend/src/views/SignUp.jsx` (`UniversityBadge` note when `uni.official`)
- Modify: `frontend/src/views/Settings.jsx` (`Account` university row)
- Modify: `frontend/src/views/admin/AdminApp.jsx:186-203` (license chip and tier/until form per row)

**Interfaces:**
- Consumes: `data.verification` from results and export (Task 2). `official` from the lookup and from `me.university.official`. `user_out` must pass `official` inside `university`, a one-line addition in `main.user_out`, made in this task. Admin license routes from Task 1.

- [ ] **Step 1: Results.** Add a chip `Official research platform` when `verification.official`. Under the stat panels, show the exact Global Constraints line, only when `verification.total > 0`.
- [ ] **Step 2: PrintReport.** Add the `Verified respondents` row with the exact value from Global Constraints, only when `total > 0`.
- [ ] **Step 3: SignUp and Account.** On the badge note, show `Official research platform` when official. Otherwise keep `Your university community`. In the Account university row, append ` · Official research platform` when official.
- [ ] **Step 4: Admin Universities.** Each row shows the tier and `until` as a chip, or `No license`. Add a small form (tier select, date input, Save and Remove buttons) that calls the Task 1 routes and reloads.
- [ ] **Step 5: Verify**

Run: `cd frontend && npx vite build`
Expected: `✓ built`.

Then run the app (backend `uvicorn app.main:app --port 8000`, frontend `npm run dev`). Log in as the seeded researcher and open a study's results. Expected: the chip shows, and the line reads `N of M respondents are verified BatStateU students.` On a new study with no responses, the line is absent.

- [ ] **Step 6: Commit**

```bash
git add frontend/src
git commit -m "feat(frontend): official platform mark and verified respondents line"
```

### Task 4: Say "research", not "thesis"

**Files:**
- Modify: `frontend/src/views/Landing.jsx:45,113`
- Modify: `frontend/src/components/HeroDemo.tsx:86`
- Modify: `backend/app/seed.py:31,148`
- Modify: `backend/app/ads.py:12`
- Modify: `backend/app/ai.py:35`
- Modify: `PRODUCT.md` (Positioning: institutional license, official research participation tool, verified respondents; drop "thesis" framing)

- [ ] **Step 1: Replace the wording.**
  - Landing headline: `Stuck finding people for your research?`
  - FAQ: `…to earn the tokens for their own research.`
  - HeroDemo and seed captions: `research` in place of `thesis`.
  - Ad title: `Research paper binding in 24 hours`.
  - AI prompt line 35: `numbered findings in research-paper style`.
- [ ] **Step 2: Verify**

Run: `grep -rniw "thesis" frontend/src backend/app`
Expected: no output.

Run: `cd backend && .venv/bin/pytest -q && cd ../frontend && npx vite build`
Expected: all pass, `✓ built`.

- [ ] **Step 3: Commit**

```bash
git add frontend/src backend/app PRODUCT.md
git commit -m "copy: research, not thesis; product record states the license model"
```
