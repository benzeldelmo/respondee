# Supabase, accounts and security — design

Date: 2026-11-10. Builds on `feat/demo-prototype` (last good demo commit `c87d044`). User decisions: approach **B** (auth and database move together), **cloud** Supabase, start before the pitch, "security is a must".

## Intent

Respondee holds students' identities, background details and sensitive answers. Move it from an in-memory demo to a real, secured product: Supabase Auth with email + password, Supabase Postgres for all data, consent captured before an account exists, rate limits, reports with admin review, and every reasonable protection for users and their data under the Philippine Data Privacy Act (RA 10173).

## Goals

1. Sign up / log in with email + password (Supabase Auth). Email confirmation required. Forgot password by email link. Passwords hashed by Supabase (bcrypt); never seen by our code.
2. Only open schools can sign up (`RESPONDEE_OPEN_SCHOOLS`, default BatStateU), enforced server-side.
3. Terms of Service and Privacy Policy accepted (unticked checkbox) **before** the account is created; versions and time recorded. Age 18+ declared.
4. Cookie / storage notice on first visit.
5. All app data in Supabase Postgres with integrity enforced by the database.
6. Rate limits on every write and every AI call.
7. Reports (bugs, content, privacy, abuse) from anywhere in the app; admin review dashboard with audit log.
8. Users can download their data and delete their account themselves.
9. Hardened HTTP: CORS allowlist, security headers, HTTPS in production, no demo identity in production.

## Non-goals

- Google sign-in (kept out for now; Supabase can add it later with one provider setting). *My call: the user asked for passwords; Google adds config and a second path to secure.*
- Multi-instance rate limiting (Redis) — single backend instance.
- Lawyer-reviewed legal text; NPC registration (process, listed under Operations).

## Anti-goals

- No secret (service role key, DB URL, Gemini key, Turnstile secret, data key) ever in the browser, git, logs or chat.
- No table readable or writable with the public anon key.
- No way to make yourself admin from the app.
- No sign-up path that skips consent or the school check, even by calling Supabase directly.
- No message that reveals whether an email has an account.

## Approaches

| Topic | Options | Chosen |
|---|---|---|
| Sequencing | A: auth first, DB later. B: auth + DB together. | **B** (user). Fallback for the pitch: commit `c87d044`. |
| Where Supabase runs | Local (Docker) / Cloud | **Cloud** (user). |
| Who writes data | FastAPI only (service connection) / browser via supabase-js + RLS policies | **FastAPI only** (my call, agreed earlier): tokens, eligibility and payouts are rules that must not be bypassable; RLS on with **no policies** = deny all for anon/authenticated. |
| DB access from Python | psycopg 3 over `SUPABASE_DB_URL` / supabase-py over REST | **psycopg 3**: real transactions, row locks, constraints. |
| Token verification | PyJWT against Supabase JWKS / call Supabase per request | **PyJWT + JWKS** (cached), audience `authenticated`; HS256 legacy secret accepted if `SUPABASE_JWT_SECRET` set. |

## Design

### Accounts (Supabase Auth)

- Frontend uses `@supabase/supabase-js` with the anon key: `signUp`, `signInWithPassword`, `resetPasswordForEmail`, `updateUser({ password })`, `signOut`. Session persisted by supabase-js; access token sent to FastAPI as `Authorization: Bearer`.
- Sign-up form: name, university email, password (min 10, shown strength hint), confirm password, "I am 18 or older" and "I agree to the Terms of Service and Privacy Policy" (links open in a dialog/new tab), CAPTCHA when configured. Sends `options.data = { name, consent: { terms: "2026-11-11", privacy: "2026-11-11", age18: true } }`.
- **Server-side gate — Supabase "Before User Created" Auth Hook** (Postgres function `public.before_user_created`): rejects unless the email domain's community is in the open-schools table and `consent` with current versions and `age18` is present. So calling the Supabase API directly cannot skip either.
- Email confirmation required; confirm/reset links return to `SITE_URL/#/auth/callback`.
- Forgot password: always "If that email has an account, we've sent a reset link." Reset page sets the new password, then signs out other sessions (`signOut({ scope: 'others' })`).
- Password policy in Supabase settings: min length 10, require letters + digits. Leaked-password protection noted (Pro plan).
- CAPTCHA: Cloudflare Turnstile via Supabase's built-in CAPTCHA protection, on sign-up, log-in and reset; off until keys exist.
- Backend: `current_user` verifies the JWT (signature, `exp`, `aud`) — an unconfirmed user cannot get a session at all, so no extra confirmation claim is checked — loads or creates the app profile row for `sub` on first request, rejects suspended users (403).
- The `X-User-Id` demo identity and `/api/signup` are removed. Tests mint JWTs with a test key.

### Database (Supabase Postgres)

Tables (all `public`, RLS **enabled**, no policies; backend connects as the `postgres` role):

- `profiles` (id uuid = auth user id, email, name, community, balance int `check (balance >= 0)`, profile jsonb, role text default 'student', suspended_at, created_at)
- `consents` (user_id, kind 'terms'|'privacy'|'age18', version, accepted_at, ip_hash) — append-only
- `studies` (… existing fields, questions jsonb, criteria jsonb, invite_token unique, community, status)
- `responses` (id, study_id, user_id **nullable** (null after account deletion), answers jsonb, duration, flags, status, `unique(study_id, user_id)`)
- `starts` (study_id, user_id, started_at, pk both)
- `comments`, `hearts` (pk study_id+user_id)
- `txns` (append-only ledger; trigger forbids UPDATE/DELETE)
- `private_answers` (user_id, field, value_enc bytea via `pgp_sym_encrypt` with `RESPONDEE_DATA_KEY`, consented_study_id, created_at)
- `reports`, `contacts`, `audit_log`, `open_schools`
- Money-moving actions (publish/hold, respond/pay, approve, reject, close/refund, insights charge/refund) run in one transaction with `SELECT … FOR UPDATE` on the balance/study row.
- Migrations: numbered SQL files in `supabase/migrations/`, applied by `python -m app.migrate` (tracks applied files in `schema_migrations`).
- Seed: `python -m app.seed_remote` creates demo Auth users through the Admin API (passwords from `.env`, never committed) and the demo studies/responses.

