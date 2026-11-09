---
name: Respondee
description: A social feed for research. Be part of the answer.
colors:
  paper: "#ffffff"
  ink: "#0f0d14"
  ink-hover: "#2a2533"
  muted: "#6b6578"
  hairline: "#ebe9f0"
  field-stroke: "#dcd8e4"
  hover-wash: "#f6f4fa"
  violet: "#6d28d9"
  violet-deep: "#5b21b6"
  violet-mist: "#f1ebfd"
  token-yellow: "#ffe45c"
  token-ink: "#3d3200"
  heart-pink: "#d92d6b"
  danger: "#b42318"
  danger-soft: "#fdecea"
  ok: "#067647"
  ok-soft: "#e3f6ec"
  warn-bg: "#fff4d6"
  warn-ink: "#5c3b00"
typography:
  display:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "clamp(40px, 5.2vw, 68px)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "clamp(28px, 3.2vw, 40px)"
    fontWeight: 800
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.25
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "13px"
    fontWeight: 700
  numeral:
    fontFamily: "Figtree, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "44px"
    fontWeight: 800
    lineHeight: 1.05
    fontFeature: "tnum"
rounded:
  pill: "999px"
  card: "18px"
  notice: "14px"
  field: "12px"
  focus: "8px"
  cta-band: "32px"
spacing:
  xs: "8px"
  sm: "12px"
  md: "16px"
  lg: "20px"
  xl: "28px"
  section: "72px"
components:
  button-brand:
    backgroundColor: "{colors.violet}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-brand-hover:
    backgroundColor: "{colors.violet-deep}"
  button-dark:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-dark-hover:
    backgroundColor: "{colors.ink-hover}"
  button-ghost:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 20px"
    height: "44px"
  button-ghost-hover:
    backgroundColor: "{colors.hover-wash}"
  button-disabled:
    backgroundColor: "{colors.hover-wash}"
    textColor: "{colors.muted}"
  button-sm:
    padding: "0 14px"
    height: "36px"
  chip-category:
    backgroundColor: "{colors.violet-mist}"
    textColor: "{colors.violet-deep}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
    typography: "{typography.label}"
  chip-token:
    backgroundColor: "{colors.token-yellow}"
    textColor: "{colors.token-ink}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  chip-flag:
    backgroundColor: "{colors.danger-soft}"
    textColor: "{colors.danger}"
    rounded: "{rounded.pill}"
    padding: "3px 10px"
  study-card:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "16px 18px"
  panel-balance:
    backgroundColor: "{colors.token-yellow}"
    textColor: "{colors.token-ink}"
    rounded: "{rounded.card}"
    padding: "18px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "10px 14px"
    height: "46px"
  nav-item:
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "0 14px"
    height: "48px"
  nav-item-hover:
    backgroundColor: "{colors.hover-wash}"
  toast:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.pill}"
    padding: "12px 18px"
---

# Design System: Respondee

## Overview

**Creative North Star: "The Campus Timeline"**

Respondee looks and behaves like the social apps students already live in. A study is a post: the researcher's own words on top, the study attached beneath as a rounded card, heart, comment and share below. The ground is plain white, the ink is near-black, and hairline dividers do the structural work. Familiarity is the point; nothing on screen should make a student wonder how it works.

Color is spent sparingly and always means something. One violet carries the brand, the active state and every measure of progress. One highlighter yellow carries tokens and nothing else, so a student's eye learns to find the reward instantly. Everything else is ink, grey and white.

Density is a social feed's density: a 640px center column, 44px avatars, 15px body text, generous tap targets (44px minimum) on every control. Shapes are soft and round throughout: pills for anything you press, 18px corners for anything you read.

**Key Characteristics:**
- White ground, near-black ink, hairline dividers; flat surfaces.
- One violet for brand, active state and progress; yellow is reserved for tokens.
- Figtree only, 400 to 800, with heavy 800 headings and tabular numerals.
- Pill controls, 18px-radius cards, round avatars, Lucide line icons.
- Post anatomy: author line, caption, attached study card, action row.

## Colors

A near-monochrome social palette with one violet voice and one yellow currency.

### Primary
- **Respondee Violet** (violet): the logo wordmark, the "New study" and primary CTA buttons, the active-tab underline, slot meters and result bars, focus rings, checked radios and Likert answers, the landing hero accent word and the closing CTA band.
- **Deep Violet** (violet-deep): hover state of violet buttons, link color, and text on violet-mist chips.
- **Violet Mist** (violet-mist): category chip fill, focus halo around fields, selected radio fill, the AI interpretation card, text selection.

