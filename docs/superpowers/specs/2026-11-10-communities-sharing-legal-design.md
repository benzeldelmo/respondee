# Communities, invite links, legal pages, student profile — design

Date: 2026-11-10. Builds on the shipped demo (`docs/superpowers/specs/2026-11-10-demo-prototype-design.md`, branch `feat/demo-prototype`). Deadline: pitch video + deck 2026-11-11.

## Intent

Respondee stops being a BatStateU-only app and becomes a product any university's students can use, while each school stays a closed community: students only see, answer and talk about studies from their own university. Researchers can spread a study beyond the feed with a link or a scannable QR code that reads as a personal invitation. The landing page and footer must read like a real product, with real Privacy Policy, Terms and Contact pages.

## Goals

1. **Built for any university, launched at BatStateU.** The system accepts any `.edu` / `.edu.ph` community (user's choice A), but sign-up is limited to the schools in `RESPONDEE_OPEN_SCHOOLS` (comma-separated domains, default `batstate-u.edu.ph`) for the MVP (user, 2026-11-10). A valid university email from a school not yet open gets: "Respondee is open to BatStateU students for now. More universities are coming soon." Non-university emails keep the .edu error.
2. **Communities by email domain.** A user's community is their school's domain. Feed, study detail, answering, hearts and comments only work within the same community. Researchers' studies belong to their community.
3. **Invite link + QR code.** Every study can be shared as a link or a QR code. Opening it without an account shows a view-only invitation; answering needs an account in that study's community.
4. **New hero:** "Be Part of the Answer." / "Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!" (user's exact words).
5. **School-neutral copy** everywhere BatStateU / Batangas State University appears in product copy.
6. **Privacy Policy, Terms and Conditions, Contact** as real pages.
7. **Real-product footer**: no "Tokens have no cash value", no "built for the AIdeathon".

## Non-goals

- Email verification beyond Google Sign-In.
- Cross-community studies (e.g. "open to all schools"). Not now.
- Admin moderation of contact messages (stored, not shown in the UI).
- Lawyer-reviewed legal text.

## Anti-goals

- Never invent a real-looking email address, phone number, office address or legal entity registration. The operator is a fictional student developer group; contact goes through a form.
- A user from school A must never be able to answer, heart, comment on, or see in their feed a study from school B, even by calling the API directly.
- The public invite page must not reveal the questionnaire's questions.
- No third-party QR service: the study link never leaves the browser.

## Constraints

- Existing stack: FastAPI in-memory store, React 19 + Vite, hash routes, tokens from DESIGN.md, `lucide-react` icons. Backend changes TDD as before.
- Demo identity is still the `X-User-Id` header.

## Approaches (decided)

| Topic | Options | Chosen |
|---|---|---|
| Community storage | A: store `community` on User and Study at creation, check equality in every route. B: derive from email on every request. | **A** (user): one rule, enforced in backend, testable. |
| QR | A: `qrcode` npm library, rendered client-side. B: online QR API. | **A** (user): offline, private, reliable for a live demo. |

## Design

### Community rule (backend)

- `community_of(email) -> str | None`: lowercase; domain after `@`; must end with `.edu` or `.edu.ph`, else `None`. Community = the **last label before the edu suffix plus the suffix**: `g.batstate-u.edu.ph` → `batstate-u.edu.ph`; `up.edu.ph` → `up.edu.ph`; `cs.stanford.edu` → `stanford.edu`.
- Display name: a small map of known domains → short names (`batstate-u.edu.ph` → "BatStateU", `up.edu.ph` → "UP"); unknown domains show the domain itself. Keep the map to the seed schools.
- `User.community`, `Study.community` (copied from owner at publish).
- Enforced in: feed (only same community), `GET /studies/{id}` (403 for other community when signed in), start, respond, heart, comment create/list, results (already owner-only). Returns 403 `"This study is only open to students at <name>"`.
- Sign-up error for non-edu email: "Use your university email (ending in .edu or .edu.ph)."

### Public invite (backend)

- Each study gets `invite_token` (random, `secrets.token_urlsafe(9)`) at creation (seeded ones too). *(My call, from the builder check: study ids are sequential, so a public route by id would let anyone enumerate every school's studies.)*
- `GET /api/public/invites/{token}` — **no auth**. Returns: id, title, abstract (full), category, deadline, reward, required_respondents, answered_count, est_minutes, eligibility line inputs (criteria), status, community + community name, author `{name, course}`, caption. **No questions, no hearts list, no comments.**
- Closed or full studies still return, with `status`/counts so the page can say "This study is no longer taking responses".

### Invite page (frontend)

- Route `#/invite/:token` (the URL inside the link and QR). Works signed out. The study's own id comes back in the payload for the "Answer this study" link.
- Look: centered card on the white page, in the app's world:
  - "**Mika Reyes invited you to answer their study**" (author name from the API), avatar.
  - The study card (title, category, eligibility line, slot meter, reward chip, minutes) — reuse `StudyPost` in preview mode or its card part.
  - Abstract.
  - Primary button by visitor:
    - signed out → "**Sign up to answer and earn +N tokens**" → `#/signup?next=/study/:id`; after sign-up + profile, land on the study page.
    - signed in, same community → "Answer this study" → `#/study/:id`.
    - signed in, other community → disabled-looking notice: "Only students at <name> can answer this study."
    - closed/full → "This study is no longer taking responses."
  - Small line: "Respondee is where university students answer each other's research and earn tokens." + link to landing.
- `next` handling: SignUp and Onboarding carry `next` (stored in `sessionStorage` key `respondee.next`, cleared after use) and navigate there instead of `#/` once done.

### Share sheet (frontend)

- The existing Share button on posts and the study page opens an inline **share panel** (not a modal): the invite URL (`PUBLIC_URL + "/#/invite/" + token`, see Demo network below) with **Copy link**, a **QR code** (rendered with `qrcode` to a canvas or SVG, ~200px, violet-on-white is fine if contrast holds; scannable black-on-white preferred), and **Download QR** (PNG).
- On touch devices keep "Share…" (native share sheet) as an extra button.
- Researchers also get the share panel on My Research cards.

### Landing + copy

- Hero h1: "Be Part of the Answer." Subtext: "Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!" Hint line under buttons: "Now open for BatStateU students. More universities soon."
- Replace BatStateU/Batangas mentions in: `Landing.jsx` (hero, About, FAQs "Who can use", footer), `SignUp.jsx` (copy, placeholder `you@university.edu.ph`), `StudyPost.jsx` (`any BatStateU student` → `any student at <community name>` or just `any student`), `ai.py` prompt context, README, PRODUCT.md.
- New FAQ: "Can students from other schools see my study?" → No; communities by university email; share link lets anyone view, only your schoolmates can answer.
- About "Its purpose": keep SDG 4 line; drop BatStateU-specific wording.

### Footer

- Columns: brand (logo + "Research that finds its people." one-liner), Product (Home, How It Works, FAQs, Get Started), Company (About, Contact), Legal (Privacy Policy, Terms and Conditions).
- Bottom row: "© 2026 Respondee Labs" only.

### Legal + contact pages

- Routes `#/privacy`, `#/terms`, `#/contact`, public, rendered in the landing's layout (same nav + footer), readable measure (~70ch).
- Operator: **Respondee Labs, a student developer group** (fictional, user-approved "re-imagine it").
- **Privacy Policy** (plain language, Philippine Data Privacy Act of 2012 / RA 10173 framing): what we collect (name, university email, background profile, answers, hearts/comments, token history, contact messages); why (matching, rewards, quality checks, results); who sees what (researchers see answers and matching details, not names; your community sees your posts and comments; AI provider (Google Gemini) receives the eligibility text when a researcher asks AI to read it, and for AI insights the study title, abstract, computed statistics and anonymous written answers; never names or emails) *(my call: the policy states what the code actually sends)*; retention (while the account is active; demo resets); your rights (access, correct, delete, object) via the Contact form "Privacy request" topic; security in plain words; changes; effective date 2026-11-11.
- **Terms and Conditions**: eligibility (university students with a `.edu`/`.edu.ph` email), one account each, honest answers and honest profiles, no fake or duplicate responses, researcher duties (ethical studies, consent, no sensitive data requests beyond need), tokens (no cash value, non-transferable, earned and spent only in Respondee, budgets held at publish and returned on close, may be adjusted for abuse), AI features assist and may be wrong, content and conduct, ending accounts, liability limits in plain words, changes, governing law Philippines.
- **Contact**: form with name, email, topic (General, Research help, Report a problem, Privacy request), message (10–2000 chars). `POST /api/contact` (no auth) stores `{id, name, email, topic, message, created_at}` in memory; returns 200; success state "Thanks, we'll get back to you by email." Validation 422 on bad email/empty/too long.
- Legal text lives in one JSX file per page; no lorem.

### Seed data

- Keep BatStateU community (`batstate-u.edu.ph`) with all current studies.
- No second community in the MVP seed (sign-up is BatStateU-only). Isolation is proven by tests, not on camera.
- Demo researcher email stays `researcher@g.batstate-u.edu.ph`.

### Tests (backend, TDD)

- `community_of` table: valid edu/edu.ph, subdomain collapse, gmail/company domain → None, uppercase.
- Sign-up: gmail refused 400; `.edu` accepted.
- Isolation: other-community user — feed excludes, GET study 403, respond 403, heart 403, comment 403.
- Public route: no header works; no `questions` key; counts present; 404 unknown token; a study id in place of a token is 404.
- Contact: valid 200; bad email/empty/long 422.
- Existing tests updated for neutral copy where they assert messages.

## Sign in with Google (added 2026-11-10)

- Students sign in with Google (Google Identity Services button). BatStateU student accounts are Google Workspace accounts, so Google proves the email; the community and open-school rules apply to the verified email. Unverified emails (`email_verified` false) are refused.
- Backend verifies the ID token with `google-auth` against `GOOGLE_CLIENT_ID` (env), then issues its own random session token (`secrets.token_urlsafe(24)`), kept in memory, sent by the frontend as `Authorization: Bearer <token>`.
- Demo mode (`RESPONDEE_DEV_AUTH=1`, the default when `GOOGLE_CLIENT_ID` is unset): the old email form and "Use demo researcher account" stay, and the `X-User-Id` header keeps working for tests and seeded accounts. With Google configured and dev auth off, only Bearer sessions work.
- The user must create the OAuth Client ID (Google Cloud Console, Web application, Authorized JavaScript origins `http://localhost:5173` and later the deployed URL). Never committed; read from env (`GOOGLE_CLIENT_ID` backend, `VITE_GOOGLE_CLIENT_ID` frontend, or served by `GET /api/auth/config`).
- Sign out clears the session server-side.

## Student profile and matching (added 2026-11-10)

Source: the user's "Student Profile Questionnaire" proposal, reviewed together. Agreed direction: keep its categories, ask them progressively so onboarding is not tiring, derive what we can, keep sensitive data out of onboarding.

### Why

Richer, structured profiles let studies reach exactly the students who fit, and let a student see why a study was recommended. The onboarding must stay short or students quit before seeing the feed.

### Derived, never asked

| Field | Derived from |
|---|---|
| University (community) | email domain |
| Public / private | known-school map (unknown schools: not shown) |
| Education level | year level (1st–5th+ → Undergraduate; Graduate → Graduate) |
| Province, region | city |
| Age group (18–24, 25–34, 35+) | age |

Senior high students are out of scope for now (mostly minors; parent consent needed; school emails often not `.edu`).

### Step 1 — required (about 30 seconds)

Age (number, 16–80), sex (Female / Male / Prefer not to say), city or municipality (searchable), degree program (searchable, with Other + text), year level (1st / 2nd / 3rd / 4th / 5th+ / Graduate). Then straight to the feed. Grants the existing +5 tokens.

### Step 2 — "Help us match you" (optional, one screen, chips)

- "Which describe you?" multi-select: Full-time student, Part-time student, Working student, Freelancer, Entrepreneur, Athlete, Student leader, Org officer, Scholar, Student researcher, Living independently, Student parent, First-generation college student.
- Research interests multi-select (these 13 also become the study categories): Information Technology, Computer Science, Engineering, Education, Business and Management, Health Sciences, Psychology, Social Sciences, Communication and Media, Natural Sciences, Arts and Humanities, Agriculture, Others.
- Languages: Filipino, English, Other regional language.
- Research experience: answered a study before (Yes/No), conducted research before (Yes/No).
- Skippable. Finishing it grants +5 tokens (once).

### Later, in context

- A feed card: "N more studies may fit you — answer 2 quick questions." Shown when studies exist whose criteria need a field the student has not answered.
- Employment block (shown only if "Working student", "Freelancer" or "Entrepreneur" is picked, or a study needs it): employment type (Full-time / Part-time / Freelance / Self-employed), industry (IT / Education / Healthcare / Business / Government / Engineering / Others), main financial support (Parents / Scholarship / Personal income / Government assistance / Combination / Others).
- Enrollment status (Regular / Irregular / Part-time / On leave) and household ("Who do you live with?") only when a study needs them.

### Sensitive fields (RA 10173 sensitive personal information)

Civil status, PWD, Indigenous Peoples membership, financially supporting others. Never in onboarding. Asked only from a study that requires one, with a consent line naming that study and purpose; every option includes "Prefer not to say". Researchers never see the raw answer, only whether the student matched. Stored apart from the rest of the profile.

### Tags (rules, not AI)

Tags are computed by plain rules from answers (age group, level, year, program field, each picked trait, employed yes/no). Raw answers and tags are stored separately; the profile page shows "How we match you" with the tags and lets the student edit answers. No tag is ever inferred from an unrelated answer.

### Study criteria (extended)

Existing keys plus: `programs` (fields of study), `levels` (Undergraduate / Graduate), `traits_any`, `employed` (true/false/null), `languages_any`, `public_only` (true/null), `sensitive` (list of required sensitive fields with accepted values). AI eligibility parsing maps the researcher's text onto these keys; the researcher confirms them, as today.

### Matching

- **Eligible**: every criterion the study sets is answered and matches → in the feed, can answer.
- **May qualify**: nothing contradicts, but some required fields are unanswered → counted in the "N more studies may fit you" card; answering the missing fields resolves it.
- **Not eligible**: a criterion contradicts → hidden.
- AI never decides eligibility. Researchers still see quality flags and decide on responses.

### Profile page

Sections (About you, How you study, Work, Interests, Private answers) each editable; "How we match you" tag list; a line stating sensitive answers are never shown to researchers.

### Order of work

Build communities + invite + legal first (smaller, needed for the share story on camera), then the profile. If time runs out, the profile ships as Step 1 + Step 2 only, without the in-context questions and sensitive fields.

## Demo network and deployment

- Invite URL base: `import.meta.env.VITE_PUBLIC_URL` if set, else `window.location.origin`.
- Deployment is a later, separate phase (user, 2026-11-10): Vercel for the frontend was raised; the in-memory backend needs an always-on host (Render or Railway) with Vercel rewriting `/api/*` to it. Decided then, not now.

## Known demo limit

Identity is still the `X-User-Id` header, so someone calling the API directly with another user's id can act as them. Community isolation holds for honest clients only until real auth (Supabase) lands.

## Left to the builder

- Exact QR size/colors (must scan; test with a phone camera or a decoder lib if available).
- Known-school name map contents beyond the two seed schools.
- Visual layout of invite, share panel, legal pages within DESIGN.md tokens.
- Whether `StudyPost` card is reused directly or extracted.
