from . import communities, privacy, questions as qtypes
from .store import Response, Study

COUNTED = ("valid", "approved")


def compute_stats(study: Study, responses: list[Response]) -> list[dict]:
    return qtypes.stats(study.questions, [r.answers for r in responses if r.status in COUNTED])


def verification(study: Study, responses: list[Response]) -> dict:
    """How many real (non-sample, not rejected) responses came from verified students of the study's university."""
    real = [r for r in responses if not r.sample and r.status != "rejected"]
    school = communities.school_info(study.community)
    return {"verified": sum(1 for r in real if r.verified), "total": len(real),
            "short": school["short"], "official": school["official"]}


AI_TEXT_CAP = 40  # most written answers per question sent to the AI


def ai_stats(study: Study, responses: list[Response]) -> list[dict]:
    """Stats for the AI summary. Written answers come only from respondents who agreed, with identifiers masked."""
    counted = [r for r in responses if r.status in COUNTED]
    stats = qtypes.stats(study.questions, [r.answers for r in counted])
    agreed = qtypes.stats(study.questions, [r.answers for r in counted if r.ai_ok])
    for s, a in zip(stats, agreed):
        if s["type"] in ("text", "paragraph"):
            s["answers"] = [privacy.redact(str(v)) for v in a["answers"][:AI_TEXT_CAP]]
    return stats