### Secondary
- **Highlighter Yellow** (token-yellow) with **Token Ink** (token-ink): token reward chips, the token balance panel, the top-bar balance chip, and the "earn tokens" step on the landing page. It marks tokens only.

### Tertiary
- **Heart Pink** (heart-pink): the filled heart and its count once a post is hearted. Nowhere else.

### Neutral
- **Paper** (paper): every surface. Cards, fields and ghost buttons are paper on paper, separated by strokes.
- **Ink** (ink): text, the dark "Participate" pill, the toast, pressed toggle chips. **Ink Hover** (ink-hover) is the dark pill's hover.
- **Muted Plum Grey** (muted): metadata, timestamps, hints, inactive tabs and icons, body copy on landing sections.
- **Hairline** (hairline): column borders, post dividers, card strokes, meter and bar tracks.
- **Field Stroke** (field-stroke): the slightly stronger border on inputs, selects and textareas.
- **Hover Wash** (hover-wash): hover fill for nav items, icon buttons, tabs and ghost buttons; disabled button fill.

### Status
- **Danger** / **Danger Soft**: flag chips, error text, invalid field border, destructive button, bad notice.
- **OK** / **OK Soft**: success notices, credited amounts ("+" in wallet), OK chips.
- **Warn Bg** / **Warn Ink**: the amber notice for closed studies, AI-unavailable fallbacks and review prompts.

### Named Rules
**The Token Yellow Rule.** Highlighter yellow appears only where tokens are counted, earned or spent. A yellow element that is not about tokens breaks the product's one visual promise. (The pale amber of warnings is a different color with a different job.)

**The One Violet Rule.** Brand, active state and progress share a single violet and its two tints. No second accent hue joins it.

## Typography

**Display Font:** Figtree (with system-ui, -apple-system, Segoe UI, sans-serif)
**Body Font:** Figtree
**Label/Mono Font:** Figtree with tabular numerals (`font-variant-numeric: tabular-nums`) for every count, balance and token figure.

**Character:** One friendly geometric sans in two voices: a plain 400 for reading and a heavy 800 with slight negative tracking for anything that names or counts.

### Hierarchy
- **Display** (800, clamp 40 to 68px, 1.02, -0.035em): landing hero headline only; the CTA band headline uses the same treatment at clamp 30 to 52px.
- **Headline** (800, clamp 28 to 40px, -0.03em): landing section titles.
- **Page title** (800, 22px, -0.01em): app view titles in the sticky column header; 18px for in-page h2.
- **Title** (800, 18px, 1.25, -0.01em): study card titles (balanced wrap), landing step and feature titles.
- **Body** (400, 15px, 1.45): captions, eligibility lines, form copy. Landing paragraphs run 19px in the hero and cap at 46 to 62ch.
- **Label** (700, 13 to 14px): chips, field labels, author names; nav items run 17px at 500, 800 when current.
- **Numeral** (800, 40 to 44px, tabular): token balance and results statistics.

### Named Rules
**The Heavy Name Rule.** Headings and titles are 800 with negative tracking; there is no light or thin display weight. Emphasis inside reading text uses 700, never color.

**The Counted Figure Rule.** Every number a student compares (slots, tokens, minutes, hearts, results) is set in tabular numerals.

## Layout

The app is a three-column social shell on desktop: a 260px left nav rail (sticky, full height), a 640px center column bounded by hairline borders, and a right rail (340px, 300px under 1280px) holding the token balance and category panels. The center column carries a sticky header with a translucent white backdrop blur, a title row and full-width tabs.

At 1023px and below the rails disappear. A sticky top bar holds the wordmark, the token chip and the avatar; a fixed five-item bottom tab bar (60px tall, icon over 11px label, safe-area padded) replaces the nav rail. Post and page padding tighten from 20px to 16px. Under 480px, paired fields stack and result bars drop below their labels.

Rhythm runs in small steps: 8px between chips, 12px between avatar and post body, 16 to 20px of post and page padding, 20px between form sections. Feed items are separated by hairlines, not gaps.

The landing page uses a 1120px max container with 32px gutters (20px under 1024px), 72px section padding (48px on phones), hairline section tops, and two-column grids that collapse to one. The five how-it-works steps sit on a horizontal hairline track that turns vertical on phones.

## Elevation & Depth

Flat by default. Depth comes from hairline strokes, the hover wash and the translucent blurred sticky headers, not from shadows. The single shadow in the system belongs to the toast, which floats above everything.

