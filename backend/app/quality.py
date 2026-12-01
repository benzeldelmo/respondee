from . import questions as qtypes
from .store import Question


def estimated_seconds(questions: list[Question]) -> float:
    return sum(qtypes.seconds(q) for q in questions)


def quality_flags(questions: list[Question], answers: dict, duration_seconds: float) -> list[str]:
    flags = []
    est = estimated_seconds(questions)
    if duration_seconds < 0.3 * est:
        flags.append(f"Too fast: {duration_seconds:.0f}s vs {est:.0f}s estimated")
    likert = [answers[q.id] for q in questions if q.type == "likert" and not qtypes.is_blank(answers.get(q.id))]
    if len(likert) >= 2 and len(set(likert)) == 1:
        flags.append("Straight-lining: all Likert answers identical")
    return flags


def answer_error(q: Question, value) -> str | None:
    """Return why an answer is invalid, or None."""
    return qtypes.answer_error(q, value)