### Decisions from the builder check (2026-11-10)

- **Email (user):** Supabase's built-in email for the demo; teammates are added as Supabase team members so confirmation/reset emails reach them. A real sender (e.g. Resend with SPF/DKIM on an owned domain) is required before real students join; `SECURITY.md` lists it as a launch blocker.
- **Plan (user):** Supabase Free for now. No backups/PITR or leaked-password check on Free; documented as launch blockers. Free projects pause after ~1 week idle: a pre-pitch check script confirms the project is up.
- **Pitch (user):** recorded on the Supabase version. Build order with a cut line: (1) migrations + DB layer, (2) auth + consent + school gate, (3) port all routes + rate limits + headers, (4) frontend auth screens + cookie notice → **demo-ready line**; then (5) reports + admin, (6) export + delete, (7) CAPTCHA wiring, SECURITY.md, runbook.
- **Account deletion (my call):** `txns` rows keep amounts; `user_id` replaced by an anonymous id through one `SECURITY DEFINER` function that is the only thing allowed past the append-only trigger. The user's studies are closed with refunds and kept with author shown as "Deleted user"; other students' responses to them are kept.
- **Supabase settings (my call):** changed by the owner from a runbook checklist (`docs/supabase-runbook.md`); no management token shared.
- **Hosting-dependent pieces (my call):** DB through the session pooler (port 5432); real client IP header configurable (`TRUSTED_PROXY_HEADER`); security headers set in FastAPI now and in the frontend host's config at deployment.
- **Auth hook fallback:** if "Before User Created" isn't available on the plan, a `BEFORE INSERT` trigger on `auth.users` raising an exception enforces the same rules. Consent rows are written by an `AFTER INSERT` trigger on `auth.users`, not trusted from user-editable metadata later.

### Rate limits (backend, per user id, else per IP)

| Action | Limit |
|---|---|
| Submit response | 10 / min |
| Comment | 5 / min |
| Heart | 30 / min |
| Publish study | 10 / day |
| AI parse / AI insights | 10 / hour |
| Report, contact | 5 / hour |
| Data export | 3 / hour |
| Everything else | 120 / min |

429 with `Retry-After` and "You're going a bit fast. Try again in a minute." Sign-up/log-in/reset limits are Supabase's.

### Reports and admin

- `POST /api/reports` (signed in): `{category: bug|content|spam|privacy|other, description 10–2000, target_type?: study|comment|user, target_id?, page?}`, optional screenshot (PNG/JPEG/WebP, ≤ 5 MB, re-checked by magic bytes) stored in a **private** Supabase Storage bucket `report-files` via the service key; admins see it through short-lived signed URLs.
- UI: "Report" on posts, comments, study pages (menu), and a "Report a problem" page; reporter sees their reports with status Received / In review / Resolved.
- Admin (`role = 'admin'`, set only by SQL): `#/admin` queue with filters; actions: mark in review/resolved with note, hide comment, close study (refunds as usual), suspend/unsuspend user. Every admin action → `audit_log` (who, what, target, when, note).

### Privacy controls

- Profile → "Download my data" (JSON: profile, consents, studies, responses, comments, token history; private answers listed by field with value).
- Profile → "Delete my account": re-enter password; deletes profile, private answers, comments and hearts; consent records are **kept 1 year, then purged** (my call: we must be able to prove consent was given); responses anonymized (`user_id = null`), auth user deleted via Admin API. Owned open studies are closed with refunds first.
- Researchers never receive respondent ids (already true).

### HTTP hardening

- CORS: only `SITE_URL` origins.
- Headers on every API response and in the frontend host config: `Strict-Transport-Security`, `Content-Security-Policy` (self, Supabase URL, Turnstile, Google Fonts), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `frame-ancestors 'none'`.
- Request body size limit (1 MB JSON, 5 MB report upload).
- Errors never leak stack traces or SQL.

### Cookie / storage notice

First visit: bottom notice "Respondee uses only essential storage to keep you signed in and remember your choices. No ads or tracking." [OK] [Learn more → Privacy Policy §Cookies]. Dismissal stored in `localStorage`. Privacy Policy gains a Cookies section. No non-essential scripts exist; if analytics are ever added, they must wait for an explicit opt-in.

### Legal pages

Terms and Privacy updated for passwords (not Google), Supabase as processor (Singapore region), data export/deletion, reports, retention (consents 1 year after deletion), Cookies section, breach notification. Version string `2026-11-11` shown and recorded.

### Operations (documented in `SECURITY.md`, not code)

Data Protection Officer contact, 72-hour NPC breach notification, key rotation steps, enabling Supabase backups/PITR, Dependabot + `npm audit` + `pip-audit`, never deploying with dev settings.

### Testing

- Backend tests run against a **local PostgreSQL** (Homebrew `postgresql@16`, throwaway data dir per run) with the same migrations; Supabase-specific pieces (auth hook function, storage) tested with stubs; JWTs minted with a test key.
- End-to-end check in the browser against the real cloud project once keys exist: sign up → confirm email → log in → onboarding → answer → report → admin review → export → delete.
- `/security-review` on the branch at the end.

## Left to the builder

Exact table column types beyond the above; JWKS cache duration; UI layout of admin queue within DESIGN.md.
