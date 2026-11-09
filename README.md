# Respondee

Be part of the answer. A research platform where BatStateU students publish questionnaires, get matched with eligible respondents, and pay them in tokens. AI helps with three jobs: turning eligibility text into criteria, writing a plain-language summary of computed results, and (with rules) flagging suspicious responses.

This is the demo prototype for the AIdeathon pitch. Data lives in memory and resets when the backend restarts.

## Run it

You need Python 3.11+ and Node 20+.

**Backend** (terminal 1):

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then put your Gemini key in GEMINI_API_KEY
uvicorn app.main:app --port 8000
```

`GEMINI_MODEL` defaults to `gemini-2.5-flash`. Without a key the app still runs; the two AI buttons show a friendly error and charge nothing.

**Frontend** (terminal 2):

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173.

**Tests:** `cd backend && .venv/bin/pytest`

## Accounts

- **New student:** sign up with any `name@g.batstate-u.edu.ph` address. Other domains are refused. No email is sent. Entering the same email again logs you back in (the demo has no passwords).
- **Demo researcher (Mika Reyes):** on the sign-up page, press "Use demo researcher account". Owns the seeded study "Social media use and study habits of IT students" with 25 sample responses (2 flagged) and 40 tokens.

Seeded responses, hearts and comments are sample data and are labeled "Sample data" on the results page.

## Demo script (about 45 seconds of screen recording)

Restart the backend first for clean numbers. Record at laptop size (1440 wide) and phone size (390 wide, browser device mode).

1. **Landing** `http://localhost:5173/` — scroll once, press Get Started.
2. **Sign up** as a new student (e.g. `lara@g.batstate-u.edu.ph`). Show the domain check by trying a gmail address first.
3. **Profile:** BS Information Technology, year 3, age 20, interests Technology, then "Finish profile". A welcome card counts up to 20 tokens.
4. **Feed:** studies you qualify for, each a post with a slot meter and a yellow reward chip. Heart one, open Share.
5. **Answer** "Social media use and study habits": tick consent, Start, answer at a normal pace (take at least 45 seconds; faster gets flagged), Submit. A thank-you card counts up +2 tokens while coins fall; balance 22.
6. **Quality flag:** answer a second study instantly with the same rating on every Likert question. It says the reward is pending review.
7. **Switch to the researcher:** avatar → Sign out → "Use demo researcher account".
8. **Create study:** write "3rd-year IT students aged 19–22", press Interpret with AI (needs the Gemini key), show the criteria, set budget, Publish. Wallet shows the hold.
9. **Results:** My Research → View results on the seeded study. Show the bars and weighted means, the "Needs review" flags, Approve one.
10. **AI insights:** Generate AI insights → confirm 3 tokens → the labeled AI-generated interpretation appears under the computed tables.

## Layout

- `backend/app/` — FastAPI routes (`main.py`), in-memory store, tokens, matching, quality rules, statistics, Gemini calls (`ai.py`), seed data.
- `frontend/src/` — React views per screen, shared `StudyPost`, hash routes so the back button and share links work.
- `PRODUCT.md`, `.impeccable/surfaces/` — product record and design direction.
- `docs/superpowers/` — spec and implementation plan.
