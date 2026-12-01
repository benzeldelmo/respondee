# University sign-up, admin side, profile-as-settings, landing refresh: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Students sign in with a recognized university email (BatStateU with logo), answer general-to-specific background questions with type-to-search, find all settings in their profile, and operators run the app from an admin side. The landing page gets a calmer animated look and dark mode passes contrast.

**Architecture:** A university registry (static entries plus admin-approved ones in the store) replaces the open-signup env switch. Step 1 of the profile takes a birth date and a campus → college → program path from the registry catalog. Admin endpoints live under `/api/admin/*`, gated by `RESPONDEE_ADMIN_EMAILS`, with every action written to an audit log; the React app gets an `#/admin` area with its own layout.

**Tech Stack:** FastAPI + pydantic + pytest (backend/.venv), React 19 + Vite + plain CSS + lucide-react, in-memory `Store`.

**Spec:** `docs/superpowers/specs/2026-11-10-university-onboarding-profile-landing-design.md`

## Global Constraints

- BatStateU domain `batstate-u.edu.ph` (and any subdomain) → full name "Batangas State University – The National Engineering University", short name "BatStateU".
- Unrecognized `.edu`/`.edu.ph` emails cannot sign up; they get a request form. Non-university emails are refused as today.
- `RESPONDEE_OPEN_SCHOOLS` is removed from code, `.env`, `.env.example`, README.
- Admins: emails listed in `RESPONDEE_ADMIN_EMAILS` (comma-separated). Demo seeds `admin@g.batstate-u.edu.ph`; `.env` lists it.
- Every `/api/admin/*` endpoint returns 403 to non-admins; every admin write appends an audit entry (admin id, action, target, reason, time).
- Admin responses never include a user's `private` (sensitive) answers.
- Minimum age 16, maximum 80, computed from birth date.
- Sex values stay `F`, `M`, `X` (X = Prefer not to say).
- Logo: official file from batstate-u.edu.ph saved under `frontend/public/logos/`; never redrawn.
- Copy: plain sentences, sentence case, no "BatStateU only" wording.

## Review Focus

1. Birth date on a leap day or in the future → age computed correctly; future dates refused (Task 2 test `test_birth_date_rules`).
2. A suspended user holding a live session token → blocked on the next request, not only new sign-ins (Task 4 test `test_suspended_session_blocked`).
3. Approving a university request twice, or for a domain already recognized → 409, no duplicate registry entry (Task 4 test `test_approve_twice_conflicts`).
4. Program typed by hand when the registry has a catalog → accepted only with `program_other: true` (Task 2 test `test_program_must_match_catalog_unless_other`).
5. Admin token adjustment that would make a balance negative → 400, balance unchanged (Task 4 test `test_adjust_tokens_never_negative`).

---

### Task 1: University registry, sign-up gate, requests

**Files:**
- Create: `backend/app/universities.py`
- Modify: `backend/app/communities.py`, `backend/app/main.py` (signup, google login, `user_out`), `backend/app/store.py` (`UniversityRequest`, `Store.universities`, `Store.uni_requests`), `backend/.env`, `backend/.env.example`, `README.md`
- Test: `backend/tests/test_universities.py`; update `backend/tests/test_communities.py`, `backend/tests/test_auth.py`

**Interfaces:**
- Produces: `universities.STATIC: dict[str, dict]` (domain → `{"name", "short", "logo", "public", "catalog"}`), `universities.find(store, community) -> dict | None`, `universities.catalog(store, community) -> list[dict]` (campuses `[{"name", "colleges": [{"name", "programs": [str]}]}]`), `communities.school_info(community, store=None) -> {"domain","name","short","logo","public"}`, `store.universities: dict[str, dict]` (admin-approved), `store.uni_requests: dict[str, UniversityRequest]`.
- `UniversityRequest(id, email, domain, university_name, note, status: "pending"|"approved"|"rejected", created_at, reason="")`.
- Endpoints: `POST /api/universities/lookup {email}` → `{"recognized": bool, "domain", "name", "short", "logo"}` (400 for non-university email); `POST /api/university-requests {email, university_name, note?}` → `{"ok": true}`; signup/google return 403 `"Your university isn't on Respondee yet. Send a request and we'll let you know."` for unrecognized domains.

