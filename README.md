# Respondee

**Be part of the answer.** Respondee is a research feed for university students. Students discover studies they qualify for, answer them and earn tokens, and publish their own studies to schoolmates who fit their criteria.

**Live demo:** https://respondee-seven.vercel.app

> Respondee is a prototype. Data is kept in memory and resets when the server restarts. Sign-up needs an email from a recognized university (BatStateU or UP for now).

## Why

Student researchers have no central place to find qualified respondents. Recruiting through group chats is slow, and unqualified or careless answers make a thesis unreliable. Respondee matches each study to eligible students, rewards them from a budget the researcher sets aside up front, flags suspicious responses, and explains the results in plain language.

## Features

- **University communities.** Each school is its own closed community, set by the student's school email. Other universities can request to join, and an admin approves them.
- **Matched feed.** Students fill in a short background profile once and see only studies they qualify for, plus studies they *may* fit after one more answer.
- **Tokens.** Respondents earn tokens for approved answers. A researcher's budget is held when the study is published and the unused part is returned when it closes.
- **Quality flags.** Answers that are too fast, or identical across every rating-scale question, are flagged for the researcher to approve or reject.
- **Results.** Charts, weighted means, CSV export and a printable report.
- **Sharing.** Every study has a share link and QR code with an invite page.
- **Admin console.** University requests, users, studies, reports, messages, sponsor ads and an audit log.

### Where AI is used

AI (Google Gemini) assists three human decisions and never acts on its own:

1. Turning a researcher's plain description of who can answer ("3rd-year working IT students aged 19–22") into eligibility criteria.
2. Importing questions from a pasted text or PDF questionnaire.
3. Writing a plain-language summary of the computed results.

Matching, quality flags and statistics are plain, testable rules.

## Tech stack

- **Frontend:** React 19, Vite, plain CSS with design tokens, hash routing.
- **Backend:** Python, FastAPI, Pydantic v2, pytest.
- **AI:** Google Gemini via `google-genai`, called only from the backend.
- **Hosting:** Vercel (static frontend plus FastAPI as a Python function).

## Run it locally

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

**Frontend** (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The dev server forwards `/api` to the backend.

**Tests:** `cd backend && .venv/bin/pytest`

### Configuration

Settings go in `backend/.env`. All are optional.

| Variable | What it does |
|---|---|
| `GEMINI_API_KEY` | Gemini API key for the AI features. |
| `RESPONDEE_LIVE_AI` | `1` makes real Gemini calls. Otherwise the AI features return fixed, labelled sample output. |
| `GEMINI_MODEL` | Gemini model name. Defaults to `gemini-3.5-flash`. |
| `GOOGLE_CLIENT_ID` | OAuth client ID for Sign in with Google. Empty turns on demo sign-in. |
| `RESPONDEE_DEV_AUTH` | `1` keeps demo sign-in on, `0` turns it off. |
| `RESPONDEE_ADMIN_EMAILS` | Comma-separated emails with admin access. |
| `RESPONDEE_DEMO_PASSWORD` | Password for the seeded researcher and admin accounts. Unset, they can't log in with a password. |

Set `VITE_PUBLIC_URL` in `frontend/.env` to the deployed address so share links and QR codes point there.

> **Security:** demo sign-in lets anyone act as any user. Turn it off (`RESPONDEE_DEV_AUTH=0` or set `GOOGLE_CLIENT_ID`) before putting the app online.

The app starts with sample studies, responses, hearts and comments so there is something to explore. Sample data is labelled as such on the results page.

## Deploy

One Vercel project serves the Vite build and the FastAPI app (`api/index.py`, `vercel.json`). Set the variables above in the Vercel project, then:

```bash
npx vercel deploy --prod
```

Because data is in memory, a cold start or a second server instance reseeds it. A real deployment needs a database.

## Project layout

- `backend/app/` — FastAPI routes (`main.py`), communities and universities, auth and sessions, profiles and matching, quality rules, statistics, Gemini calls (`ai.py`), admin, seed data.
- `backend/tests/` — pytest suite.
- `frontend/src/` — React views per screen, shared components, landing-page demos.
- `api/` — Vercel entry point for the backend.
- `PRODUCT.md`, `DESIGN.md` — product record and design system.
- `docs/` — design specs and implementation plans.
