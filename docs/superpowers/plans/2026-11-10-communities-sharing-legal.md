# Communities, Invites, Legal Pages, Student Profile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Open Respondee to any university as closed per-school communities, add shareable invite links with QR codes, real legal/contact pages, and a short progressive student profile with rule-based matching.

**Architecture:** Community = school domain stored on every user and study, checked in each backend route. A no-auth public route serves invite data by a random token. Profile answers are stored raw; tags and derived fields are computed by plain rules; matching returns eligible / maybe / no so the feed can ask for missing answers. Frontend adds invite, share panel, legal pages, two-step onboarding and a profile page within the existing design system.

**Tech Stack:** FastAPI, pytest, React 19 + Vite, hash routes, `lucide-react`, new dependency `qrcode` (npm).

**Spec:** `docs/superpowers/specs/2026-11-10-communities-sharing-legal-design.md`

## Global Constraints

- Sign-up accepts only emails whose domain ends in `.edu` or `.edu.ph` (error: "Use your university email (ending in .edu or .edu.ph).") AND whose community is in `RESPONDEE_OPEN_SCHOOLS` (env, comma-separated, default `batstate-u.edu.ph`; error: "Respondee is open to BatStateU students for now. More universities are coming soon."). MVP = BatStateU only.
- Community = last label before the edu suffix + the suffix (`g.batstate-u.edu.ph` → `batstate-u.edu.ph`, `cs.stanford.edu` → `stanford.edu`). Known names: `batstate-u.edu.ph` → "BatStateU" (public), `up.edu.ph` → "UP" (public). Others: name = domain, public unknown.
- Cross-community 403 copy: "This study is only open to students at <name>".
- Invite URL: `(import.meta.env.VITE_PUBLIC_URL || location.origin) + "/#/invite/" + token`. Token: `secrets.token_urlsafe(9)`.
- Public invite payload never contains `questions`, `hearts`, or comments.
- Operator name: "Respondee Labs, a student developer group". No invented email, phone or address anywhere.
- Hero h1 "Be Part of the Answer." Subtext exactly: "Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!"
- Footer bottom line exactly "© 2026 Respondee Labs". No "Tokens have no cash value" or "AIdeathon" in the footer.
- No BatStateU/Batangas wording in product copy (seed data and the known-school map excepted).
- The 13 research fields (also study categories): Information Technology, Computer Science, Engineering, Education, Business and Management, Health Sciences, Psychology, Social Sciences, Communication and Media, Natural Sciences, Arts and Humanities, Agriculture, Others.
- Sensitive fields (`civil_status`, `pwd`, `indigenous`, `supports_others`) are never in onboarding, need explicit consent per study, live in `User.private`, and never appear in any researcher-facing payload.
- Tags are rule-computed; AI is used only for parsing eligibility text and insights.
- Design tokens and components from `DESIGN.md`; yellow only for tokens.

## Review Focus

1. Odd emails and closed schools: `x@up.edu.ph` while only BatStateU is open, `x@edu.ph`, `x@school.edu`, `X@G.BATSTATE-U.EDU.PH`, `x@batstate-u.edu.ph.evil.com` → only valid edu domains accepted, case-insensitive, suffix must be at the end. Test in Task 1.
2. Editing Step 1 or Step 2 again → no extra tokens. Test in Task 4.
3. A researcher's payloads (results, my-studies, feed post block) after a respondent answered a sensitive question → no private values anywhere. Test in Task 5.
4. Invite for a closed or full study → payload says so; page shows "no longer taking responses". Test in Task 2 (status/counts present).
5. Seeded users/studies from the old profile shape → still load; author line uses `program`. Test in Task 4 (feed post author).

---

## File Structure

