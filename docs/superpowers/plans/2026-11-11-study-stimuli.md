# Study Stimuli Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Study owners attach up to 5 photos and one `.glb` 3D model to a study; respondents see and rate them; results and print show them.

**Architecture:** Stimuli are study-level data in the in-memory `Store`, validated by a new `backend/app/stimuli.py` that reuses the photo magic-byte rules from `main.py`. Routes are added to `main.py`. Frontend adds a builder card, a shared gallery and a lazy-loaded `<model-viewer>`.

**Tech Stack:** FastAPI, pydantic v2, pytest; React 19, Vite, plain CSS, `@google/model-viewer` (npm, pinned at least two weeks old).

**Spec:** `docs/superpowers/specs/2026-11-11-demo-features-design.md`

## Global Constraints

- Photo: max 400 KB decoded; PNG, JPEG or WebP by magic bytes.
- Model: max 5 MB; `.glb` only; first four bytes `glTF`.
- At most 5 `photo` items and at most 1 `model` item per study.
- Add and delete return 409 once the study has any response.
- Studies without stimuli behave exactly as today.
- Data stays in memory. No new persistence.
- Dark theme must stay readable; reuse tokens in `styles.css`.

## Review Focus

1. Photo declared as PNG but bytes are a script or other file → 422 "That image couldn't be read".
2. Upload of a `.glb` renamed `.png`, or a PNG renamed `.glb` → rejected by magic bytes.
3. Sixth photo, or second model, added → 422 with a clear message.
4. Owner adds a stimulus after a respondent has answered → 409; respondent's view stays unchanged.
5. Non-owner tries to add, delete or read stimuli on a draft they don't own → 403/404, no leak of data URLs.

---

### Task 1: Stimulus validation

**Files:**
- Create: `backend/app/stimuli.py`
- Test: `backend/tests/test_stimuli.py`

**Interfaces:**
- Consumes: `main.MAGIC` byte-check rules (copy the same signatures into `stimuli.py`; do not import from `main.py`).
- Produces:
  - `MAX_PHOTOS = 5`, `MAX_MODELS = 1`, `PHOTO_MAX = 400_000`, `MODEL_MAX = 5 * 1024 * 1024`
  - `def check(kind: str, name: str, data_url: str) -> str | None` returns an error message or `None`
  - `def count_error(existing: list[dict], kind: str) -> str | None` returns an error when adding one more would exceed the limit

- [ ] **Step 1: Write failing tests**

```python
from app import stimuli

PNG = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 20).decode()
GLB = "data:model/gltf-binary;base64," + base64.b64encode(b"glTF" + b"0" * 20).decode()

def test_accepts_png_photo():
    assert stimuli.check("photo", "screen.png", PNG) is None

def test_rejects_photo_with_model_bytes():
    assert stimuli.check("photo", "x.png", GLB) == "That image couldn't be read"

def test_accepts_glb():
    assert stimuli.check("model", "proto.glb", GLB) is None

def test_rejects_non_glb_name():
    assert stimuli.check("model", "proto.obj", GLB) is not None

def test_rejects_oversize_photo():
    big = "data:image/png;base64," + base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"0" * 400_001).decode()
    assert stimuli.check("photo", "big.png", big) == "Photo is too large"

def test_count_limits():
    photos = [{"kind": "photo"}] * 5
    assert stimuli.count_error(photos, "photo") is not None
    assert stimuli.count_error([{"kind": "model"}], "model") is not None
    assert stimuli.count_error([], "model") is None
```

