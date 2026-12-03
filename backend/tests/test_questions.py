import csv
import io
import time

from app import ai, questions as Q
from app.store import Question
from conftest import agree, h, signup, in_days

ALL = [
    {"type": "text", "text": "Your nickname?"},
    {"type": "paragraph", "text": "Describe your study routine.", "required": False},
    {"type": "mc", "text": "Year?", "options": ["1st", "2nd"], "allow_other": True},
    {"type": "checkbox", "text": "Apps you use?", "options": ["Facebook", "TikTok", "YouTube"]},
    {"type": "dropdown", "text": "Province?", "options": ["Batangas", "Laguna", "Quezon"]},
    {"type": "likert", "text": "I study daily."},
    {"type": "scale", "text": "Stress level?", "scale_min": 0, "scale_max": 10, "min_label": "None", "max_label": "Extreme"},
    {"type": "rating", "text": "Rate the library."},
    {"type": "mc_grid", "text": "How often?", "rows": ["Read", "Code"], "options": ["Never", "Sometimes", "Often"]},
    {"type": "checkbox_grid", "text": "Where?", "rows": ["Read", "Code"], "options": ["Home", "School"]},
    {"type": "date", "text": "Defense date?", "description": "Your planned date."},
    {"type": "time", "text": "Usual study time?"},
]
GOOD = {
    "q1": "Ana", "q2": "", "q3": "Irregular", "q4": ["Facebook", "YouTube"], "q5": "Laguna", "q6": 4, "q7": 7,
    "q8": 5, "q9": {"Read": "Often", "Code": "Sometimes"}, "q10": {"Read": ["Home"], "Code": ["Home", "School"]},
    "q11": "2026-12-01", "q12": "21:30",
}


def body(qs=ALL, **kw):
    return {"title": "T", "abstract": "A", "category": "Education", "deadline": in_days(30),
            "required_respondents": 2, "budget": 4, "questions": qs, **kw}


def publish(client, user, qs=ALL):
    return client.post("/api/studies", json=body(qs), headers=h(user))


def answer(client, user, sid, answers):
    client.app.state.store.starts[(sid, user["id"])] = time.time() - 600
    agree(client, sid, user)
    return client.post(f"/api/studies/{sid}/responses", json={"answers": answers}, headers=h(user))


def test_publish_every_type(client):
    res = signup(client, "Res")
    r = publish(client, res)
    assert r.status_code == 200, r.text
    qs = r.json()["questions"]
    assert [q["type"] for q in qs] == [q["type"] for q in ALL]
    assert qs[1]["required"] is False and qs[0]["required"] is True
    assert qs[6]["scale_min"] == 0 and qs[6]["max_label"] == "Extreme"
    assert qs[8]["rows"] == ["Read", "Code"] and qs[10]["description"] == "Your planned date."


def test_publish_rejects_bad_definitions(client):
    res = signup(client, "Res")
    bad = [
        {"type": "checkbox", "text": "x", "options": ["only one"]},
        {"type": "dropdown", "text": "x", "options": []},
        {"type": "mc_grid", "text": "x", "rows": [], "options": ["a", "b"]},
        {"type": "scale", "text": "x", "scale_min": 5, "scale_max": 5},
        {"type": "scale", "text": "x", "scale_min": 0, "scale_max": 11},
        {"type": "file", "text": "x"},
    ]
    for q in bad:
        assert publish(client, res, [q]).status_code == 422, q


