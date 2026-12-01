from . import questions as qtypes
from .store import Response, Study

COUNTED = ("valid", "approved")


def compute_stats(study: Study, responses: list[Response]) -> list[dict]:
    return qtypes.stats(study.questions, [r.answers for r in responses if r.status in COUNTED])
