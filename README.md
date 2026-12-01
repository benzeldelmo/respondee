# Respondee

Be part of the answer. University students discover research, answer questionnaires and earn tokens, and publish their own studies to schoolmates who qualify. Each university is its own community, set by the student's school email. The MVP is open to BatStateU first.

AI helps with two jobs: turning a researcher's description of who can answer into criteria, and writing a plain-language summary of computed results. Matching, quality flags and statistics are plain rules.

Data lives in memory and resets when the backend restarts.

## Run it

You need Python 3.11+ and Node 20+.

**Backend** (terminal 1):

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --port 8000
```

Settings in `backend/.env`:

| Variable | What it does |
|---|---|
| `GEMINI_API_KEY` | Gemini key for the two AI features. Without it the app runs and the AI buttons say AI is unavailable (no tokens charged). |
| `GEMINI_MODEL` | Defaults to `gemini-3.5-flash`. |
| `GOOGLE_CLIENT_ID` | OAuth Client ID for Sign in with Google (Google Cloud Console → Credentials → OAuth client ID → Web application; Authorized JavaScript origin `http://localhost:5173`). Empty = demo mode. |
| `RESPONDEE_ADMIN_EMAILS` | Emails with admin access, comma-separated. |
| `RESPONDEE_DEV_AUTH` | `1` keeps demo sign-in (email form, demo researcher) on even when Google is configured. |

> **Never deploy publicly in demo mode.** Without `GOOGLE_CLIENT_ID` (or with `RESPONDEE_DEV_AUTH=1`), anyone can sign in as any email or act as any user id. Set `GOOGLE_CLIENT_ID` and leave `RESPONDEE_DEV_AUTH` unset before putting it online.

**Frontend** (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Set `VITE_PUBLIC_URL` (in `frontend/.env`) to the deployed address so share links and QR codes point there; locally they use the current address.

**Tests:** `cd backend && .venv/bin/pytest`

## Accounts

- **Google:** with `GOOGLE_CLIENT_ID` set, students press "Continue with Google" and use their `@g.batstate-u.edu.ph` account.
- **Demo mode:** type any name and a `…@g.batstate-u.edu.ph` email (no password; the same email logs you back in). Recognized universities (BatStateU, UP, and any an admin approves) can sign up and join their own community; other university emails can send a request; non-university emails are refused.
- **Demo researcher (Maiki Kin Tos):** log in with `researcher@g.batstate-u.edu.ph`. Owns "Social media use and study habits of IT students" with 25 sample responses (2 flagged).
- **Demo admin:** log in with `admin@g.batstate-u.edu.ph`, then open `#/admin`.
- **Demo password:** both seeded accounts use the password in `RESPONDEE_DEMO_PASSWORD` (set in `backend/.env` and on Vercel; never commit it). Unset, they have no password. Locally with dev auth on, the sign-up page also shows a one-click demo researcher button.

Seeded responses, hearts and comments are sample data and are labeled "Sample data" on the results page.

## Deploy (Vercel)

One Vercel project serves the Vite build and the FastAPI app as a Python function (`api/index.py`, `vercel.json`). Production env: `GEMINI_API_KEY`, `GEMINI_MODEL`, `RESPONDEE_LIVE_AI=1`, `RESPONDEE_DEV_AUTH=0`, `RESPONDEE_ADMIN_EMAILS`, `RESPONDEE_DEMO_PASSWORD`. Data is in memory: a cold start or a second instance reseeds it, so sign-ups and answers are not durable. Deploy with `npx vercel deploy --prod`.

## Demo script (about 60 seconds of screen recording)

Restart the backend first for clean numbers. Record at laptop size (1440 wide) and phone size (390 wide, browser device mode).

1. **Landing** `http://localhost:5173/` — the phone demo plays in the hero. Scroll once, press Get Started.
- **Admin side:** sign in (demo mode) with `admin@g.batstate-u.edu.ph` to open `#/admin`: university requests, users, studies, reports, messages, ads and the audit log. Admin endpoints need a real session token; the demo `X-User-Id` header is refused.

2. **Sign in** as a new student. Optionally sign in with `@up.edu.ph` in another browser to show that it gets its own community and can't see BatStateU studies.
3. **Step 1:** age 20, Female, type "Lipa" and pick it, type "Information" and pick BS Information Technology, 3rd. Continue.
4. **Step 2:** press "Skip for now". The welcome card counts up to 20 tokens.
5. **May fit you:** the feed shows "1 more study may fit you". Answer → pick Working student → Save, then the work question → Save. "Working students and academic load" appears in the feed.
6. **Answer** "Social media use and study habits": consent, Start, answer at a normal pace (at least 45 seconds; faster gets flagged), Submit. The thank-you card counts up +2 while coins fall.
7. **Share:** on any post press Share. Show the QR code, Copy link. Open the link in a private window: "<Name> invited you to answer their study" with "Sign up to answer and earn +N tokens". Scan the QR with a phone only after deployment (with `VITE_PUBLIC_URL` set); locally the code points at `localhost`, which a phone can't open. To scan on the same Wi-Fi instead, run `npm run dev -- --host` and set `VITE_PUBLIC_URL=http://<your-laptop-IP>:5173`.
8. **Switch to the researcher:** avatar → Sign out → "Use demo researcher account".
9. **Create study:** write "3rd-year working IT students aged 19–22", press Interpret with AI (needs the Gemini key), open "More criteria", Publish. Wallet shows the hold.
10. **Results:** My Research → View results on the seeded study. Bars, weighted means, the "Needs review" flags, Approve one. Generate AI insights → confirm 3 tokens → the labeled AI interpretation.
11. **Trust:** footer → Privacy Policy and Terms; Contact form with a Privacy request.

## Layout

- `backend/app/` — FastAPI routes (`main.py`), communities, Google auth and sessions, profile rules and tags, matching, quality rules, statistics, Gemini calls (`ai.py`), seed data.
- `frontend/src/` — React views per screen, shared `StudyPost`, share panel with QR, invite page, legal pages; hash routes so back and share links work.
- `PRODUCT.md`, `DESIGN.md`, `.impeccable/surfaces/` — product record and design system.
- `docs/superpowers/` — specs and implementation plans.