- [ ] **Step 2: Run tests, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_stimuli.py -q`
Expected: FAIL with `ModuleNotFoundError: app.stimuli`

- [ ] **Step 3: Implement `check` and `count_error` in `backend/app/stimuli.py`**

Use the same base64 decode with `validate=True`, the same PNG/JPEG/WebP magic checks as `main.MAGIC`, and a `glTF` prefix check for models. Messages match the tests above. The count message: "A study can have up to 5 photos" and "A study can have one 3D model".

- [ ] **Step 4: Run tests, expect PASS**

Run: `cd backend && .venv/bin/pytest tests/test_stimuli.py -q`
Expected: 6 passed

- [ ] **Step 5: Commit**

```bash
git add backend/app/stimuli.py backend/tests/test_stimuli.py
git commit -m "feat(stimuli): validate study photos and 3D models"
```

---

### Task 2: Store field and study API

**Files:**
- Modify: `backend/app/store.py` (`Study` dataclass: add `stimuli: list[dict] = field(default_factory=list)`)
- Modify: `backend/app/main.py` (`StudyIn`, `publish`, new routes near `own_study`)
- Modify: `backend/app/matching.py:134` (`study_out` already returns `asdict(study)`; confirm `stimuli` is included, and keep it out of feed listings by dropping it when `questions=False`)
- Test: `backend/tests/test_stimuli.py`

**Interfaces:**
- Consumes: Task 1 `stimuli.check`, `stimuli.count_error`.
- Produces:
  - `StimulusIn(BaseModel)`: `kind: Literal["photo", "model"]`, `name: str = Field(min_length=1, max_length=120)`, `data_url: str = Field(max_length=7_000_000)`
  - `StudyIn.stimuli: list[StimulusIn] = Field([], max_length=6)`
  - `POST /api/studies/{study_id}/stimuli` body `StimulusIn` → `study_out` (owner only, 409 if responses exist)
  - `DELETE /api/studies/{study_id}/stimuli/{stimulus_id}` → `study_out` (owner only, 409 if responses exist)

- [ ] **Step 1: Write failing tests**

```python
def test_publish_with_stimuli_returns_them(client):
    user = signed_in_researcher(client)  # use the helper pattern in tests/test_publish.py
    body = publish_body(stimuli=[{"kind": "photo", "name": "a.png", "data_url": PNG}])
    r = client.post("/api/studies", json=body, headers=h(user))
    assert r.status_code == 200
    assert r.json()["stimuli"][0]["name"] == "a.png"

def test_sixth_photo_rejected(client):
    user = signed_in_researcher(client)
    body = publish_body(stimuli=[{"kind": "photo", "name": f"{i}.png", "data_url": PNG} for i in range(6)])
    assert client.post("/api/studies", json=body, headers=h(user)).status_code == 422

def test_add_then_delete_before_responses(client):
    user, study = published_study(client)  # helper: a study with no responses
    r = client.post(f"/api/studies/{study['id']}/stimuli", json={"kind": "photo", "name": "a.png", "data_url": PNG}, headers=h(user))
    assert r.status_code == 200 and len(r.json()["stimuli"]) == 1
    sid = r.json()["stimuli"][0]["id"]
    r = client.delete(f"/api/studies/{study['id']}/stimuli/{sid}", headers=h(user))
    assert r.status_code == 200 and r.json()["stimuli"] == []

def test_add_blocked_after_response(client):
    user, study = published_study_with_response(client)
    r = client.post(f"/api/studies/{study['id']}/stimuli", json={"kind": "photo", "name": "a.png", "data_url": PNG}, headers=h(user))
    assert r.status_code == 409

def test_non_owner_cannot_add(client):
    owner, study = published_study(client)
    other = signed_in_student(client)
    r = client.post(f"/api/studies/{study['id']}/stimuli", json={"kind": "photo", "name": "a.png", "data_url": PNG}, headers=h(other))
    assert r.status_code == 404
```

Helpers `signed_in_researcher`, `signed_in_student`, `publish_body`, `published_study`, `published_study_with_response`: write them in `backend/tests/test_stimuli.py` by copying the request shapes used in `tests/test_publish.py` and `tests/test_respond.py`.

- [ ] **Step 2: Run tests, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_stimuli.py -q`
Expected: FAIL (404 on the new routes, or `stimuli` missing from response)

- [ ] **Step 3: Implement**

Add the `Study.stimuli` field. In `publish`, validate each item with `stimuli.check` and `stimuli.count_error` before the debit; store as `{"id": store.new_id("st"), "kind", "name", "data_url"}`. The two new routes use `own_study(study_id, user)` (returns 404 for non-owners), then check `study_responses(study.id)` for 409, then call `stimuli.check` and `stimuli.count_error`. Return `matching.study_out(store, study, user.id)`.

- [ ] **Step 4: Run tests, expect PASS, then the whole suite**

Run: `cd backend && .venv/bin/pytest -q`
Expected: all previous tests still pass (184 before this work) plus the new ones.

- [ ] **Step 5: Commit**

```bash
git add backend/app backend/tests
git commit -m "feat(stimuli): attach photos and models to studies"
```

---

### Task 3: Builder card (CreateStudy)

**Files:**
- Modify: `frontend/src/views/CreateStudy.jsx` (add "Show respondents" card; send `stimuli` in the publish body)
- Create: `frontend/src/components/StimulusPicker.jsx`
- Modify: `frontend/src/styles.css` (append `.stimulus-*` rules)

**Interfaces:**
- Consumes: `POST /api/studies` accepts `stimuli: [{kind, name, data_url}]`.
- Produces: `<StimulusPicker value={stimuli} onChange={setStimuli} />`. `value` is `Array<{kind, name, data_url}>`. It enforces the limits in the UI and shows an error line for the first rejected file.

