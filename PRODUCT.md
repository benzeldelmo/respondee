# Product

<!-- impeccable:product-schema 1 -->

Restructured 2026-11-11 to match the system as built. Older version is in git history (`aeba836`).

## Platform

Web app. Responsive: laptop (left nav) and phone (bottom tab bar, floating pill). Dark theme supported.

## Stack

- Frontend: React 19 + Vite, plain CSS with design tokens, hash routing. Landing demos built with the stageshow kit.
- Backend: Python FastAPI, pydantic v2, pytest.
- Data: in-memory `Store`. Resets when the backend restarts. Demo only.
- AI: Google Gemini, called only from the backend. Demo builds return fixed output (see Capabilities).

## Users

University students. Each recognized university is a closed community set by the school email domain. Recognized today: BatStateU (`@g.batstate-u.edu.ph`, 11 campuses in the registry) and UP (name only). Other university domains send a request; an admin approves them.

Sign-in: Google (university accounts only) and, in progress, email and password with forgot-password.

One account plays three roles:

- **Respondent:** completes a two-step background profile, browses a feed of studies they qualify for, answers them, earns tokens, can watch sponsor ads for tokens.
- **Researcher:** publishes a study with eligibility, a token budget and questions; reviews flagged responses; reads results, a summary and exports.
- **Admin:** listed by email in `RESPONDEE_ADMIN_EMAILS`. Approves universities, reviews users, studies, reports, messages and ads. Every action is audit-logged. Admins never see private answers.

## Product Purpose

Student researchers have no central place to find qualified respondents. Recruitment through group chats is slow, and unqualified or fake answers make research unreliable. Respondee matches studies to eligible students, rewards respondents with tokens set aside up front, flags suspicious responses, and explains results in plain language.

Success: a researcher gets enough genuine, qualified responses and can trust and understand the results.

## Positioning

The official research participation tool of each partner university. The university pays a yearly institutional license (estimates: ₱150,000 to ₱750,000 by size; free one-semester pilot). Every final project includes research and surveys, and the license guarantees respondents are real, school-email-verified students of that university, so results are better and researchers find real problems and real solutions. A licensed university shows "Official research platform"; results state how many respondents are verified. Tokens have no cash value and are spent only inside Respondee. AI assists three human decisions (matching, quality, interpretation) and never acts on its own.

## Capabilities

**Studies**
- Question types (12): text, paragraph, multiple choice (optional "Other"), checkbox, dropdown, Likert, scale, rating, multiple-choice grid, checkbox grid, date, time.
- Import questions from a PDF (up to 5 MB). Drafts only; the researcher reviews before publishing. Demo build returns fixed sample questions.
- Eligibility: AI turns the researcher's description into criteria (demo build: fixed criteria). The researcher edits them.
- Publish holds the full budget. Minimum 2 tokens per required respondent. Reward per response = budget ÷ required respondents.
- Close returns unused tokens to the owner. Flagged responses keep their reward held until reviewed.
- Share: invite link, QR poster, communities by university.
- Study interaction: heart, comments, report.
- Planned: study stimuli. Up to 5 photos and one 3D model (.glb) attached to a study so respondents can rate a prototype. Approved design, not built.

**Quality**
- Rule-based flags: too fast, straight-lining. Flags are indicators, never verdicts.
- Researcher approves or rejects flagged responses.

**Results**
- Per-question statistics computed in Python (counts, percentages, means, grids, date ranges).
- Exports: CSV, print report with per-respondent answer sheets, saved as PDF through the browser.
- AI summary, labeled as AI-generated interpretation. Demo build returns fixed text.

**Tokens**
- Non-transferable, no cash value.
- Welcome gift after background questions: first 10 students get 50 tokens, later students 20.
- Rewarded ads: 1 token per full 15-second watch, max 5 per student per day (Philippine time).
- Held budget, refunds, and reward transactions shown in the wallet.

**Profile**
- Step 1: name, birthday (must be 16+), sex, university, campus, college, program, year level.
- Step 2: optional location and extra background. Used for matching.
- Profile is the settings page: photo, name and bio, appearance (theme, celebrations, reduced motion), account, help, log out.

**Other**
- Legal pages: Privacy, Terms, Contact form (sent to admins).
- Admin side at `#/admin`.
- Landing page with an interactive token demo and a researcher walkthrough demo.

## Operating Context

- Built for the AIdeathon pitch (SDG 4, Quality Education). Preliminary paper due 2026-11-12, 11:59 PM. Pitch video due the same window.
- Research culture: every final project includes research and surveys; Likert scales, weighted means, "Summary of Findings" chapters.
- Respondents browse on phones between classes. Researchers build studies and read results on laptops.

## Constraints

- Demo has no persistence, no real email delivery, and no real money. Password reset links show on screen in demo mode.
- AI calls are demo-only in the current plan. Live Gemini path is kept behind a flag.
- Tokens are rewards with no cash value: no money changes hands. Copy says Rewards or Tokens, never payment.
- Sensitive (private) answers never reach researchers' or admins' views.
- Undecided: research-group co-ownership, respondent anonymity toward researchers, Data Privacy Act consent wording, the official BatStateU logo (demo use only; written permission needed before any public launch).

## Brand Commitments

- Name: Respondee.
- Tagline: "Be part of the answer."
- Promise: Discover. Participate. Understand.
- Purple, rounded, card-based feed. Left nav on desktop, floating bottom pill on mobile.
- Standing preference (user, 2026-11-10): a clean, familiar social app held to the bar of Threads, Instagram and X, on phone and desktop, with heart, comment and share on every study. Familiar beats novel.
- Logo: the BatStateU seal appears in the app as a demo-only university mark. Respondee has no logo file yet.

## Evidence on Hand

- Product brief (earlier version): https://claude.ai/artifact/MPJrYDEdn8dDucwexzJBCq
- No real users, testimonials, or response data yet. Seeded demo responses are labeled "Sample data". Never present fabricated results or findings as real.

## Product Principles

1. Trust over volume: every response and number should be traceable.
2. AI assists, people decide.
3. Fair exchange: respondents always see what they earn and why.
4. One account, three roles: switching between answering, researching and admin must feel natural.

## Accessibility & Inclusion

Students on low-end phones and varied connections. WCAG AA contrast (4.5:1 text, 3:1 UI; input borders use `--field-line`), keyboard access, visible focus, reduced-motion respected. Contrast audit: `npm run contrast` in `frontend`.
