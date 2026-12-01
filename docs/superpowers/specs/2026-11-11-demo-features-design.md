# Study stimuli: photos and 3D models for rating

Date: 2026-11-11. Status: draft, waiting for approval. Scope: AIdeathon prototype demo (deadline 2026-11-12 11:59 PM). Fakes are fine; data lives in memory and resets on restart.

## Intent

Researchers testing a prototype (an app screen, a product, a device) attach photos or a 3D model of it to their study. Respondents look at the attachments and answer the study's rating questions about them. This is the core of research-respondent testing, and it fits the university partnership goal.

## Goals

- Study owner attaches up to 5 photos and/or one 3D model (.glb) to a study.
- Respondents see the attachments on the study page, before the questions.
- Respondents can open the 3D model in an orbit viewer.
- Researcher sees the same attachments on results and in the print report.

## Non-goals

- Check-in streaks, referrals, avatars. Cut for now.
- Subscriptions, plans, payments. Cut.
- Persistence across restarts. A real database is out of scope.
- Attachments on individual questions or answers. Study-level only.
- Real moderation beyond format and size checks.

## Constraints

- In-memory `Store` only (`backend/app/store.py`).
- Reuse photo validation from `main.set_photo` (base64, magic bytes, size).
- Frontend: React 19 + Vite, plain CSS tokens, dark theme must stay readable.
- Studies without stimuli must behave exactly as today.

## Approach (chosen: build the core in memory)

Stimuli are study-level data in the store, with UI in builder, study page, and results. No question types change.

## Design

### 1. Data
- `Study` gains `stimuli: list[dict]`. Each item: `{id, kind: "photo" | "model", name, data_url}`.
- Limits: at most 5 `photo` items, at most 1 `model` item per study.
- Photo: max 400 KB decoded, PNG/JPEG/WebP by magic bytes.
- Model: max 5 MB, `.glb` only, glTF binary magic bytes (`glTF`).

### 2. API
- `POST /api/studies` accepts `stimuli` (list of `{kind, name, data_url}`), validated before the study is stored.
- `POST /api/studies/{id}/stimuli` adds one item, owner only.
- `DELETE /api/studies/{id}/stimuli/{stimulus_id}`, owner only.
- Add and delete return 409 once the study has any response. (My call: respondents rate what they saw.)
- `GET /api/studies/{id}` includes `stimuli`.

### 3. UI
- Builder (`CreateStudy.jsx`): "Show respondents" card. Photo drop zone (up to 5 thumbnails) and one 3D file slot.
- Study page (`StudyPage.jsx`): stimuli above the first question. Photos as a gallery with lightbox. Model in a viewer.
- Results (`Results.jsx`): same gallery and viewer.
- Print report (`PrintReport.jsx`): photos printed, model listed by name.
- CSV export: stimulus names in a header line.

### 4. 3D viewer
- `@google/model-viewer` (npm, pinned version at least two weeks old). Orbit controls on, no autoplay, no auto-rotate.
- Lazy import, so feeds do not load it.
- Added to `frontend/package.json` only.

## Tests

- Up to 5 photos accepted; 6th rejected.
- Bad photo magic bytes rejected; oversize photo rejected.
- `.glb` accepted; non-glb rejected; oversize model rejected; second model rejected.
- Add and delete blocked once a response exists.
- Study without stimuli behaves as before (existing tests pass unchanged).

## What's left to the builder

- Lightbox behavior and button copy.
- Thumbnail size and gallery layout.

## Calls made without asking

- Attachments are study-level, not per question.
- No edits once responses exist.
- Limits: 5 photos, 1 model, 400 KB and 5 MB.

Approval needed before the implementation plan.