- [ ] **Step 1: Build the picker**

Accept `image/png,image/jpeg,image/webp` (up to 5, each ≤ 400 KB) and one `.glb` (≤ 5 MB). Read with `FileReader.readAsDataURL`. Show thumbnails and a remove button. Reuse the existing dropzone classes from the profile photo control.

- [ ] **Step 2: Wire into CreateStudy**

Add state `stimuli` (default `[]`) and pass it in the existing publish body. No other change to the form.

- [ ] **Step 3: Verify in the browser**

Run: `cd frontend && npm run dev`, open `http://localhost:5173/#/create`, add two photos and one `.glb`, publish, expect no console errors.
Also run: `cd frontend && npx vite build` and `npm run contrast`.
Expected: build succeeds; contrast audit passes.

- [ ] **Step 4: Commit**

```bash
git add frontend/src
git commit -m "feat(stimuli): builder card for study photos and 3D model"
```

---

### Task 4: Respondent view and 3D viewer

**Files:**
- Create: `frontend/src/components/StimulusGallery.jsx` (photo grid with lightbox; lazy-loads the viewer)
- Modify: `frontend/src/views/StudyPage.jsx` (render gallery above the first question)
- Modify: `frontend/package.json` (add `@google/model-viewer`, pinned version at least two weeks old)

**Interfaces:**
- Consumes: `study.stimuli` from `GET /api/studies/{id}`.
- Produces: `<StimulusGallery items={study.stimuli} />`. Photos as thumbnails; a lightbox on click. The model is loaded with `await import('@google/model-viewer')` and rendered as `<model-viewer src={item.data_url} camera-controls style={{height: 360}} />`, no autoplay.

- [ ] **Step 1: Add the dependency**

Run: `cd frontend && npm install @google/model-viewer@<version published at least two weeks ago>`
Check the version with `npm view @google/model-viewer time --json` first.

- [ ] **Step 2: Build the gallery and show it**

Render nothing when `items` is empty, so studies without stimuli look the same as today.

- [ ] **Step 3: Verify**

Open an existing study with stimuli in the browser at 390 px and 1440 px. Expect the viewer to rotate on drag and the lightbox to close on Escape.
Run: `cd frontend && npx vite build`
Expected: build succeeds; the viewer is in a separate chunk.

- [ ] **Step 4: Commit**

```bash
git add frontend/src frontend/package.json frontend/package-lock.json
git commit -m "feat(stimuli): show photos and 3D model to respondents"
```

---

### Task 5: Results, print and CSV

**Files:**
- Modify: `frontend/src/views/Results.jsx` (show `StimulusGallery`)
- Modify: `frontend/src/views/PrintReport.jsx` (photos printed; model listed by name)
- Modify: `backend/app/main.py` `export.csv` route (add a `stimuli` header line with names only)
- Test: `backend/tests/test_export_settings.py` (add one test)

**Interfaces:**
- Consumes: `study.stimuli` from the results response (add `stimuli` to the `GET /api/studies/{id}/results` payload).

- [ ] **Step 1: Write failing test**

```python
def test_csv_lists_stimulus_names(client):
    user, study = published_study_with_stimuli(client, names=["a.png", "proto.glb"])
    r = client.get(f"/api/studies/{study['id']}/export.csv", headers=h(user))
    assert "Stimuli: a.png; proto.glb" in r.text
```

- [ ] **Step 2: Run, expect FAIL**

Run: `cd backend && .venv/bin/pytest tests/test_export_settings.py -q -k stimulus`
Expected: FAIL (line missing)

- [ ] **Step 3: Implement**

Add the header line in `export.csv` with `csv_cell` applied to the joined names. Add `stimuli` to the results payload. In `Results.jsx` and `PrintReport.jsx`, render `StimulusGallery`; print mode shows the photos and the model's name only.

- [ ] **Step 4: Run tests and build**

Run: `cd backend && .venv/bin/pytest -q` and `cd frontend && npx vite build`
Expected: all pass.

- [ ] **Step 5: Commit**

```bash
git add backend/app frontend/src backend/tests
git commit -m "feat(stimuli): show attachments in results, print and CSV"
```

---

## Verification (before handing over)

- `cd backend && .venv/bin/pytest -q` all pass.
- `cd frontend && npx vite build` succeeds.
- `cd frontend && npm run contrast` passes.
- Manual: publish a study with 2 photos and 1 `.glb`, answer it as a student, read results, print preview.