- [ ] **Step 1: Failing tests** in `test_universities.py`:
  - `test_lookup_batstateu_subdomain`: `lookup("ana@g.batstate-u.edu.ph")` → recognized, name "Batangas State University – The National Engineering University", short "BatStateU", logo "/logos/batstateu.png".
  - `test_unrecognized_university_cannot_sign_up`: signup `bo@dlsu.edu.ph` → 403 with "isn't on Respondee yet".
  - `test_request_university`: POST request for `bo@dlsu.edu.ph` → 200; second pending request from same email → 409; non-university email → 400.
  - `test_catalog_has_batstateu_campuses`: `catalog(store, "batstate-u.edu.ph")` has 11 campuses, "Alangilan" includes college "College of Informatics and Computing Sciences" with "BS Information Technology".
- [ ] **Step 2:** run `backend/.venv/bin/python -m pytest -q tests/test_universities.py` → FAIL (module missing).
- [ ] **Step 3:** implement. Catalog data copied from the user's starter dataset (campus → college label → programs; "(verify …)" notes dropped from titles; vague rows like "Science- and mathematics-related programs" skipped). UP stays static with `catalog: []`, name "University of the Philippines", short "UP". Remove `open_schools`; `signup_error` checks the registry. Update `test_communities`/`test_auth` expectations to the new 403.
- [ ] **Step 4:** full suite green.
- [ ] **Step 5:** commit `feat(auth): university registry, sign-up gate and requests`.

### Task 2: Step 1 background questions from the catalog

**Files:**
- Modify: `backend/app/profile.py` (`Step1`, `Step2`, `program_field_for`), `backend/app/main.py` (`PUT /api/me/profile`, catalog endpoint), `backend/app/seed.py`, `backend/tests/conftest.py` (`DEFAULT_PROFILE`)
- Test: `backend/tests/test_profile.py`

**Interfaces:**
- `Step1`: `name: str (1–80)`, `birth_date: date`, `sex: "F"|"M"|"X"`, `campus: str (1–80)`, `college: str (1–120)`, `program: str (1–120)`, `program_other: bool = False`, `year_level: int 1–6`. Server stores also `age` (computed) and `program_field` (from `program_field_for(program) -> str`, keyword map onto `FIELDS`, default "Others"). `user.name` is updated from `name`.
- `Step2` gains optional `city`, `province`, `region`.
- `GET /api/me/catalog` → `{"university": {...school_info}, "campuses": catalog}` for the caller's community.

- [ ] **Step 1: Failing tests:**
  - `test_birth_date_rules`: birth date 20 years ago → `profile.age == 20`; 15 years ago → 422; tomorrow → 422; `2004-02-29` accepted.
  - `test_program_must_match_catalog_unless_other`: BatStateU user, campus "Alangilan", college "College of Informatics and Computing Sciences", program "BS Basket Weaving" → 422; same with `program_other: true` → 200, `program_field == "Others"`.
  - `test_campus_must_exist_when_catalog_exists`: campus "Atlantis" → 422.
  - `test_program_field_derived`: "BS Information Technology" → "Information Technology"; "BS Nursing" → "Health Sciences".
  - `test_city_moves_to_step2`: step 2 accepts `city`, `province`, `region`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implement; update `DEFAULT_PROFILE` to the new shape (birth date computed relative to today so age is 20); update seed people to the new shape (Alangilan / CICS / BS Information Technology etc.); fix any test still sending the old shape.
- [ ] **Step 4:** full suite green.
- [ ] **Step 5:** commit `feat(profile): general-to-specific background questions with birth date`.

### Task 3: Sign-in and onboarding screens

**Files:**
- Modify: `frontend/src/views/SignUp.jsx`, `frontend/src/components/ProfileForms.jsx` (`Step1Form`), `frontend/src/views/Onboarding.jsx`, `frontend/src/components/SearchSelect.jsx` (if it lacks an "isn't listed" option), `frontend/src/styles.css`
- Create: `frontend/public/logos/batstateu.png` (official logo), `frontend/src/components/UniversityBadge.jsx`

