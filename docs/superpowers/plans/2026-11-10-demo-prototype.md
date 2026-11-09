# Respondee Demo Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A working Respondee demo loop (publish study → matched feed → answer → tokens paid → quality flag → AI summary) for the pitch video due 2026-11-11.

**Architecture:** FastAPI backend holds all state in memory (seeded at startup) and owns every rule: tokens, eligibility, quality flags, statistics. Gemini is called only from the backend, for two jobs: free-text eligibility → JSON criteria, and computed stats → plain-language summary. A Vite React frontend talks to `/api/*` through the Vite dev proxy; the current user id lives in `localStorage` and is sent as the `X-User-Id` header.

**Tech Stack:** Python 3.11+, FastAPI, uvicorn, pydantic v2, `google-genai` SDK, python-dotenv, pytest + httpx (TestClient). React 18 + Vite, plain CSS, `lucide-react` icons, hash routing (no router library), no chart library (CSS bars).

**Design authority:** `PRODUCT.md` (product truth) and `.impeccable/surfaces/frontend-src-app-jsx.md` (direction contract). The approved composition is `.impeccable/mocks/decision/grounded-attachment.html` (desktop feed). Frontend tasks build to it.

**Spec:** `docs/superpowers/specs/2026-11-10-demo-prototype-design.md`

## Global Constraints

- Sign-up accepts only emails ending `@g.batstate-u.edu.ph` (case-insensitive). Domain check only, no verification.
- Welcome tokens: 15 at sign-up, +5 once after profile is completed.
- Publish: budget must be ≥ 2 × required respondents; full budget is held from the researcher's balance; reward per response = `budget // required_respondents`.
- AI insights cost a fixed 3 tokens, shown in the UI before confirming.
- Quality flags: completion time < 30% of estimated time, or all Likert answers identical (≥ 2 Likert questions). One response per user per study.
- Flagged reward held until researcher approves; reject returns it to the study's held budget.
- Closing a study returns unused held tokens to the researcher.
- `GEMINI_API_KEY` and `GEMINI_MODEL` read from `backend/.env`; `.env` is git-ignored; key never reaches the browser.
- Seeded responses carry `sample: true` and the UI shows a "Sample data" label wherever they appear.
- AI summary is labeled "AI-generated interpretation" and shown separately from the computed tables.
- No persistence: restart resets data.
- Every study is shown as a post: author avatar + name + course + time, the researcher's `caption`, an attached rounded study card, then heart / comment / share.
- Design tokens (exact): ground `#FFFFFF`, ink `#0F0D14`, muted `#6B6578`, line `#EBE9F0`, brand `#6D28D9`, brand-soft `#F1EBFD`, token `#FFE45C` (tokens only, nowhere else), danger `#B42318`, warning bg `#FFF4D6`. Font Figtree 400–800 (Google Fonts). Study card radius 18px; buttons are pills.
- Layout: desktop ≥ 1024px = left nav rail, 640px center timeline, right rail (token balance, categories). Below 1024px = full-width timeline, top bar with balance, bottom tab bar (Home, Explore, Create, Activity, Profile).
- Accessibility floor (ui-ux-pro-max): text contrast ≥ 4.5:1, touch targets ≥ 44×44px, visible `:focus-visible` ring in brand color, icon-only buttons have `aria-label`, `prefers-reduced-motion` disables the meter and toast animations, numeric inputs use `inputmode="numeric"`.
- Browser back works: every screen has a hash route (`#/`, `#/study/:id`, `#/create`, `#/wallet`, `#/my`, `#/results/:id`, `#/signup`, `#/onboarding`). Share copies `location.origin + "/#/study/" + id`.

## Review Focus

1. Double-click on Submit (or resubmit) → second response rejected with 409, no second payout. Test in Task 4.
2. Gemini down, key missing, or returns non-JSON → endpoint returns 502 with a readable message; no tokens charged for insights; researcher can still edit criteria by hand. Tests in Tasks 3 and 5.
3. Researcher publishes with a budget larger than their balance → 400, balance and study list unchanged. Test in Task 3.
4. Study reaches required respondents or is closed → disappears from feed and further submissions get 409. Tests in Tasks 2 and 4.
5. Researcher opens their own study → not in their feed, and submitting to it returns 403. Tests in Tasks 2 and 4.
6. Heart tapped twice fast → toggles, never double-counts; empty or 500+ char comment → 422. Tests in Task 6.

