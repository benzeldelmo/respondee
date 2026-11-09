from .store import Response, Study

COUNTED = ("valid", "approved")


def compute_stats(study: Study, responses: list[Response]) -> list[dict]:
    rs = [r for r in responses if r.status in COUNTED]
    out = []
    for q in study.questions:
        vals = [r.answers[q.id] for r in rs if q.id in r.answers]
        base = {"id": q.id, "type": q.type, "text": q.text, "n": len(vals)}
        if q.type == "text":
            out.append({**base, "answers": vals})
            continue
        options = q.options if q.type == "mc" else ["1", "2", "3", "4", "5"]
        counts = {o: sum(1 for v in vals if str(v) == o) for o in options}
        n = len(vals)
        base.update(counts=counts, percents={o: round(c * 100 / n, 1) if n else 0.0 for o, c in counts.items()})
        if q.type == "likert":
            base["mean"] = round(sum(vals) / n, 2) if n else None
        out.append(base)
    return out