**Interfaces:** consumes Task 1 lookup/request endpoints and Task 2 `GET /api/me/catalog` and the new `Step1` body.

- [ ] **Step 1:** Sign-in: as the email is typed (debounced 300 ms, once it has `@` and a dot after), call lookup; show `UniversityBadge` (logo + full name) when recognized; when not, show "Your university isn't on Respondee yet" and a request form (university name, optional note) that posts the request and confirms.
- [ ] **Step 2:** Step 1 form in this order: name (prefilled), birthday (`<input type="date">`, max = today − 16 years), sex chips (Female, Male, Prefer not to say), university (read-only badge), campus (SearchSelect), college (SearchSelect filtered by campus), program (SearchSelect filtered by college, last option "My program isn't listed" reveals a text input and sends `program_other: true`), year level chips (1st–5th, Graduate). Changing campus clears college and program; changing college clears program.
- [ ] **Step 3:** move city/province/region inputs to the step 2 form.
- [ ] **Step 4:** `npx vite build` passes; screenshot sign-in (recognized and unrecognized) and step 1 at 1280 and 390; fix what looks wrong.
- [ ] **Step 5:** commit `feat(frontend): university-aware sign-in and step-1 form`.

### Task 4: Admin backend

**Files:**
- Create: `backend/app/admin.py` (router factory `admin_routes(app, store, current_user)`), `backend/tests/test_admin.py`
- Modify: `backend/app/store.py` (`User.suspended: bool`, `Study.hidden: bool`, `Store.audit`, `Store.reports`, `Store.ads`, `ContactMessage.resolved`), `backend/app/main.py` (`current_user` blocks suspended; feed excludes hidden; `user_out.is_admin`; report endpoints; ads read from `store.ads`), `backend/app/ads.py` (seed `store.ads` from `SAMPLE_ADS`), `backend/app/seed.py` (admin user)

**Interfaces:**
- `auth.is_admin(user) -> bool` (email in `RESPONDEE_ADMIN_EMAILS`, case-insensitive).
- `AuditEntry(admin_id, action, target, reason, at)`; `Report(id, reporter_id, kind: "study"|"comment", target_id, reason: "spam"|"inappropriate"|"misleading"|"other", note, status: "open"|"dismissed"|"actioned", created_at)`.
- Student: `POST /api/reports {kind, target_id, reason, note?}` → 200; target must be visible to the reporter (same community).
- Admin: `GET /api/admin/overview`; `GET /api/admin/university-requests`; `POST /api/admin/university-requests/{id}/approve {name, short, public}`; `POST /api/admin/university-requests/{id}/reject {reason}`; `GET /api/admin/universities`; `GET /api/admin/users?q=`; `GET /api/admin/users/{id}`; `POST /api/admin/users/{id}/suspend {reason}`; `POST /api/admin/users/{id}/restore`; `POST /api/admin/users/{id}/tokens {amount, reason}`; `GET /api/admin/studies?status=`; `POST /api/admin/studies/{id}/hide {reason}`; `POST /api/admin/studies/{id}/unhide`; `POST /api/admin/studies/{id}/close {reason}`; `GET /api/admin/reports`; `POST /api/admin/reports/{id}/resolve {action: "dismiss"|"hide_study"|"delete_comment", reason}`; `GET /api/admin/messages`; `POST /api/admin/messages/{id}/resolve`; `GET /api/admin/ads`; `POST /api/admin/ads {sponsor,title,body}`; `PUT /api/admin/ads/{id} {sponsor?,title?,body?,active?}`; `GET /api/admin/audit`.
- Every admin write needs a non-empty `reason` where listed and appends to `store.audit`.