---

## File Structure

```
.gitignore                     # .env, node_modules, __pycache__, dist, .venv
README.md                      # how to run both halves
backend/
  requirements.txt
  .env.example                 # GEMINI_API_KEY=, GEMINI_MODEL=gemini-2.5-flash
  app/
    __init__.py
    main.py                    # create_app(seed: bool) + all routes
    store.py                   # dataclasses + Store (in-memory dicts)
    tokens.py                  # credit/debit + transaction log
    matching.py                # is_eligible, rank_feed
    quality.py                 # estimated_seconds, quality_flags
    analysis.py                # compute_stats
    ai.py                      # parse_eligibility, summarize (Gemini)
    seed.py                    # seed(store)
  tests/
    conftest.py                # client fixture: create_app(seed=False), helpers
    test_accounts.py
    test_feed.py
    test_publish.py
    test_respond.py
    test_results.py
    test_social.py
    test_seed.py
frontend/
  package.json, vite.config.js (proxy /api → http://localhost:8000), index.html
  src/
    main.jsx, App.jsx          # routes → views
    api.js                     # fetch wrapper adding X-User-Id
    router.js                  # hash routes (back button + share links)
    styles.css                 # tokens from the direction contract
    components/Shell.jsx, StudyPost.jsx, Comments.jsx
    views/SignUp.jsx, Onboarding.jsx, Feed.jsx, StudyPage.jsx,
          CreateStudy.jsx, Wallet.jsx, MyResearch.jsx, Results.jsx
```

## Shared backend interfaces (defined in Task 1, used everywhere)

`store.py`:

```python
@dataclass
class User:      id: str; email: str; name: str; balance: int = 0
                 profile: dict | None = None   # {course, year_level, age, sex, interests: list[str]}
@dataclass
class Question:  id: str; type: Literal["mc","likert","text"]; text: str; options: list[str] = field(default_factory=list)
@dataclass
class Study:     id: str; owner_id: str; title: str; abstract: str; category: str; deadline: str
                 required_respondents: int; budget: int; reward: int; held: int
                 eligibility_text: str; criteria: dict; questions: list[Question]
                 caption: str = ""; created_at: float = 0.0
                 hearts: set[str] = field(default_factory=set)   # user ids
                 status: Literal["open","closed"] = "open"
@dataclass
class Comment:   id: str; study_id: str; user_id: str; text: str; created_at: float
@dataclass
class Response:  id: str; study_id: str; user_id: str; answers: dict[str, str | int]
                 duration_seconds: float; flags: list[str]
                 status: Literal["valid","flagged","approved","rejected"]; sample: bool = False
@dataclass
class Txn:       user_id: str; amount: int; kind: str; note: str   # amount signed
class Store:     users, studies, responses, comments: dict[str, ...]; txns: list[Txn]; starts: dict[tuple[str,str], float]
                 def new_id(self, prefix: str) -> str
```

