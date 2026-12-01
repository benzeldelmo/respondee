# Sign-up and log-in restructure, demo-only AI

Date: 2026-11-11. Status: draft, waiting for approval. The user chose demo-only reset and demo-only AI. Scope: AIdeathon prototype demo. Data lives in memory and resets on restart.

## Intent

Students sign up and log in in one clear place, using either Google (university accounts only) or email and password. Forgotten passwords have a reset path. All AI features return fixed demo output, so the demo does not depend on a live model.

## Goals

- Log in with Google, only for recognized university email domains.
- Sign up and log in with email and password.
- Forgot password: request a reset, get a reset link, set a new password.
- AI features (criteria parsing, study summary, question import) return demo output, with no live Gemini calls.

## Non-goals

- Real email delivery. Reset links show on screen and in the server log.
- Changing university recognition rules (`communities.py`, `universities.py`).
- Two-factor sign-in, account deletion, social logins other than Google.
- A real password store. Passwords are hashed in memory only.

## Constraints

- In-memory `Store` (`backend/app/store.py`).
- Google sign-in (`/api/auth/google`) and university checks (`communities.signup_error`) stay as they are.
- Dev-mode `POST /api/signup` (no password) is replaced by email and password sign-up.
- Admin access stays as it is: admin endpoints need a real session token.
- Passwords hashed with `hashlib.scrypt` (standard library, no new dependency).

## Design

### Sign-up and log-in
- `POST /api/auth/signup` `{email, password, name}`: email must pass `communities.signup_error`. Password at least 8 characters. Email already registered returns 409. Creates the user and starts a session.
- `POST /api/auth/login` `{email, password}`: wrong email or password returns 401 with one message for both. Starts a session.
- Google sign-in is unchanged. If a user with that email already exists from email and password sign-up, Google sign-in logs into the same account (one account per email).
- Store: `User` gains `password_hash: str | None` (None for Google-only accounts) and `password_salt`. Hash format fixed in one helper.

### Forgot password (demo)
- `POST /api/auth/forgot` `{email}`: always returns 200 with the same message, whether or not the email exists (no account enumeration). If the account exists and uses a password, creates a reset token (expires in 30 minutes, one use) and stores it in `store.reset_tokens`. The reset link is printed to the server log and returned in the response only when `RESPONDEE_DEV_AUTH=1`, so the demo can show it on screen.
- `POST /api/auth/reset` `{token, password}`: checks token exists, not expired, not used. Sets the new password, marks the token used, and ends all open sessions for that user.
- Frontend: "Forgot password?" link on log-in; reset page at `#/reset?token=...`. In demo mode the forgot page shows the link on screen.

### Frontend
- `SignUp.jsx`: step 1 is the university email check (existing lookup). Then two options: "Continue with Google" (existing button, university-only) or email and password form.
- Log-in screen: same two options, plus "Forgot password?".
- Reset page: new password and confirm.

### Demo AI
- `POST /api/eligibility/parse`, `POST /api/ai/import-questions`, `POST /api/studies/{id}/insights`: return fixed demo output shaped like the real response. The parse endpoint returns a fixed criteria set for any input. Import returns a fixed list of sample questions regardless of the uploaded file. Insights return a fixed sample summary.
- Demo output is labelled as demo in the response (`"demo": true`), and the UI shows a small "Demo output" note.
- `backend/app/ai.py` keeps its code but is not called unless `RESPONDEE_LIVE_AI=1` is set. (My call: keeps the real path for later.)
- Gemini key stays in `backend/.env` only.

## Tests

- Sign-up: valid university email and password creates the account; duplicate email returns 409; short password returns 422; non-university email returns the existing error.
- Log-in: correct password works; wrong password and unknown email return the same 401.
- Google login with an existing password account uses that account.
- Forgot: unknown email returns the same 200; known email creates one token; token resets password once; second use fails; expired token fails; reset ends old sessions.
- AI demo: each AI endpoint returns `"demo": true` and makes no call to Gemini (patched to raise in the test).

## Calls made without asking

- Reset link is shown on screen only when `RESPONDEE_DEV_AUTH=1`; otherwise it is only in the server log.
- Reset token lifetime 30 minutes, one use.
- `RESPONDEE_LIVE_AI=1` re-enables the real AI path.
- Password minimum 8 characters, no other rules.
