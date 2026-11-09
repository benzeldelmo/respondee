from .store import Question

SECONDS = {"mc": 15, "likert": 15, "text": 30}


def estimated_seconds(questions: list[Question]) -> float:
    return sum(SECONDS[q.type] for q in questions)


def quality_flags(questions: list[Question], answers: dict, duration_seconds: float) -> list[str]:
    flags = []
    est = estimated_seconds(questions)
    if duration_seconds < 0.3 * est:
        flags.append(f"Too fast: {duration_seconds:.0f}s vs {est:.0f}s estimated")
    likert = [answers[q.id] for q in questions if q.type == "likert"]
    if len(likert) >= 2 and len(set(likert)) == 1:
        flags.append("Straight-lining: all Likert answers identical")
    return flags


def answer_error(q: Question, value) -> str | None:
    """Return why an answer is invalid, or None."""
    if q.type == "likert":
        if type(value) is not int or not 1 <= value <= 5:
            return f"'{q.text}' needs a rating from 1 to 5"
    elif q.type == "mc":
        if value not in q.options:
            return f"'{q.text}' needs one of the listed options"
    elif not isinstance(value, str) or not value.strip() or len(value) > 2000:
        return f"'{q.text}' needs an answer (up to 2000 characters)"
    return None
