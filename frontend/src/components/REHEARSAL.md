# HeroDemo rehearsal

- Gold copied: `phone-touch` (phone pinned top, bleeding off the bottom) for layout; `subscriptions` for the Fly handoff (mounted only for the flight, rects taken at take-off).
- Story: post → Participate → Likert sheet → pick 4 → Submit → meter 24→25, Answered → wallet rises in → +2 tokens flies to it → balance rolls 20→22. Plays once in view (`play="once"`); poster is the payoff.
- Changed from gold: Respondee tokens (violet, token yellow only on tokens, Figtree), real words limited to name, caption, title, count, reward, button, question, Submit, wallet. Compact (350 wide) redrawn with larger type so nothing renders under 10px.
- Film: `film.mjs --gate` at 1440 and 390 both end `rehearsal passed`. Remaining candidates judged: a font-swap width jump on "tokens" at 0.07s (font loads with display=block), and the flyer's one-frame handoff (the kit's documented handoff).
- Not checked: dark theme (the landing is light only), hover play, Safari.
- Host fix: the app's global reset (`*`, `img, svg`, `button`) now skips `.ss-stage` so it doesn't override the kit's layered phone geometry.
