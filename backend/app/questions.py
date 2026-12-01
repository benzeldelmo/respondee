"""Question types (like Google Forms): how each is defined, answered, checked, counted and exported.

Answer shapes:
  text, paragraph, date ("YYYY-MM-DD"), time ("HH:MM")  -> str
  mc (an option, or free text when allow_other), dropdown -> str
  checkbox                                              -> list[str]
  likert (1-5), scale (scale_min..scale_max), rating (1-5) -> int
  mc_grid       -> {row: option}
  checkbox_grid -> {row: [options]}
An optional question may be left out, or answered with "", [] or {}."""
import re
from datetime import date

from .store import Question

TYPES = ("text", "paragraph", "mc", "checkbox", "dropdown", "likert", "scale", "rating",
         "mc_grid", "checkbox_grid", "date", "time")
CHOICE = ("mc", "checkbox", "dropdown")
GRID = ("mc_grid", "checkbox_grid")
NUMBER = ("likert", "scale", "rating")
OTHER = "Other"
_SECONDS = {"text": 30, "paragraph": 60, "mc": 15, "checkbox": 20, "dropdown": 15, "likert": 15, "scale": 15,
            "rating": 10, "date": 15, "time": 15}
_TIME = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")


def seconds(q: Question) -> float:
    """Rough time a careful respondent needs; grids scale with their rows."""
    return 10 * max(1, len(q.rows)) if q.type in GRID else _SECONDS[q.type]


def number_range(q: Question) -> tuple[int, int]:
    if q.type == "scale":
        return q.scale_min, q.scale_max
    return 1, 5


def definition_error(q: Question) -> str | None:
    """Why a question can't be published as written, or None."""
    if q.type not in TYPES:
        return f"'{q.text}' has an unknown question type"
    if q.type in CHOICE and len(q.options) < 2:
        return f"'{q.text}' needs at least 2 options"
    if q.type in GRID and (not q.rows or len(q.options) < 2):
        return f"'{q.text}' needs at least 1 row and 2 columns"
    if q.type == "scale" and not (q.scale_min in (0, 1) and q.scale_min < q.scale_max <= 10):
        return f"'{q.text}' needs a scale that starts at 0 or 1 and ends at 2 to 10"
    return None


def is_blank(value) -> bool:
    return value is None or value == "" or value == [] or value == {}


def answer_error(q: Question, value) -> str | None:
    """Why an answer is invalid, or None."""
    if is_blank(value):
        return f"'{q.text}' needs an answer" if q.required else None
    t = q.type
    if t in ("text", "paragraph"):
        limit = 2000 if t == "text" else 5000
        if not isinstance(value, str) or not value.strip() or len(value) > limit:
            return f"'{q.text}' needs an answer (up to {limit} characters)"
    elif t == "mc":
        if not isinstance(value, str) or (value not in q.options and not (q.allow_other and 0 < len(value.strip()) <= 200)):
            return f"'{q.text}' needs one of the listed options"
    elif t == "dropdown":
        if value not in q.options:
            return f"'{q.text}' needs one of the listed options"
    elif t == "checkbox":
        if (not isinstance(value, list) or len(set(value)) != len(value)
                or not all(isinstance(v, str) and v in q.options for v in value)):
            return f"'{q.text}' needs one or more of the listed options"
    elif t in NUMBER:
        lo, hi = number_range(q)
        if type(value) is not int or not lo <= value <= hi:
            return f"'{q.text}' needs a number from {lo} to {hi}"
    elif t in GRID:
        if not isinstance(value, dict) or set(value) - set(q.rows):
            return f"'{q.text}' needs an answer for each row"
        if q.required and set(value) != set(q.rows):
            return f"'{q.text}' needs an answer for each row"
        for v in value.values():
            ok = v in q.options if t == "mc_grid" else (
                isinstance(v, list) and v and len(set(v)) == len(v) and all(x in q.options for x in v))
            if not ok:
                return f"'{q.text}' needs a listed column for each row"
    elif t == "date":
        try:
            date.fromisoformat(value)
        except (TypeError, ValueError):
            return f"'{q.text}' needs a date"
    elif t == "time":
        if not isinstance(value, str) or not _TIME.match(value):
            return f"'{q.text}' needs a time"
    return None


def answer_text(q: Question, value) -> str:
    """One readable cell for CSV and print."""
    if is_blank(value):
        return ""
    if isinstance(value, list):
        return "; ".join(value)
    if isinstance(value, dict):
        return "; ".join(f"{row}: {', '.join(v) if isinstance(v, list) else v}" for row, v in value.items())
    return str(value)


def _counts(options: list[str], picked: list[str]) -> dict:
    return {o: sum(1 for p in picked if p == o) for o in options}


def _pct(counts: dict, n: int) -> dict:
    return {k: round(c * 100 / n, 1) if n else 0.0 for k, c in counts.items()}


def stats(questions: list[Question], answer_sets: list[dict]) -> list[dict]:
    """Per-question summary over the given answers (callers pass only counted responses)."""
    out = []
    for q in questions:
        vals = [a[q.id] for a in answer_sets if q.id in a and not is_blank(a[q.id])]
        n = len(vals)
        base = {"id": q.id, "type": q.type, "text": q.text, "n": n}
        if q.type in ("text", "paragraph"):
            out.append({**base, "answers": vals})
        elif q.type in ("date", "time"):
            ordered = sorted(vals)
            out.append({**base, "answers": ordered, "earliest": ordered[0] if ordered else None,
                        "latest": ordered[-1] if ordered else None})
        elif q.type in ("mc", "dropdown"):
            counts = _counts(q.options, vals)
            if q.type == "mc" and q.allow_other:
                counts[OTHER] = sum(1 for v in vals if v not in q.options)
            out.append({**base, "counts": counts, "percents": _pct(counts, n)})
        elif q.type == "checkbox":
            counts = _counts(q.options, [x for v in vals for x in v])
            out.append({**base, "counts": counts, "percents": _pct(counts, n), "multi": True})
        elif q.type in NUMBER:
            lo, hi = number_range(q)
            counts = {str(k): sum(1 for v in vals if v == k) for k in range(lo, hi + 1)}
            out.append({**base, "counts": counts, "percents": _pct(counts, n),
                        "mean": round(sum(vals) / n, 2) if n else None, "min": lo, "max": hi})
        else:  # grids: one table per row
            grid = {}
            for row in q.rows:
                picked = [v[row] for v in vals if row in v]
                flat = picked if q.type == "mc_grid" else [x for p in picked for x in p]
                grid[row] = _counts(q.options, flat)
            out.append({**base, "grid": grid, "columns": q.options, "multi": q.type == "checkbox_grid"})
    return out