def test_valid_answers_every_type(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    sid = publish(client, res).json()["id"]
    r = answer(client, me, sid, GOOD)
    assert r.status_code == 200, r.text


def test_optional_question_may_be_skipped_required_may_not(client):
    res, me, bo = signup(client, "Res"), signup(client, "Me"), signup(client, "Bo")
    sid = publish(client, res).json()["id"]
    skipped = {k: v for k, v in GOOD.items() if k != "q2"}
    assert answer(client, me, sid, skipped).status_code == 200
    missing = {k: v for k, v in GOOD.items() if k != "q1"}
    assert answer(client, bo, sid, missing).status_code == 422


def test_invalid_answers(client):
    q = lambda **kw: Question(**{"id": "q", "text": "Q", "options": [], **kw})  # noqa: E731
    cases = [
        (q(type="checkbox", options=["a", "b"]), ["a", "zzz"]),
        (q(type="checkbox", options=["a", "b"]), ["a", "a"]),
        (q(type="checkbox", options=["a", "b"]), "a"),
        (q(type="mc", options=["a", "b"]), "c"),  # no "Other" allowed
        (q(type="dropdown", options=["a", "b"]), "c"),
        (q(type="scale", scale_min=0, scale_max=10), 11),
        (q(type="rating"), 6),
        (q(type="mc_grid", rows=["r1", "r2"], options=["a", "b"]), {"r1": "a"}),
        (q(type="mc_grid", rows=["r1"], options=["a", "b"]), {"r1": "z"}),
        (q(type="checkbox_grid", rows=["r1"], options=["a"]), {"r1": "a"}),
        (q(type="date"), "2026-13-40"),
        (q(type="time"), "25:00"),
        (q(type="paragraph"), "x" * 5001),
    ]
    for question, value in cases:
        assert Q.answer_error(question, value) is not None, (question.type, value)
    other = q(type="mc", options=["a", "b"], allow_other=True)
    assert Q.answer_error(other, "My own answer") is None


def test_stats_per_type():
    qs = [Question(**{"id": f"q{i}", "text": d["text"], "options": d.get("options", []),
                      **{k: v for k, v in d.items() if k not in ("text", "options")}}) for i, d in enumerate(ALL, 1)]
    a2 = {**GOOD, "q3": "1st", "q4": ["TikTok"], "q7": 3, "q11": "2026-11-20"}
    st = {s["id"]: s for s in Q.stats(qs, [GOOD, a2])}
    assert st["q3"]["counts"] == {"1st": 1, "2nd": 0, "Other": 1}
    assert st["q4"]["counts"] == {"Facebook": 1, "TikTok": 1, "YouTube": 1} and st["q4"]["multi"] is True
    assert st["q4"]["percents"]["YouTube"] == 50.0
    assert st["q7"]["mean"] == 5.0 and list(st["q7"]["counts"]) == [str(n) for n in range(0, 11)]
    assert st["q9"]["grid"]["Read"] == {"Never": 0, "Sometimes": 0, "Often": 2}
    assert st["q11"]["answers"] == ["2026-11-20", "2026-12-01"] and st["q11"]["earliest"] == "2026-11-20"
    assert st["q2"]["n"] == 0  # optional, skipped by both


def test_answer_text_for_csv():
    grid = Question(id="q", type="checkbox_grid", text="Q", options=["Home", "School"], rows=["Read", "Code"])
    assert Q.answer_text(grid, {"Read": ["Home"], "Code": ["Home", "School"]}) == "Read: Home; Code: Home, School"
    assert Q.answer_text(Question(id="q", type="checkbox", text="Q", options=["a", "b"]), ["a", "b"]) == "a; b"
    assert Q.answer_text(Question(id="q", type="text", text="Q"), None) == ""


def test_csv_with_new_types(client):
    res, me = signup(client, "Res"), signup(client, "Me")
    sid = publish(client, res).json()["id"]
    answer(client, me, sid, GOOD)
    rows = list(csv.reader(io.StringIO(client.get(f"/api/studies/{sid}/export.csv", headers=h(res)).text)))
    assert rows[1][7 + 3] == "Facebook; YouTube" and rows[1][7 + 8] == "Read: Often; Code: Sometimes"


# ---- AI import ----

def test_clean_questions_keeps_valid_drafts():
    raw = [
        {"type": "mc", "text": "Year?", "options": ["1", "2", "2", " "]},
        {"type": "teleport", "text": "?"},
        {"type": "scale", "text": "Stress", "scale_min": 1, "scale_max": 7},
        {"type": "checkbox", "text": "Only one", "options": ["a"]},
        {"type": "text", "text": "  "},
        {"type": "mc_grid", "text": "Grid", "rows": ["r"], "options": ["a", "b"]},
    ] + [{"type": "text", "text": f"Q{i}"} for i in range(60)]
    out = ai.clean_questions(raw)
    assert out[0] == {"type": "mc", "text": "Year?", "options": ["1", "2"], "required": True, "description": "",
                      "rows": [], "scale_min": 1, "scale_max": 5, "min_label": "", "max_label": "", "allow_other": False}
    assert [q["type"] for q in out[:3]] == ["mc", "scale", "mc_grid"]
    assert out[1]["scale_max"] == 7 and len(out) == 50


def test_import_pdf(client, monkeypatch):
    res = signup(client, "Res")
    seen = {}
    monkeypatch.setattr(ai, "questions_from_document", lambda data, mime, text: seen.update(mime=mime, n=len(data or b"")) or
                        {"title": "Sleep study", "questions": [{"type": "rating", "text": "Rate your sleep"}]})
    pdf = b"%PDF-1.4\n" + b"0" * 100
    r = client.post("/api/ai/import-questions", files={"file": ("q.pdf", pdf, "application/pdf")}, headers=h(res))
    assert r.status_code == 200, r.text
    assert r.json()["title"] == "Sleep study" and r.json()["questions"][0]["type"] == "rating"
    assert seen == {"mime": "application/pdf", "n": len(pdf)}


def test_import_pasted_text(client, monkeypatch):
    res = signup(client, "Res")
    monkeypatch.setattr(ai, "questions_from_document", lambda data, mime, text: {"title": "", "questions": [{"type": "text", "text": text[:5]}]})
    r = client.post("/api/ai/import-questions", data={"text": "1. Your name?"}, headers=h(res))
    assert r.status_code == 200 and r.json()["questions"][0]["text"] == "1. Yo"


def test_import_rejects_bad_files_and_reports_ai_errors(client, monkeypatch):
    res = signup(client, "Res")
    r = client.post("/api/ai/import-questions", files={"file": ("q.png", b"\x89PNG", "image/png")}, headers=h(res))
    assert r.status_code == 415
    r = client.post("/api/ai/import-questions", files={"file": ("q.pdf", b"not a pdf", "application/pdf")}, headers=h(res))
    assert r.status_code == 415
    big = b"%PDF-" + b"0" * (5 * 1024 * 1024)
    assert client.post("/api/ai/import-questions", files={"file": ("q.pdf", big, "application/pdf")}, headers=h(res)).status_code == 413
    assert client.post("/api/ai/import-questions", data={}, headers=h(res)).status_code == 400

    def boom(*a):
        raise ai.AIError("down")
    monkeypatch.setattr(ai, "questions_from_document", boom)
    r = client.post("/api/ai/import-questions", data={"text": "1. Name?"}, headers=h(res))
    assert r.status_code == 502
    monkeypatch.setattr(ai, "questions_from_document", lambda *a: {"title": "", "questions": []})
    r = client.post("/api/ai/import-questions", data={"text": "hello"}, headers=h(res))
    assert r.status_code == 422 and "couldn't find questions" in r.json()["detail"]