```
backend/app/
  communities.py      NEW  community_of, school_info
  profile.py          NEW  FIELDS, TRAITS, derived(), tags(), ProfileStep1/2/Extra/Private models
  matching.py         MOD  community filter, tri-state match(), may_qualify(), post_block author
  main.py             MOD  signup rule, isolation checks, public invite, contact, profile routes
  store.py            MOD  User.community/private, Study.community/invite_token, ContactMessage
  ai.py               MOD  criteria keys + validation
  seed.py             MOD  new profile shape, categories, second community
backend/tests/
  test_communities.py NEW   test_public.py NEW   test_profile.py NEW   test_matching2.py NEW
  conftest.py + existing tests MOD (new profile shape)
frontend/src/
  data/places.js      NEW  Philippine cities: [{city, province, region}] (PSGC names, 149 cities)
  data/programs.js    NEW  [{program, field}] common CHED programs mapped to the 13 fields
  components/SearchSelect.jsx  NEW  accessible searchable select (input + listbox)
  components/SharePanel.jsx    NEW  copy link, QR (qrcode), download PNG, native share on touch
  views/Invite.jsx    NEW   views/Legal.jsx NEW (Privacy, Terms)   views/Contact.jsx NEW
  views/Onboarding.jsx MOD  Step 1 / Step 2   views/Profile.jsx NEW
  components/MayQualify.jsx NEW  feed card + question sheet
  views/Landing.jsx, SignUp.jsx, CreateStudy.jsx, Feed.jsx, StudyPost.jsx, Shell.jsx, App.jsx, router.js MOD
```

---

### Task 1: Communities (backend)

**Files:** Create `backend/app/communities.py`, `backend/tests/test_communities.py`; Modify `store.py`, `main.py`, `matching.py`, `tests/conftest.py`

