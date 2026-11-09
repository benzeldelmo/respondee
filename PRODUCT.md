# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React (Vite) frontend, plain CSS. Python FastAPI backend. Gemini API called only from the backend. Chosen in the demo spec (`docs/superpowers/specs/2026-11-10-demo-prototype-design.md`).

## Users

University students, signed in with their school Google account. Each university is a closed community set by the email domain; the MVP opens BatStateU (`@g.batstate-u.edu.ph`) first. One account plays two roles at different times:

- **Respondent:** fills a background profile, browses a feed of studies they qualify for, answers them, earns tokens.
- **Researcher:** publishes a study (thesis, class project), sets eligibility and a token budget, reviews flagged responses, reads results and an AI interpretation.

Admins exist in the product brief but are out of scope for the demo.

## Product Purpose

Student researchers have no central place to find qualified respondents. Recruitment through group chats is slow, and fake or unqualified answers quietly make a thesis unreliable. Respondee matches studies to eligible students, pays respondents in tokens from a held budget, flags suspicious responses, and explains collected data in plain language.

Success: a researcher gets enough genuine, qualified responses and can trust and understand the results.

## Positioning

A social feed for research, not a form host. Studies come to the people who qualify for them. The researcher's budget is held up front and 100% goes to respondents, so participation is fairly rewarded. AI assists three human decisions (matching, quality, interpretation) and never acts on its own.

## Operating Context

- Built for an AIdeathon pitch (SDG 4, Quality Education). The demo is screen-recorded at both laptop and phone sizes for a 2-minute video due 2026-11-11.
- Thesis culture: Likert scales, weighted means, "Summary of Findings" chapters.
- Respondents browse on phones between classes. Researchers often build studies and read results on laptops.

## Capabilities and Constraints

- Questionnaires live inside Respondee (multiple choice, Likert 1–5, short text) so timing, duplicate checks and analysis can see raw answers.
- Tokens: non-transferable, no cash value. Welcome 15 + 5 after profile. Publish holds the full budget, minimum 2 per required respondent. Reward = budget ÷ required respondents.
- Quality flags are indicators, never verdicts. The researcher approves or rejects.
- Numbers are computed in Python. AI text is always labeled as AI-generated interpretation.
- Demo has no persistence and no real email verification.
- Undecided: thesis-group co-ownership, respondent anonymity toward researchers, Data Privacy Act consent wording.

## Brand Commitments

- Name: Respondee.
- Tagline: "Be part of the answer."
- Promise (from brief): Discover. Participate. Understand.
- The mockup fixes only: purple, rounded, card-based feed, left nav on desktop, bottom tab bar on mobile. No logo file, exact hex or font exists; those are open.
- Standing preference (user, 2026-11-10): a clean, familiar social app held to the bar of Threads, Instagram and X, on phone and desktop, with heart, comment and share on every study. Familiar beats novel for this product.

## Evidence on Hand

- Product brief: https://claude.ai/artifact/MPJrYDEdn8dDucwexzJBCq
- No real users, testimonials, or response data yet. Seeded demo responses must be labeled "Sample data". Never present fabricated results or findings as real.

## Product Principles

1. Trust over volume: every response and number should be traceable.
2. AI assists, people decide.
3. Fair exchange: respondents always see what they earn and why.
4. One account, two roles: switching between answering and researching must feel natural.

## Accessibility & Inclusion

Students on low-end phones and varied connections. Meet WCAG AA contrast, keyboard access, and visible focus; respect reduced motion.