`criteria` shape (also Gemini's output schema): `{"courses": list[str], "year_levels": list[int], "age_min": int | None, "age_max": int | None, "sex": list[str]}` — empty list / None means "any".

Txn kinds: `welcome`, `profile`, `hold`, `reward`, `ai`, `refund`.

API (all under `/api`, all except signup require `X-User-Id`; missing/unknown → 401):

| Method + path | Body | Returns |
| --- | --- | --- |
| POST `/signup` | `{email, name}` | user |
| GET `/me` | | user |
| PUT `/me/profile` | `{course, year_level, age, sex, interests}` | user |
| GET `/wallet` | | `{balance, transactions: [Txn]}` newest first |
| GET `/feed` | | `[study summary + match_score]` |
| GET `/studies/{id}` | | study (with questions) |
| POST `/eligibility/parse` | `{text}` | criteria |
| POST `/studies` | study fields + `criteria` + `questions` | study |
| POST `/studies/{id}/start` | | `{ok: true}` |
| POST `/studies/{id}/responses` | `{answers}` | `{status, reward, flags}` |
| GET `/my-studies` | | `[study + response_count]` |
| GET `/studies/{id}/results` | | `{stats, responses, has_sample}` (owner only, else 403) |
| POST `/responses/{id}/approve` · `/reject` | | response |
| POST `/studies/{id}/insights` | | `{summary, cost: 3}` |
| POST `/studies/{id}/close` | | study |
| POST `/studies/{id}/heart` | | `{hearted: bool, heart_count: int}` (toggle) |
| GET `/studies/{id}/comments` | | `[{id, text, created_at, author: {name, course}}]` oldest first |
| POST `/studies/{id}/comments` | `{text}` (1–500 chars after strip) | comment |

Every study payload returned to the frontend (feed items, GET `/studies/{id}`, `/my-studies`) carries a `post` block: `{author: {name, course}, caption, created_at, heart_count, hearted, comment_count, answered_count}` where `answered_count` = responses with status ≠ rejected (drives the slot meter).

---

### Task 1: Backend scaffold, accounts, wallet

**Files:**
- Create: `.gitignore`, `backend/requirements.txt`, `backend/.env.example`, `backend/app/__init__.py`, `backend/app/store.py`, `backend/app/tokens.py`, `backend/app/main.py`, `backend/tests/conftest.py`, `backend/tests/test_accounts.py`

**Interfaces:**
- Produces: everything in "Shared backend interfaces"; `tokens.credit(store, user_id, amount, kind, note) -> None`; `tokens.debit(store, user_id, amount, kind, note) -> None` raising `tokens.InsufficientTokens`; `main.create_app(seed: bool = True) -> FastAPI` (each app owns a fresh `Store` at `app.state.store`); dependency `current_user(request) -> User`. `conftest.py` provides fixture `client` and helper `signup(client, name="Ana", email=None, profile=True) -> dict` returning the user and setting nothing global (callers pass `headers={"X-User-Id": u["id"]}`); default profile `{course: "BS Information Technology", year_level: 3, age: 20, sex: "F", interests: ["technology","education"]}`.

- [ ] **Step 1: Write failing tests** in `test_accounts.py`:
  - `test_signup_rejects_other_domain`: POST `/api/signup` with `ana@gmail.com` → 400.
  - `test_signup_grants_15`: `ana@G.BATSTATE-U.EDU.PH` → 200, `balance == 15`.
  - `test_duplicate_email_rejected`: same email twice → 409.
  - `test_profile_grants_5_once`: PUT profile twice → balance 20 after both.
  - `test_wallet_lists_txns`: after signup + profile, `/api/wallet` transactions kinds `["profile","welcome"]`.
  - `test_unknown_user_401`: GET `/api/me` with `X-User-Id: nope` → 401.
- [ ] **Step 2: Run** `cd backend && pytest tests/test_accounts.py -v` → FAIL (import errors).
- [ ] **Step 3: Implement** store, tokens, `create_app` with signup/me/profile/wallet routes. Requirements: `fastapi`, `uvicorn[standard]`, `pydantic>=2`, `google-genai`, `python-dotenv`, `pytest`, `httpx`. Add CORS not needed (Vite proxy).
- [ ] **Step 4: Run** tests → PASS.
- [ ] **Step 5: Commit** `feat(backend): accounts, profile bonus, wallet`.

### Task 2: Eligibility matching and feed

**Files:**
- Create: `backend/app/matching.py`, `backend/tests/test_feed.py`
- Modify: `backend/app/main.py` (GET `/feed`, GET `/studies/{id}`)

**Interfaces:**
- Consumes: Task 1 Store/User/Study.
- Produces: `is_eligible(profile: dict | None, criteria: dict) -> bool` (no profile → False; course match case-insensitive substring either way, e.g. "IT" vs "BS Information Technology" is NOT required to match — exact case-insensitive equality only); `match_score(profile, study) -> int` = count of profile interests equal (case-insensitive) to study category; `rank_feed(store, user) -> list[Study]` = open studies, not owned by user, not already answered by user, not full (counted responses with status ≠ rejected < required), eligible; sorted by score desc then deadline asc.
- Test helper: `make_study(store, owner_id, **overrides) -> Study` in `conftest.py`, inserting directly into `client.app.state.store` (used by later tasks).

- [ ] **Step 1: Write failing tests**:
  - `test_is_eligible` table: `{"courses":[],"year_levels":[3],"age_min":19,"age_max":22,"sex":[]}` → True for default profile, False for `year_level 2`, False for `age 23`; `courses:["bs information technology"]` → True; `profile=None` → False.
  - `test_feed_excludes_own_ineligible_closed_full`: researcher owns study A; respondent sees B (eligible) but not C (year_levels [4]), D (status closed), E (required 1 with one valid response).
  - `test_feed_ranks_by_interest`: category "technology" study before "health" study.
- [ ] **Step 2: Run** `pytest tests/test_feed.py -v` → FAIL.
- [ ] **Step 3: Implement** matching.py and the two routes. Feed items: study fields minus questions + `question_count`, `match_score`, and the `post` block from `post_block(store, study, viewer_id) -> dict` (define it in `matching.py`; GET `/studies/{id}` and later `/my-studies` reuse it).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(backend): eligibility matching and feed`.

### Task 3: Gemini module, eligibility parsing, publish

**Files:**
- Create: `backend/app/ai.py`, `backend/tests/test_publish.py`
- Modify: `backend/app/main.py` (POST `/eligibility/parse`, POST `/studies`)

**Interfaces:**
- Produces: `ai.AIError(Exception)`; `ai.parse_eligibility(text: str) -> dict` (criteria shape); `ai.summarize(payload: dict) -> str`. Both use `genai.Client(api_key=os.environ["GEMINI_API_KEY"])` and `client.models.generate_content(model=os.environ.get("GEMINI_MODEL","gemini-2.5-flash"), ...)`; `parse_eligibility` sets `config={"response_mime_type": "application/json"}`, validates keys/types and fills missing keys with defaults; any exception or bad shape → raise `AIError`. `load_dotenv()` at import of `main.py`. Routes map `AIError` → 502 `{"detail": "AI service unavailable, enter criteria manually"}`.
- Tests monkeypatch `app.ai.parse_eligibility` / `app.ai.summarize` (routes must call them as `ai.parse_eligibility(...)` so patching works). No real network in tests.

- [ ] **Step 1: Write failing tests**:
  - `test_parse_eligibility_route`: patched to return criteria → 200 same dict.
  - `test_parse_eligibility_ai_error`: patched to raise `AIError` → 502.
  - `test_parse_eligibility_bad_json` (unit, ai.py): stub client returning text `"not json"` → raises `AIError`.
  - `test_publish_saves_caption`: caption "Need 6 more IT folks!" comes back in `post.caption`; author name/course filled from the owner.
  - `test_publish_holds_budget`: researcher with 20 tokens publishes budget 10, required 5 → 200, `reward == 2`, `held == 10`, balance 10, txn kind `hold` amount -10.
  - `test_publish_budget_below_minimum`: budget 9, required 5 → 400.
  - `test_publish_insufficient_balance`: budget 30 → 400, balance still 20, no study in `/my-studies`.
  - `test_publish_requires_question`: empty questions → 422 or 400.
- [ ] **Step 2: Run** `pytest tests/test_publish.py -v` → FAIL.
- [ ] **Step 3: Implement** ai.py and routes. Prompt for parsing: return only JSON matching the criteria shape; year levels as integers; sex values "M"/"F". Assign question ids `q1..qn` server-side.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(backend): gemini eligibility parsing and publish with token hold`.

### Task 4: Responding, quality flags, rewards

**Files:**
- Create: `backend/app/quality.py`, `backend/tests/test_respond.py`
- Modify: `backend/app/main.py` (POST `/studies/{id}/start`, POST `/studies/{id}/responses`)

**Interfaces:**
- Produces: `estimated_seconds(questions: list[Question]) -> float` = 15 per mc/likert + 30 per text; `quality_flags(questions, answers: dict, duration_seconds: float) -> list[str]` returning any of `"Too fast: {d:.0f}s vs {est:.0f}s estimated"` (when `d < 0.3 * est`) and `"Straight-lining: all Likert answers identical"` (when ≥ 2 Likert questions and all equal). Duration = `time.time() - store.starts[(study_id, user_id)]`; missing start → duration 0. Valid → pay `reward` from `study.held` (txn `reward`), status `valid`; flagged → status `flagged`, no payout yet.
- Submit errors: own study 403; not eligible 403; already responded 409; study closed or full 409; answers missing a question id or Likert outside 1–5 or mc not in options → 422.

- [ ] **Step 1: Write failing tests** (use `monkeypatch.setattr(time, "time", ...)` or set `store.starts` directly):
  - `test_quality_flags_unit`: 4 likert + 1 text (est 90s): duration 20 → too-fast flag; answers all `3` → straight-lining flag; duration 60 with varied answers → `[]`.
  - `test_valid_response_paid`: respondent balance +reward, study held −reward, response `valid`.
  - `test_flagged_response_held`: start then immediate submit → `status == "flagged"`, balance unchanged.
  - `test_duplicate_submit_409`: second submit → 409, balance unchanged.
  - `test_own_study_403`.
  - `test_full_or_closed_409`.
  - `test_invalid_likert_422`: value 6 → 422.
- [ ] **Step 2: Run** `pytest tests/test_respond.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(backend): responses, quality flags, rewards`.

### Task 5: Results, flag review, insights, close

**Files:**
- Create: `backend/app/analysis.py`, `backend/tests/test_results.py`
- Modify: `backend/app/main.py` (`/my-studies`, `/studies/{id}/results`, approve/reject, insights, close)

**Interfaces:**
- Produces: `compute_stats(study: Study, responses: list[Response]) -> list[dict]`, one entry per question, counting only responses with status `valid` or `approved`:
  - mc: `{"id","type","text","n","counts": {option: int}, "percents": {option: float 1dp}}`
  - likert: same keys with options `"1".."5"` plus `"mean": float 2dp`
  - text: `{"id","type","text","n","answers": list[str]}`
- Results route: `{"stats", "responses": [{id, user_id, status, flags, duration_seconds, sample}], "has_sample": bool}`.
- Approve: flagged → `approved`, pay reward from held. Reject: flagged → `rejected`, reward stays in held (frees a slot). Non-flagged → 409. Only owner → else 403.
- Insights: owner only; debit 3 (`ai` txn) → call `ai.summarize({"title","abstract","stats"})`; on `AIError` credit 3 back (`refund` txn) and return 502; balance < 3 → 400. Prompt: plain-language summary + draft "Summary of Findings"; use only the given numbers; no new statistics.
- Close: owner only; credit `held` back (`refund`), set `held = 0`, status `closed`.

- [ ] **Step 1: Write failing tests**:
  - `test_compute_stats`: mc counts/percents for 3 responses (`{"Yes":2,"No":1}`, `66.7/33.3`); likert answers 4,5,3 → mean 4.00; flagged and rejected responses excluded.
  - `test_results_owner_only`: other user → 403.
  - `test_approve_pays`, `test_reject_returns_to_held`, `test_approve_valid_409`.
  - `test_insights_charges_3`: patched summarize → 200, balance −3.
  - `test_insights_ai_error_refunds`: patched raise → 502, balance unchanged net.
  - `test_insights_insufficient_400`.
  - `test_close_refunds_held`: held 10, one valid response (reward 2) → close → researcher +8, study closed, absent from feed.
- [ ] **Step 2: Run** `pytest tests/test_results.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite `pytest -v` → PASS.
- [ ] **Step 5: Commit** `feat(backend): results, flag review, AI insights, close`.

### Task 6: Hearts and comments

**Files:**
- Create: `backend/tests/test_social.py`
- Modify: `backend/app/main.py` (heart toggle, list/create comments)

**Interfaces:**
- Consumes: `Study.hearts`, `Comment`, `post_block` (Tasks 1–2).
- Produces: the three social routes in the API table. Anyone signed in may heart or comment on any open or closed study (owner included). Comment text stripped; empty or > 500 chars → 422.

- [ ] **Step 1: Write failing tests**:
  - `test_heart_toggles`: POST heart → `{hearted: true, heart_count: 1}`; again → `{hearted: false, heart_count: 0}`; two users → count 2.
  - `test_feed_shows_hearted`: after hearting, the feed item has `post.hearted == true`.
  - `test_comment_roundtrip`: POST `{"text":"  Done! Good luck  "}` → 200 text `"Done! Good luck"`; GET returns it with author name; `post.comment_count == 1`.
  - `test_comment_validation`: `"   "` → 422; 501 chars → 422.
  - `test_social_unknown_study_404`.
- [ ] **Step 2: Run** `pytest tests/test_social.py -v` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite → PASS.
- [ ] **Step 5: Commit** `feat(backend): hearts and comments`.

### Task 7: Seed data

**Files:**
- Create: `backend/app/seed.py`, `backend/tests/test_seed.py`
- Modify: `backend/app/main.py` (`create_app(seed=True)` calls `seed(store)`)

**Interfaces:**
- Produces: `seed(store) -> None` creating: demo researcher `researcher@g.batstate-u.edu.ph` (id `demo-researcher`, profile set, credited 100 with txn kind `welcome` note "Demo account", balance 40 after the 60 hold); demo study "Social Media Use and Study Habits of BatStateU IT Students" (category "technology", required 30, budget 60, ~6 questions: 2 mc, 3 likert, 1 text, criteria 3rd-year IT 19–22) with 25 sample responses (`sample=True`, plausible varied answers, 23 `valid`, 2 `flagged`: one too fast, one straight-lining) and `held` reduced by 23 × reward; 4 other studies by fake owners across categories technology, education, health, business, all eligible for the default profile so the feed is full. Every seeded study has a short first-person `caption`, staggered `created_at`, 3–30 hearts from fake users, and 1–4 plausible comments. Fake respondent users exist so ids resolve. Txns for seeded holds/rewards are recorded so the wallet is consistent.

- [ ] **Step 1: Write failing test** `test_seed`: `create_app(seed=True)`; demo study has 25 responses, all `sample`, exactly 2 flagged; results `has_sample` true; a freshly signed-up user with default profile sees ≥ 4 studies in feed, each with `post.caption` non-empty and `post.heart_count > 0`; researcher `held == budget - 23*reward`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** (deterministic: `random.Random(42)`).
- [ ] **Step 4: Run** full suite → PASS. Then `uvicorn app.main:app --reload` (module-level `app = create_app()`) and `curl localhost:8000/api/feed -H 'X-User-Id: demo-researcher'` returns JSON.
- [ ] **Step 5: Commit** `feat(backend): demo seed data`.

### Task 8: Frontend shell, sign-up, onboarding

**Files:**
- Create: `frontend/` via `npm create vite@latest frontend -- --template react`, then `npm i lucide-react`; `vite.config.js`, `src/api.js`, `src/router.js`, `src/styles.css`, `src/App.jsx`, `src/components/Shell.jsx`, `src/views/SignUp.jsx`, `src/views/Onboarding.jsx`

**Interfaces:**
- Produces: `api(path, {method, body}) -> Promise<json>` (adds `X-User-Id` from `localStorage.userId`, JSON body, throws `Error(detail)` on non-2xx); `useRoute() -> {name, params}` and `go(hash)` in `router.js` (listens to `hashchange`); `Shell` renders the desktop rail + right rail or the mobile top bar + bottom tab bar per the Global Constraints layout, shows the token balance (yellow) and re-fetches `/me` after any action that moves tokens via a `refreshMe()` passed down through context. No user id → redirect to `#/signup`. A small "Use demo researcher" link on sign-up sets `userId = "demo-researcher"`.
- `styles.css` defines every Global Constraints token as a CSS custom property on `:root`, `::selection` in brand-soft, themed `:focus-visible`, `font-variant-numeric: tabular-nums` on numbers, and a `@media (prefers-reduced-motion: reduce)` block.

- [ ] **Step 1:** Scaffold, set proxy `/api → http://localhost:8000`, load Figtree, write shell + two views. Sign-up: name + email, the domain error shown under the field from the 400 detail. Onboarding: course, year level (1–4), age (`inputmode="numeric"`), sex (M/F), interests as toggle chips (technology, education, health, business, social science, environment) → toast "+5 tokens".
- [ ] **Step 2: Verify:** `npm run build` succeeds; with backend running, `npm run dev`: gmail address shows the error; batstate address → onboarding → `#/` with balance 20; browser back returns to the previous screen; at 390px wide the bottom tab bar shows and nothing scrolls sideways.
- [ ] **Step 3: Commit** `feat(frontend): shell, sign-up, onboarding`.

### Task 9: Feed posts and study page

**Files:**
- Create: `frontend/src/components/StudyPost.jsx`, `frontend/src/components/Comments.jsx`, `frontend/src/views/Feed.jsx`, `frontend/src/views/StudyPage.jsx`

**Interfaces:**
- Consumes: GET `/feed`, GET `/studies/{id}`, POST `/start`, POST `/responses`, heart, comments.
- Produces: `<StudyPost study onOpen />` reused by Feed and My Research; it matches `.impeccable/mocks/decision/grounded-attachment.html`: avatar (initials on a tinted circle), name · course · relative time, caption, attached card (category chip, title, eligibility line, slot meter "24 of 30 answered", yellow "+2 tokens" chip, minutes, dark Participate pill), then Heart / Comment / Share icon buttons with counts.

- [ ] **Step 1:** Feed with For you / Trending / Latest tabs (Trending sorts by heart_count, Latest by created_at, client-side). Heart is optimistic: flip and count immediately, revert on error. Share: `navigator.share` when present, else copy the link and toast "Link copied". Empty state: "No studies match your profile yet. Check back soon." Study page `#/study/:id`: post header, abstract, comments (list + composer, Enter to send), consent checkbox, Start → questionnaire (MC as radio rows, Likert 1–5 as five 44px pill buttons labeled with "Strongly disagree" / "Strongly agree" at the ends, text as textarea), Submit disabled while sending. Result: paid → toast + balance animates to the new value; flagged → "Thanks! Your reward is pending researcher review."; errors show the detail inline.
- [ ] **Step 2: Verify** in browser at 1440 and 390 wide: answer a seeded study slowly → paid, balance updates, study leaves the feed; answer one instantly → pending message; heart toggles and survives reload; comment posts; Share copies a link that opens the study.
- [ ] **Step 3: Commit** `feat(frontend): feed posts, study page, hearts, comments, share`.

### Task 10: Create study and wallet

**Files:**
- Create: `frontend/src/views/CreateStudy.jsx`, `frontend/src/views/Wallet.jsx`

**Interfaces:**
- Consumes: POST `/eligibility/parse`, POST `/studies`, GET `/wallet`.

- [ ] **Step 1:** Create form, one column, sections: Post (caption "What do you want to tell respondents?"), Study (title, abstract, category, deadline), Who can answer (eligibility text + "Interpret with AI" → editable criteria: courses, year-level chips, age min/max, sex; on 502 show the message and keep fields editable), Questions (add MC / Likert / text, edit, remove), Budget (required respondents, budget, live "Each respondent earns N tokens" and the ≥ 2× rule as helper text, error under the field). A live preview of the post (`StudyPost`) sits beside the form on desktop and below it on phone. Publish → `#/my`. Wallet: big balance in the yellow cell, then a list of transactions (kind icon, note, signed amount, green `+` / ink `−`).
- [ ] **Step 2: Verify** with a real `GEMINI_API_KEY` as demo researcher: "3rd-year IT students aged 19–22" → year level 3, ages 19–22; publish → balance drops by the budget; wallet shows the `hold` row; the new post looks like the feed posts.
- [ ] **Step 3: Commit** `feat(frontend): create study with AI criteria, wallet`.

### Task 11: My Research and results

**Files:**
- Create: `frontend/src/views/MyResearch.jsx`, `frontend/src/views/Results.jsx`

**Interfaces:**
- Consumes: GET `/my-studies`, GET `/studies/{id}/results`, approve/reject, POST `/insights`, POST `/close`.

- [ ] **Step 1:** My Research: own posts via `StudyPost` with a "View results" pill instead of Participate, plus held tokens and Close study (confirm dialog naming the tokens returned). Results `#/results/:id`: "Sample data" badge when `has_sample`; counted responses; per-question CSS horizontal bars (brand fill, count + percent, exact lengths), Likert shows "Weighted mean 3.84 of 5"; text answers list; "Needs review" section with each flag reason, duration, Approve / Reject; "Generate AI insights" → confirm "This uses 3 tokens. Continue?" → result card titled "AI-generated interpretation", note "Based on the computed tables above", visually separate (brand-soft background) from the tables.
- [ ] **Step 2: Verify** as demo researcher: seeded study shows 23 counted, 2 flagged; approve one → 24; insights with real key → summary appears, balance −3.
- [ ] **Step 3: Commit** `feat(frontend): results, flag review, AI insights`.

### Task 11b: Landing page

**Files:**
- Create: `frontend/src/views/Landing.jsx`; Modify: `frontend/src/App.jsx`, `frontend/src/router.js` (`#/` = landing when signed out, feed when signed in; `#/welcome` always shows landing)

**Interfaces:**
- Consumes: `StudyPost` (Task 9) for a live-looking example post rendered from static sample props labeled "Example".

- [ ] **Step 0:** Impeccable surface round (Persuade mode, inside the established world): `impeccable concept-seed --scope surface --mode persuade`, present structures on the decision page, record the pick in a surface brief for `frontend/src/views/Landing.jsx`.
- [ ] **Step 1:** Build per the pick. Required content: name, "Be part of the answer.", one-line what-it-is (match studies to eligible BatStateU students, pay respondents in tokens, AI flags and explains), the three-step loop (Publish → Answer and earn → Understand results), Sign up and "Use demo researcher" actions. No invented user counts, testimonials or stats.
- [ ] **Step 2: Verify** at 1440 and 390: signed out `#/` shows landing; Sign up → `#/signup`; signed in `#/` shows feed.
- [ ] **Step 3: Commit** `feat(frontend): landing page`.

### Task 12: Demo run-through and README

**Files:**
- Create: `README.md`

- [ ] **Step 1:** README: backend `cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && cp .env.example .env` (fill key) `&& uvicorn app.main:app --reload`; frontend `cd frontend && npm install && npm run dev`; demo script (the camera loop in order, which account at each step, at desktop and phone widths).
- [ ] **Step 2: Verify** the full loop from a fresh backend restart, following the README exactly. `pytest -v` all pass. `git status` shows no `.env`.
- [ ] **Step 3: Commit** `docs: run instructions and demo script`.

### Task 13: Design finish review and DESIGN.md

**Files:**
- Create: `.impeccable/review/desktop.png`, `.impeccable/review/mobile.png`, `DESIGN.md`, `.impeccable/design.json`

- [ ] **Step 1:** Capture the feed, study page and results at 1440 wide and 390 wide into `.impeccable/review/` (motion settled, full page from top); open each file and confirm it shows what its name says.
- [ ] **Step 2:** Run `<impeccable>/scripts/impeccable detect --json frontend/src`; fix mechanical findings.
- [ ] **Step 3:** Spawn `impeccable-finish-reviewer` with: the request, PRODUCT.md, the direction contract (`.impeccable/surfaces/frontend-src-app-jsx.md`), the chosen sketch `.impeccable/mocks/decision/grounded-attachment.html` as critique reference, the screenshot paths, remaining detector findings, and `<impeccable>/reference/craft-floor.md`. Act on its disposition (ship / fix / rebuild / recapture), max two rounds.
- [ ] **Step 4:** Spawn `impeccable-documenter` to write `DESIGN.md` and `.impeccable/design.json` from the built app.
- [ ] **Step 5: Commit** `docs: design system and finish review`.
