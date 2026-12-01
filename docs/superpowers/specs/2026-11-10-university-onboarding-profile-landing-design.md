# University sign-up, background questions, profile-as-settings, landing refresh

Date: 2026-11-10. Status: approved (sections 1–3); section 4 added at the user's request, scope is the builder's proposal.

## Why

Students should be recognized by their university the moment they sign in, answer background questions that go from general to specific without typing long names, and find every setting in one place. The landing page and mobile nav should feel modern and calm. Dark mode must stay readable.

## Decisions (user)

- Sign in with a university email. A recognized domain shows the university's full name and logo. `batstate-u.edu.ph` (including subdomains such as `g.batstate-u.edu.ph`) is Batangas State University – The National Engineering University.
- Unrecognized university emails cannot sign up (option B). The student sends a request instead, and an admin approves the university later.
- Background questions: name, birthday, sex, university, campus, college or department, program, year level, in that order (general to specific).
- Type-to-search for university-related fields; the input type follows the question (choices, dropdown, search).
- Profile is the settings: one column, sections stacked, no separate sidebar.
- Mobile nav: a floating pill in the style of Apple's tab bar.
- Landing: stageshow animations, subtle grid lines, clean and modern. Check dark-mode contrast.

## Build order

Four builds, in this order:

1. **University sign-up and background questions** (matching depends on this data).
2. **Admin side** (university requests need it; everything else an operator needs).
3. **Profile as settings and the floating mobile nav.**
4. **Landing refresh and dark-mode contrast audit.**

## 1. University sign-up and background questions

**Registry** (`backend/app/universities.py`): recognized universities keyed by email domain, each with full name, short name, logo path, public flag, and its campuses → colleges → programs. BatStateU data comes from the user's starter dataset (11 campuses). UP stays recognized (name "University of the Philippines") with no campus data yet.

**Sign-up:**
- Not `.edu` or `.edu.ph`: refused, as today.
- `.edu` or `.edu.ph` but not in the registry: refused with a "not supported yet" result; the app shows a request form.
- In the registry: the account joins that university's community. The sign-in screen shows the university name and logo.
- `RESPONDEE_OPEN_SCHOOLS` is removed; the registry is the allow list.

**University requests:** `POST /api/university-requests` with university name, email domain, requester email, optional note. One pending request per email. Reviewed in the admin side (section 2).

**Background questions, step 1:**

| Question | Input | Notes |
|---|---|---|
| Name | text, prefilled from sign-up | |
| Birthday | date field | Age is computed; must be 16 or older |
| Sex | chips: Female, Male | unchanged values (matching uses them) |
| University | read-only, with logo | from the email |
| Campus | type-to-search | from the registry |
| College / department | type-to-search | filtered by campus |
| Program | type-to-search | filtered by college; "My program isn't listed" opens a typed field |
| Year level | chips: 1st to 5th, Graduate | |

City, province and region move to step 2 (optional). The field of study used for matching is derived from the program name.

The dataset says it is unverified; the typed fallback keeps students from getting stuck on a wrong or missing entry.

**Logo:** the official BatStateU logo file from batstate-u.edu.ph, stored in `frontend/public/logos/`. Never redrawn.

## 2. Admin side

Who: accounts whose email is listed in `RESPONDEE_ADMIN_EMAILS` (comma-separated). The demo seeds `admin@g.batstate-u.edu.ph`. Admins are not bound to one university. Every `/api/admin/*` endpoint returns 403 to anyone else, and every admin action is written to an audit log (who, what, target, reason, when).

Screens under `#/admin`, in their own layout (top bar + section list), responsive:

| Section | What an admin sees and does |
|---|---|
| Overview | Counts: users, studies open and closed, responses, flagged responses waiting, tokens in wallets, ad tokens paid today, pending university requests, open reports, unread messages. The 10 latest admin actions. |
| University requests | Pending requests. Approve (sets full name, short name, public or private) so that domain can sign up, or reject with a reason. |
| Universities | Recognized universities with student counts. |
| Users | Search by name or email. Detail: university, balance, studies, responses. Suspend or restore (suspended accounts are signed out and blocked). Adjust tokens with a required reason. |
| Studies | All studies, filter by status. Hide from feeds (with reason) or close (unused tokens return to the owner). |
| Reports | Students report a study or a comment with a reason from a short list. Admin dismisses, hides the study, or deletes the comment. |
| Messages | Contact-form inbox; mark resolved. |
| Ads | Sponsor ads: add, edit, turn on or off; views paid per ad. |

Students get a **Report** action on studies and comments (reason: spam, inappropriate, misleading, other + optional note).

Admin pages never show sensitive (private) answers.

## 3. Profile as settings, floating nav

- `/profile` becomes one column: photo and name → background profile → appearance (theme, celebrations, reduce motion) → account → help → log out. `/settings` redirects to `/profile`. The Settings nav item is removed; the profile is reached from the avatar.
- Mobile bottom nav becomes a floating pill: inset from the edges, frosted surface, active tab highlighted, safe-area aware.

## 4. Landing refresh and contrast

- Subtle grid lines on the landing background, fading at the edges.
- Stageshow-built animations for the "How it works" steps; the hero demo stays.
- Cleaner spacing and type hierarchy.
- Contrast check of every text and surface pair in dark mode (WCAG AA: 4.5:1 for body text, 3:1 for large text and UI), with fixes.

## Non-goals

- Campus data for universities other than BatStateU.
- Verifying the dataset against the official catalog (the user owns that).

## Left to the builder

Exact spacing, icon choices, animation timing, and how the program-to-field mapping handles ambiguous names.