### Shadow Vocabulary
- **Toast float** (`box-shadow: 0 8px 24px rgb(15 13 20 / 0.25)`): the bottom-center toast only.

### Named Rules
**The Hairline Rule.** Separate with a 1px hairline stroke or a tonal fill. A card or panel does not get a shadow.

## Shapes

Round everywhere. Anything pressable is a full pill (999px): buttons, chips, toggle chips, Likert buttons, nav items, icon buttons, meters and result bars. Anything read as a container uses an 18px corner: study cards, rail panels, the AI card. Fields and radio rows use 12px; notices 14px; the landing CTA band 32px. Avatars, step numbers and transaction icons are circles. The global focus ring is a 2px violet outline offset 2px with an 8px corner.

## Components

### Buttons
Confident, round and heavy.
- **Shape:** full pill (999px), 44px minimum height, 0 20px padding, 700 weight; small size is 36px tall at 14px.
- **Brand:** violet fill, white text; hover to deep violet. Used for the primary create/start action.
- **Dark:** ink fill, white text; hover to ink-hover. Used for "Participate" and "Get Started" in nav.
- **Ghost:** paper fill, hairline stroke, ink text; hover wash.
- **Danger:** paper fill, pale red stroke, danger text; danger-soft on hover.
- **Press / Disabled:** press scales to 0.97 over 0.15s on the house ease. Disabled is hover-wash fill with muted text, not faded opacity.

### Chips
- **Category:** violet-mist fill, deep violet text, capitalized, 13px 700.
- **Token:** highlighter yellow fill, token ink, 800 weight, "+N tokens".
- **Sample:** hover-wash fill, muted text, hairline stroke; labels demo and example content.
- **Flag / OK:** danger-soft or ok-soft fill with matching text.
- **Toggle chip:** 40px pill with hairline stroke; pressed state inverts to ink fill, white text.

### Cards / Containers
- **Corner Style:** 18px.
- **Background:** paper; the balance panel is solid token yellow; the AI card is violet-mist.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px hairline; clickable study cards warm slightly on hover.
- **Internal Padding:** 16px 18px for study cards, 18px for panels, 20px for the AI card.

### Inputs / Fields
- **Style:** 46px min height, 10px 14px padding, field-stroke border, 12px corners, paper fill. Textareas start at 96px.
- **Focus:** border turns violet with a 3px violet-mist halo; no outline.
- **Error / Disabled:** invalid fields take a danger border with 13px 600 danger text below.
- **Choice controls:** radio rows are 48px bordered rows that fill violet-mist with a violet stroke when checked; Likert is a five-up row of 48px pills that fill solid violet when chosen.

### Navigation
- **Desktop rail:** violet wordmark (800, 24px, -0.02em), 48px pill items with 24px line icons at 17px/500; current item goes 800 with a heavier icon stroke (2.6). Hover is the hover wash. A brand pill "New study" and the profile row anchor the rail.
- **Tabs:** equal-width 52px tabs, muted 600; selected goes ink 800 with a 56px by 4px violet underline.
- **Phone:** sticky blurred top bar plus fixed bottom tab bar; current tab goes ink with the heavier icon stroke.

### Study Post (signature)
The unit of the whole product. A 44px round avatar (pastel tint picked from the name) beside an author line (name 700, course and time muted, course truncates first so the time stays visible), the caption, then the attached study card: category chip, 18px title, muted eligibility line, a 6px violet slot meter on a hairline track that animates its width over 0.8s, and a footer row with "N of M answered", the yellow token chip, minutes, and the dark Participate pill pushed right. Heart, comment and share sit below as muted icon buttons; a hearted post fills its heart in heart pink.

## Do's and Don'ts

### Do:
- **Do** build every feed item as a post with an attached study card, never as a bare form row or dashboard tile.
- **Do** use the 999px pill for every pressable control and the 18px corner for every read container.
- **Do** keep tap targets at 44px minimum, including icon buttons and footer links on phones.
- **Do** set counts and balances in tabular numerals.
- **Do** label example or seeded content with the sample chip.
- **Do** use Lucide line icons at 20 to 24px, with a heavier stroke for the current nav item.
- **Do** honor reduced motion: all transitions and animations collapse to near-zero.

### Don't:
- **Don't** use highlighter yellow for anything that is not tokens.
- **Don't** introduce a second accent hue beside the violet; status colors and heart pink mark state only.
- **Don't** put shadows on cards or panels; the toast is the only floating element.
- **Don't** use square or slightly rounded buttons; buttons are full pills.
- **Don't** set display or title text below 800 weight.
