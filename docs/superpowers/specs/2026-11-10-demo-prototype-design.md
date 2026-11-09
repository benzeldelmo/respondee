# Respondee demo prototype — design

Date: 2026-11-10. Deadline: pitch video + deck due 2026-11-11.

## Intent

Build a working prototype of Respondee's core loop so the 2-minute AIdeathon pitch video can show real functionality ("sufficient evidence of the solution's functionality"). Roughly 45 seconds of the video is screen recording of this prototype. Full product brief: https://claude.ai/artifact/MPJrYDEdn8dDucwexzJBCq

## Goals

- One complete loop works on camera: publish study → matched feed → answer → tokens paid → quality flag → AI summary of results.
- Gemini is genuinely called in the demo (not mocked).
- Looks like a clean social app (Threads, Instagram, X bar), purple and rounded. Visual direction: `.impeccable/surfaces/frontend-src-app-jsx.md` (direction contract). Product record: `PRODUCT.md`.
- Each study is a post: researcher's caption, attached study card, heart/comment/share.
- Buildable in one evening (about 5–7 hours).

## Non-goals (Phase 1 or later)

- Supabase database and real BatStateU email verification.
- QR codes, exports, daily login rewards, admin dashboard, reports, comment replies.
- (Changed 2026-11-10: hearts, flat comments and share links are now in scope, at the user's request.)
- Messages tab (dropped from the product entirely).
- Persistence: data resets when the backend restarts.

## Anti-goals

- No fabricated results presented as real. Seeded demo responses are labeled "Sample data" in the UI.
- No API key in the browser or in git.
- AI text never shown as if it were computed statistics.

## Approaches considered

| Approach | Trade-off | Chosen |
| --- | --- | --- |
| A. React + Python backend, in-memory data, real Gemini | Real logic and real AI in ~5–7 h; no persistence, no real auth | Yes |
| B. Full stack with Supabase auth + DB | Real foundation, but ~10–14 h; auth setup risks having no demo | No |
| C. Figma click-through | ~2–3 h, but no working AI; weak on the "functionality" rule | No |

## Stack

- Frontend: React (Vite), plain CSS with design tokens from the mockup.
- Backend: Python, FastAPI, in-memory store, seeded at startup.
- AI: Gemini API via the official Python SDK, called only from the backend. Key in `backend/.env` (`GEMINI_API_KEY`), `.env` git-ignored. Model name set by `GEMINI_MODEL` env var.

## Screens

1. Sign up: email field accepts only `@g.batstate-u.edu.ph` (domain check only, no verification). Grants welcome tokens.
2. Onboarding: background profile (course, year level, age, sex, interests). Grants +5 tokens.
3. Feed (For You): only studies the user is eligible for, ranked by interest overlap. Study cards as in the mockup.
4. Study page: abstract, consent checkbox, questionnaire, submit.
5. Create study: title, abstract, category, deadline, required respondents, token budget, free-text eligibility, questionnaire builder (multiple choice, Likert 1–5, short text).
6. Wallet: balance + transaction history (welcome, held budget, rewards, AI cost, refunds).
7. My Research → results: response count, per-question charts, flagged responses with reasons and approve/reject, "Generate AI insights" button with token cost shown first.

## The three AI systems in the demo

- Matching: at publish, Gemini converts the free-text eligibility ("3rd-year IT students aged 19–22") into structured criteria (JSON), shown to the researcher to confirm. Eligibility itself is checked in Python against profiles. Feed ranking is by interest overlap (Python).
- Quality: Python rules. Flag when completion time < 30% of the estimated time, or all Likert answers identical (straight-lining). One response per user per study (duplicate blocked). Flags show a reason; researcher decides.
- Analysis: Python computes counts, percentages, and Likert weighted means. Gemini receives those computed numbers plus the questions and writes a plain-language summary and draft Summary of Findings. The UI labels it "AI-generated interpretation" and shows the computed tables separately.

## Token rules in the demo

- Welcome: 15 at sign-up + 5 after profile (first-10 bonus of 50 not shown).
- Publish: full budget held; minimum 2 per required respondent; reward = budget ÷ required respondents.
- Valid submission: reward paid immediately.
- Flagged submission: reward held until the researcher approves (approve → paid; reject → back to the study budget). (My call: brief left this open.)
- AI insights: fixed 3 tokens per run, shown before confirming. (My call: brief left the price open.)
- Close study: unused held tokens returned.

## Seed data

- One demo researcher account with one published study and ~25 sample responses (2 flagged) so the results and AI summary have data on camera, labeled "Sample data".
- 3–4 other studies in the feed across categories.

## Left to the builder

- Exact component structure, chart library choice (lightweight), seed content wording.
