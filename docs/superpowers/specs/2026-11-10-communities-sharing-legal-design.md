# Communities, invite links, legal pages — design

Date: 2026-11-10. Builds on the shipped demo (`docs/superpowers/specs/2026-11-10-demo-prototype-design.md`, branch `feat/demo-prototype`). Deadline: pitch video + deck 2026-11-11.

## Intent

Respondee stops being a BatStateU-only app and becomes a product any university's students can use, while each school stays a closed community: students only see, answer and talk about studies from their own university. Researchers can spread a study beyond the feed with a link or a scannable QR code that reads as a personal invitation. The landing page and footer must read like a real product, with real Privacy Policy, Terms and Contact pages.

## Goals

1. **Open sign-up to any university.** Any email ending in `.edu` or `.edu.ph` is accepted (user's choice A). Everything else is refused with a clear message.
2. **Communities by email domain.** A user's community is their school's domain. Feed, study detail, answering, hearts and comments only work within the same community. Researchers' studies belong to their community.
3. **Invite link + QR code.** Every study can be shared as a link or a QR code. Opening it without an account shows a view-only invitation; answering needs an account in that study's community.
4. **New hero:** "Be Part of the Answer." / "Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!" (user's exact words).
5. **School-neutral copy** everywhere BatStateU / Batangas State University appears in product copy.
6. **Privacy Policy, Terms and Conditions, Contact** as real pages.
7. **Real-product footer**: no "Tokens have no cash value", no "built for the AIdeathon".

## Non-goals

- Real email verification (still a demo; same email = log back in).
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

- Hero h1: "Be Part of the Answer." Subtext: "Discover research, answer questionnaires, and earn tokens. Have your own research? Share it with other students!" Hint line under buttons: "Free with your university email."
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
- Add a second community `up.edu.ph` with 1 study and a few users, so the demo can prove isolation: a BatStateU student never sees it.
- Demo researcher email stays `researcher@g.batstate-u.edu.ph`.

### Tests (backend, TDD)

- `community_of` table: valid edu/edu.ph, subdomain collapse, gmail/company domain → None, uppercase.
- Sign-up: gmail refused 400; `.edu` accepted.
- Isolation: other-community user — feed excludes, GET study 403, respond 403, heart 403, comment 403.
- Public route: no header works; no `questions` key; counts present; 404 unknown token; a study id in place of a token is 404.
- Contact: valid 200; bad email/empty/long 422.
- Existing tests updated for neutral copy where they assert messages.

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
