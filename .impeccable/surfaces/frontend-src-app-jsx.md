---
version: 1
slug: "frontend-src-app-jsx"
primary_target: "frontend/src/App.jsx"
related_targets: ["frontend/src"]
---

# Respondee app shell

Scope: the whole demo web app (feed, study page, create study, wallet, My Research, results, sign-up, onboarding). Mode: Operate. Built code-first. Phone and desktop both get full polish.

Audience and task: BatStateU students scrolling to find studies they qualify for and answering them; the same students publishing studies and reading their results.

Constraints: purple and rounded (from the brief). Must look like a clean, familiar social app, held to the bar of Threads, Instagram and X. Heart, comment, share on every study post.

## Direction contract

THESIS: A study is a social post. The researcher's own words sit on top, the study is a rounded card attached under them, and heart/comment/share sit below like any post. Refuses the survey-portal list of forms and the dashboard of tiles.

OWN-WORLD: White ground, near-black ink #0F0D14, hairline dividers #EBE9F0, one violet #6D28D9 for brand, active tab and progress. Highlighter yellow #FFE45C means tokens and nothing else. Figtree throughout, weights 400–800. Pill buttons, 18px-radius attachment cards, round avatars, SVG line icons.

STORY: A student sees studies they qualify for, sees exactly what they earn and how many slots remain, answers, and watches the tokens land. As a researcher they publish the same kind of post and read results with the AI interpretation kept apart from the numbers.

FIRST VIEWPORT: Desktop: nav rail on the left (Home, Explore, My Research, Wallet, New study button, profile block at the foot), a 640px timeline in the center with For you / Trending / Latest tabs, a right rail with the yellow token balance and categories. Phone: the timeline fills the width, a bottom tab bar holds Home, Explore, Create, Research, Wallet, and the token balance and avatar (to Profile) sit in the top bar. Activity was dropped: the demo has no activity feed, and token history lives in Wallet. Participate is the dark pill inside each study card.

FORM: Post + study card, grounded candidate from the safer re-roll (user steer: like Threads, Instagram, X). seed:ed4869b265da6213. Signature move: the study card's slot meter, which fills and updates in place as responses arrive, next to the yellow reward chip.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Open

- Comment threads are flat (no replies) in the demo.