- [ ] **Step 1: Failing tests** (`test_admin.py`): `test_admin_only` (student → 403 on overview), `test_overview_counts`, `test_approve_request_lets_domain_sign_up`, `test_approve_twice_conflicts`, `test_reject_request`, `test_suspended_session_blocked`, `test_restore_user`, `test_adjust_tokens_never_negative`, `test_adjust_tokens_needs_reason`, `test_hide_study_removes_from_feed`, `test_close_study_refunds_owner`, `test_report_and_resolve_hide`, `test_report_comment_delete`, `test_messages_resolve`, `test_ads_crud_and_inactive_hidden_from_students`, `test_admin_user_detail_has_no_private_answers`, `test_every_write_is_audited`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implement; reuse the existing close-study refund path.
- [ ] **Step 4:** full suite green.
- [ ] **Step 5:** commit `feat(admin): admin API with audit log, reports, suspensions, ads`.

### Task 5: Admin screens and report action

**Files:**
- Create: `frontend/src/views/admin/AdminApp.jsx` (layout + section switch), `frontend/src/views/admin/sections.jsx` (Overview, Requests, Universities, Users, Studies, Reports, Messages, Ads, Audit), `frontend/src/components/ReportButton.jsx`
- Modify: `frontend/src/router.js` (`admin` route `/admin` and `/admin/:section`), `frontend/src/App.jsx` (render `AdminApp` for admins; non-admins see "Not found"), `frontend/src/components/StudyPost.jsx`, `frontend/src/components/Comments.jsx` (report action), `frontend/src/views/Profile.jsx` (link "Admin" for admins), `frontend/src/styles.css`

- [ ] **Step 1:** Admin layout: top bar (wordmark + "Admin" + back to app), section list (left on desktop, scrollable tabs on phones), content area with tables that turn into stacked cards under 720 px. Every destructive action opens a confirm dialog with a required reason field.
- [ ] **Step 2:** Report action: "Report" in the study's more menu and on each comment; a sheet with the four reasons and an optional note; confirms "Thanks. An admin will review it."
- [ ] **Step 3:** build passes; sign in as the demo admin and screenshot each section at 1280 and 390; fix what looks wrong.
- [ ] **Step 4:** commit `feat(frontend): admin side and report action`.

### Task 6: Profile as settings, floating mobile nav

**Files:**
- Modify: `frontend/src/views/Profile.jsx` (one column: photo & name → background profile → appearance → account → help → admin link if admin → log out; reuse the panels from `Settings.jsx`), `frontend/src/views/Settings.jsx` (export the section components; route `/settings` redirects to `/profile`), `frontend/src/components/Shell.jsx` (remove Settings nav item; mobile tab bar becomes a floating pill), `frontend/src/router.js`, `frontend/src/styles.css`

- [ ] **Step 1:** single-column profile with section headings; no tabs.
- [ ] **Step 2:** floating pill: fixed, inset 12 px from the sides, bottom = 12 px + safe-area, radius 999 px, frosted `var(--glass)` surface with hairline border and soft shadow, active tab shows a filled pill behind its icon; page content gets bottom padding so the last item clears it.
- [ ] **Step 3:** build; screenshots at 390 (light and dark) and 1280; fix.
- [ ] **Step 4:** commit `feat(frontend): profile as settings, floating pill nav`.

### Task 7: Landing refresh and dark contrast audit

**Files:**
- Modify: `frontend/src/views/Landing.jsx`, `frontend/src/styles.css`
- Create: `frontend/src/components/HowItWorksDemo.tsx` (stageshow kit, one short loop per step or one loop through the steps), `frontend/scripts/contrast-audit.mjs` (computes WCAG ratios for each text/surface token pair in light and dark)

- [ ] **Step 1:** background grid: 1 px lines every 48 px in `var(--line)` at low opacity, radial mask fading toward the edges, behind hero and section heads only.
- [ ] **Step 2:** "How it works" gets a stageshow demo beside the steps (stageshow rules: real UI, one focal action per beat, payoff holds, poster frame meaningful, reduced motion shows the poster).
- [ ] **Step 3:** spacing and type cleanup: one max width, consistent section rhythm, fewer borders.
- [ ] **Step 4:** run `node frontend/scripts/contrast-audit.mjs`; every body pair ≥ 4.5:1, large text and UI ≥ 3:1 in both themes; adjust dark tokens until it passes. Also screenshot the landing in dark.
- [ ] **Step 5:** build, screenshots at 1280 and 390, light and dark; commit `feat(landing): grid, how-it-works demo, dark contrast`.