**Interfaces:**
- Produces: `community_of(email: str) -> str | None`; `school_info(community: str) -> dict` → `{"domain", "name", "public": bool | None}`; `User.community: str`; `Study.community: str` (set from owner at publish and in `make_study` default = owner's community); helper in main `same_community(user, study)` raising 403 with the Global copy.
- `conftest.make_study` sets `community` from the owner; `signup()` default email stays `@g.batstate-u.edu.ph`; new helper `signup_at(client, name, domain)`.

- [ ] **Step 1: Write failing tests** in `test_communities.py`:
  - `test_community_of` table: `a@g.batstate-u.edu.ph`→`batstate-u.edu.ph`; `A@G.BATSTATE-U.EDU.PH`→same; `a@up.edu.ph`→`up.edu.ph`; `a@cs.stanford.edu`→`stanford.edu`; `a@school.edu`→`school.edu`; `a@edu.ph`→None; `a@gmail.com`→None; `a@batstate-u.edu.ph.evil.com`→None; `nope`→None.
  - `test_school_info`: BatStateU name/public True; `stanford.edu` → name `stanford.edu`, public None.
  - `test_signup_rejects_non_edu`: gmail → 400 with ".edu or .edu.ph" in detail.
  - `test_signup_school_not_open`: `x@up.edu.ph` → 400 with "open to BatStateU students for now"; with `monkeypatch.setenv("RESPONDEE_OPEN_SCHOOLS", "batstate-u.edu.ph,up.edu.ph")` → 200 and `community == "up.edu.ph"`.
  - Isolation tests create the UP user with that env set.
  - `test_isolation`: researcher at batstate, student at `up.edu.ph` with matching profile: feed excludes the study; GET study 403; start 403; respond 403; heart 403; comment POST 403; comment GET 403.
- [ ] **Step 2: Run** `cd backend && .venv/bin/pytest tests/test_communities.py -q` → FAIL.
- [ ] **Step 3: Implement.** Replace the `DOMAIN` check in signup with `community_of`; add `community` to `user_out`; filter `rank_feed` by `s.community == user.community`; call `same_community` in study detail, start, respond, heart, comments (both).
- [ ] **Step 4: Run** full suite → PASS (fix existing tests only where they asserted the old domain copy).
- [ ] **Step 5: Commit** `feat(backend): university communities by email domain`.

### Task 1b: Sign in with Google and sessions

**Files:** Create `backend/app/auth.py`, `backend/tests/test_auth.py`; Modify `main.py` (`current_user`, routes), `requirements.txt` (`google-auth`, `requests`), `.env.example`; frontend `api.js`, `views/SignUp.jsx`, `App.jsx` (`signOut`)

**Interfaces:**
- `auth.verify_google(credential: str) -> dict` (claims; raises `ValueError` on any failure) using `google.oauth2.id_token.verify_oauth2_token(credential, google.auth.transport.requests.Request(), os.environ["GOOGLE_CLIENT_ID"])`.
- `auth.dev_auth_enabled() -> bool` = `RESPONDEE_DEV_AUTH` env "1", or unset and no `GOOGLE_CLIENT_ID`.
- `store.sessions: dict[str, str]` token → user id.
- `GET /api/auth/config` → `{google_client_id: str | None, dev_auth: bool}`.
- `POST /api/auth/google {credential}` → `{token, user}`; 401 bad token; 400 unverified email / non-edu / school not open (same copy as sign-up); creates the user (name from `name` claim) or returns the existing one.
- `POST /api/auth/logout` (Bearer) → `{ok: true}`, removes the session.
- `POST /api/signup` and the `X-User-Id` header only when `dev_auth_enabled()`; otherwise 404 / ignored. Signup in dev mode also returns `token`.
- `current_user`: `Authorization: Bearer` first, then `X-User-Id` if dev auth.
- Frontend: `api.js` sends `Authorization: Bearer ${localStorage.session}` when present, else `X-User-Id`; SignUp loads `https://accounts.google.com/gsi/client` when `google_client_id` is set and renders the official button (`google.accounts.id.renderButton`, theme outline, size large, text "continue_with", shape pill); the email form and demo button show only when `dev_auth`.

- [ ] **Step 1: Failing tests** (`verify_google` monkeypatched): `test_google_login_creates_user` (claims `{email: "ana@g.batstate-u.edu.ph", email_verified: True, name: "Ana Cruz"}` → 200, token, community batstate); `test_google_login_existing_user_same_id`; `test_google_unverified_400`; `test_google_bad_token_401`; `test_google_school_not_open_400`; `test_bearer_session_works` (GET /api/me with Bearer); `test_logout_kills_session` (→ 401 after); `test_dev_auth_off_blocks_header_and_signup` (`GOOGLE_CLIENT_ID` set, `RESPONDEE_DEV_AUTH` unset → X-User-Id 401, `/api/signup` 404); `test_auth_config`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** full suite → PASS (conftest sets `RESPONDEE_DEV_AUTH=1`).
- [ ] **Step 5: Verify** frontend build; with no client id the dev form still works end to end.
- [ ] **Step 6: Commit** `feat: sign in with Google and server sessions`.

### Task 2: Public invite and contact (backend)

**Files:** Create `backend/tests/test_public.py`; Modify `store.py`, `main.py`, `seed.py` (tokens for seeded studies)

**Interfaces:**
- Consumes: Task 1 `school_info`.
- Produces: `Study.invite_token: str` (set at publish/seed/make_study); `GET /api/public/invites/{token}` (no auth) → `{id, token, title, abstract, category, deadline, reward, required_respondents, answered_count, est_minutes, criteria, status, full: bool, community, community_name, author: {name, program}, caption}`; `POST /api/contact` (no auth) body `{name (1–80), email (simple `^[^@\s]+@[^@\s]+\.[^@\s]+$`), topic ∈ {"General","Research help","Report a problem","Privacy request"}, message (10–2000)}` → `{ok: true}`; `ContactMessage` stored in `store.contacts`.

- [ ] **Step 1: Failing tests:** `test_invite_no_auth` (no header → 200, keys above, `"questions" not in body`); `test_invite_by_id_404` (`/api/public/invites/<study id>` → 404); `test_invite_closed_or_full` (closed → `status == "closed"`; full → `full is True`); `test_contact_ok`; `test_contact_validation` (bad email, 9-char message, 2001-char message, unknown topic → 422 each).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite → PASS.
- [ ] **Step 5: Commit** `feat(backend): public invite route and contact form`.

### Task 3: Study categories = 13 research fields

**Files:** Modify `backend/app/seed.py`, `frontend/src/components/Shell.jsx` (`CATEGORIES`), `CreateStudy.jsx`, `Feed.jsx` (Explore chips), `Onboarding.jsx` interests source; Create `backend/app/profile.py` with `FIELDS` only (Task 4 extends it)

**Interfaces:** Produces `profile.FIELDS: list[str]` (Global order) mirrored in frontend `src/data/fields.js` `export const FIELDS`.

- [ ] **Step 1: Failing test** `test_seed_categories_are_fields` in `test_seed.py`: every seeded study's `category in FIELDS`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Seed mapping: technology→"Information Technology" (AI tools study → "Computer Science"), education→"Education", health→"Health Sciences", business→"Business and Management". Frontend uses `FIELDS` for category selects/chips (chips scroll horizontally on phone). `.chip-cat` drops `text-transform: capitalize`.
- [ ] **Step 4: Run** suite + `npm run build` → PASS.
- [ ] **Step 5: Commit** `feat: study categories use the 13 research fields`.

### Task 4: Profile steps, derived fields, tags (backend)

**Files:** Modify `backend/app/profile.py`, `main.py`, `matching.py` (author `program`), `seed.py`, `tests/conftest.py`, existing tests; Create `tests/test_profile.py`

**Interfaces:**
- Produces in `profile.py`: `TRAITS` (13 strings from spec Step 2, in order); `LANGUAGES = ["Filipino","English","Other regional language"]`; `derived(profile: dict, community: str) -> dict` → `{level, age_group, public}`; `tags(profile: dict, community: str) -> list[str]`.
- Profile dict keys: `age:int`, `sex: "F"|"M"|"X"`, `city`, `province`, `region`, `program`, `program_field ∈ FIELDS`, `year_level: 1..6` (6 = Graduate), `traits: list`, `interests: list ⊆ FIELDS`, `languages: list`, `answered_before: bool|None`, `conducted_before: bool|None`, `more_done: bool`, `employment: {type, industry, support} | None`, `enrollment: str|None`, `household: str|None`.
- Routes: `PUT /api/me/profile` (Step 1: age 16–80, sex, city, province, region, program, program_field, year_level; first time +5 `profile` txn); `PUT /api/me/profile/more` (Step 2: traits ⊆ TRAITS, interests ⊆ FIELDS, languages ⊆ LANGUAGES, answered_before, conducted_before; sets `more_done`; first time +5 txn kind `profile`, note "Matching details added"); `PUT /api/me/profile/extra` (any of `employment`, `enrollment` ∈ {Regular, Irregular, Part-time, On leave}, `household` ∈ {Parents, Relatives, Friends, Alone, Dormitory, Partner or spouse}; no tokens). `user_out` adds `community`, `community_name`, `derived`, `tags`.
- Tag rules: age group "18–24"/"25–34"/"35+" (under 18 → "Under 18"); level; year "1st year"…"5th year+" or "Graduate"; `"{program_field} student"`; each trait; "Employed" when `employment` set.
- `conftest.DEFAULT_PROFILE` becomes Step 1 shape: `{age: 20, sex: "F", city: "Batangas City", province: "Batangas", region: "CALABARZON", program: "BS Information Technology", program_field: "Information Technology", year_level: 3}`; `signup()` also PUTs Step 2 `{traits: ["Full-time student"], interests: ["Information Technology","Education"], languages: ["Filipino","English"], answered_before: False, conducted_before: False}` when `more=True` (default True).

- [ ] **Step 1: Failing tests** `test_profile.py`: `test_step1_grants_5_once` (two PUTs → balance 20); `test_step2_grants_5_once` (→ 25 after two PUTs); `test_step1_validation` (year_level 7, unknown program_field, age 15 → 422); `test_step2_rejects_unknown_trait`; `test_derived_and_tags` (default profile → level "Undergraduate", age_group "18–24", public True, tags ⊇ {"18–24","Undergraduate","3rd year","Information Technology student","Full-time student"}); `test_graduate_level` (year 6 → "Graduate"); `test_extra_employment_adds_employed_tag`; `test_feed_author_uses_program` (post.author == {"name", "program"}).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement**; migrate existing tests and seed to the new shape (seed crowd: varied cities from `places`, programs, traits; demo researcher Step 1+2 done).
- [ ] **Step 4: Run** full suite → PASS.
- [ ] **Step 5: Commit** `feat(backend): two-step student profile with rule-based tags`.

### Task 5: Criteria, tri-state matching, may-qualify, private answers (backend)

**Files:** Modify `matching.py`, `main.py`, `ai.py`, `store.py` (`User.private: dict`); Create `tests/test_matching2.py`

**Interfaces:**
- Criteria keys (all optional, empty/None = any): existing `courses`, `year_levels`, `age_min`, `age_max`, `sex` plus `programs ⊆ FIELDS`, `levels ⊆ ["Undergraduate","Graduate"]`, `traits_any ⊆ TRAITS`, `employed: bool|None`, `languages_any`, `public_only: bool|None`, `sensitive: {field: [accepted values]}` with field ∈ `{"civil_status","pwd","indigenous","supports_others"}`.
- `match(user, criteria) -> tuple[str, list[str]]` → (`"eligible"|"maybe"|"no"`, missing groups). Unknown → missing group: `"more"` (traits/languages unanswered and not `more_done`), `"employment"` (employed set, employment None, and user has a work trait or not `more_done`; if `more_done` and no work trait → employed False), `"private:<field>"` (sensitive field not in `user.private`), `"enrollment"`, `"household"` (reserved). `public_only` with unknown school → `"no"`.
- `rank_feed` keeps only `"eligible"`; `GET /api/me/may-qualify` → `{"count": n, "groups": [unique missing groups across "maybe" studies, ordered more, employment, enrollment, household, private:*], "studies": [{id, title, missing}]}` (same community, open, not full, not own, not answered).
- `PUT /api/me/private` body `{field, value ∈ allowed values or "prefer_not", study_id, consent: true}` → 422 if `consent` is not true or study doesn't list that field; stores value. Allowed values: civil_status {Single, Married, Widowed, Separated}; pwd/indigenous/supports_others {Yes, No}.
- `respond` uses `match(...) == "eligible"` instead of `is_eligible`.
- `ai.parse_eligibility` prompt and validation accept the new keys (unknown values dropped, not fatal); DEFAULT_CRITERIA extended.

- [ ] **Step 1: Failing tests:** `test_match_eligible_maybe_no` (traits_any ["Working student"]: user with trait → eligible; user without Step 2 → maybe ["more"]; user with Step 2 lacking it → no); `test_employed_rules` (employed True: work trait + no employment → maybe ["employment"]; `more_done` no work trait → no); `test_public_only_unknown_school_no`; `test_may_qualify_endpoint` (count and groups); `test_private_requires_consent` (consent false → 422; field not in study → 422; ok → stored and study becomes eligible); `test_private_never_leaks` (after a private answer + response, `json.dumps` of results, my-studies, feed and `/me` of the researcher contains neither the value key nor "civil_status"); `test_parse_accepts_new_keys` (stub client returns `levels`, `traits_any`, bogus trait → bogus dropped).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** full suite → PASS.
- [ ] **Step 5: Commit** `feat(backend): tri-state matching, may-qualify and private answers`.

### Task 6: Seed — richer profiles and a may-qualify study

**Files:** Modify `backend/app/seed.py`, `tests/test_seed.py`

- [ ] **Step 1: Failing test:** `test_seed_has_maybe_study` (fresh BatStateU user who skipped Step 2 has `may-qualify.count >= 1`).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement:** BatStateU study "Working students and academic load" (Business and Management) with `traits_any ["Working student"]`, `employed: true`. No second community (MVP is BatStateU-only).
- [ ] **Step 4: Run** full suite → PASS.
- [ ] **Step 5: Commit** `feat(backend): seed a may-qualify study`.

### Task 7: Invite page, share panel, return-to-study (frontend)

**Files:** Create `components/SharePanel.jsx`, `views/Invite.jsx`; Modify `router.js` (`invite` route `^/invite/([\w-]+)$`, `inviteLink(token)`), `App.jsx` (invite is public), `StudyPost.jsx` (Share opens panel), `MyResearch.jsx`, `SignUp.jsx`/`Onboarding.jsx` (`next`), `package.json` (`qrcode`)

**Interfaces:** Consumes Task 2 route. `inviteLink(token: string): string`. `next` stored as `sessionStorage['respondee.next']` (try/catch), consumed once after Step 1 completes or on log-in of a finished profile.

- [ ] **Step 1:** `npm i qrcode`. SharePanel: inline below the post actions (not a modal), shows the link in a read-only input + "Copy link" (toast "Link copied"), a QR `<img>` from `QRCode.toDataURL(link, { width: 240, margin: 1, color: { dark: '#0f0d14', light: '#ffffff' } })` with `alt="QR code for this study's invite link"`, "Download QR" (`<a download="respondee-invite.png">`), and "Share…" only when `matchMedia('(pointer: coarse)')` and `navigator.share`. Invite page per spec: heading "<Author> invited you to answer their study", study card (reuse `StudyPost` preview card), abstract, button by visitor state (signed out / same community / other community / closed-or-full) with the spec's exact copy, footer line linking to `#/welcome`.
- [ ] **Step 2: Verify** (playwright, scratchpad script): signed-out open invite → button "Sign up to answer and earn +N tokens" → sign up + Step 1 → lands on `#/study/<id>`; (other-community state covered by code only; not reachable in the MVP); decode the QR PNG in the test with `jsQR` (scratchpad dependency only) and assert it equals the link; phone width no horizontal scroll.
- [ ] **Step 3: Commit** `feat(frontend): invite links, QR share panel, return to study after sign-up`.

### Task 8: Landing, footer, legal and contact pages (frontend)

**Files:** Create `views/Legal.jsx` (`Privacy`, `Terms` exports), `views/Contact.jsx`; Modify `Landing.jsx`, `SignUp.jsx`, `router.js` (`privacy`, `terms`, `contact`), `App.jsx` (public routes), `styles.css` (`.legal` prose at 70ch), `README.md`, `PRODUCT.md`

- [ ] **Step 1:** Hero and copy per Global Constraints; hint line "Now open for BatStateU students. More universities soon."; About and FAQs school-neutral; add FAQ "Can students from other schools see my study?" (answer per spec); footer columns per spec, bottom line "© 2026 Respondee Labs"; Landing nav + footer shared by legal/contact pages (extract `LandingFrame` inside `Landing.jsx`). Privacy and Terms contain every item listed in the spec's Legal section, effective date "November 11, 2026", operator name per Global; Privacy says what Gemini receives exactly as the spec states. Contact form posts to `/api/contact`, topic select with the four topics, inline errors, success "Thanks, we'll get back to you by email."; Privacy links "send a Privacy request" to `#/contact?topic=Privacy%20request` (preselect). SignUp placeholder `you@university.edu.ph`, copy "Use your university email." `grep -rln "BatStateU\|Batangas" frontend/src/views frontend/src/components` must return nothing.
- [ ] **Step 2: Verify:** build; screenshots of `#/welcome`, `#/privacy`, `#/terms`, `#/contact` at 1440 and 390; contact submit shows success; grep check above empty.
- [ ] **Step 3: Commit** `feat(frontend): new hero, school-neutral copy, privacy, terms, contact`.

### Task 9: Onboarding, profile page, may-qualify card, create-study criteria (frontend)

**Files:** Create `data/places.js`, `data/programs.js`, `components/SearchSelect.jsx`, `components/MayQualify.jsx`, `views/Profile.jsx`; Modify `Onboarding.jsx`, `App.jsx` (`#/profile` → Profile, `#/onboarding/more`), `Feed.jsx`, `CreateStudy.jsx`, `StudyPost.jsx` (`eligibilityLine` covers new keys)

**Interfaces:** Consumes Tasks 4–5 routes and `user_out` fields. `SearchSelect({ id, label, options: string[] | {value,label}[], value, onChange, allowOther })` with combobox ARIA (`role="combobox"`, `aria-expanded`, listbox, arrow keys, Enter, Escape).

- [ ] **Step 1:** `places.js`: the 149 Philippine cities with province and region (PSGC names; no invented places), plus "Other municipality" which reveals a province select and text input. `programs.js`: ~40 common programs mapped to FIELDS, plus Other (text + field select). Onboarding Step 1 (5 inputs, progress "Step 1 of 2", celebration on finish → feed) and Step 2 (chips screen "Help us match you", Skip link, +5 on finish). Feed shows `MayQualify` card when `count > 0`: "N more studies may fit you" + "Answer M quick questions" → inline sheet with only the missing groups (Step 2 chips, employment block, private questions each with consent checkbox naming the study title and "Prefer not to say"). Profile page sections and "How we match you" tag list; line "Your private answers are never shown to researchers." CreateStudy criteria editor adds Levels chips, Fields multi-select, "Which describe them?" traits chips, Employed (Any/Yes/No), Public universities only checkbox, "Also require (asked privately)" with the four sensitive fields.
- [ ] **Step 2: Verify** (playwright): new user finishes Step 1 in ≤ 6 interactions and reaches the feed; skipping Step 2 shows the may-qualify card (seeded working-student study); answering it surfaces that study in the feed; profile edit doesn't change balance; researcher creates a study with traits criteria. Phone width: no horizontal scroll; SearchSelect works by keyboard.
- [ ] **Step 3: Commit** `feat(frontend): two-step onboarding, profile page, may-qualify, richer criteria`.

### Task 10: Demo script and finish

**Files:** Modify `README.md` (demo script: invite + QR beat, communities beat with a UP account), `DESIGN.md` only if new components need recording.

- [ ] **Step 1:** Full run-through from a fresh backend following the README at 1440 and 390; `pytest -q` all pass; `npm run build` ok; impeccable detect on `frontend/src` clean or triaged.
- [ ] **Step 2: Commit** `docs: demo script for communities and invites`.
