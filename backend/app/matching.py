import math
from dataclasses import asdict

from .quality import estimated_seconds

from .store import Store, Study


def is_eligible(profile: dict | None, criteria: dict) -> bool:
    if not profile:
        return False
    courses = [c.strip().lower() for c in criteria.get("courses") or []]
    if courses and profile.get("program", "").strip().lower() not in courses:
        return False
    years = criteria.get("year_levels") or []
    if years and profile["year_level"] not in years:
        return False
    if criteria.get("age_min") is not None and profile["age"] < criteria["age_min"]:
        return False
    if criteria.get("age_max") is not None and profile["age"] > criteria["age_max"]:
        return False
    sexes = [s.upper() for s in criteria.get("sex") or []]
    if sexes and profile["sex"].upper() not in sexes:
        return False
    return True


def match_score(profile: dict | None, study: Study) -> int:
    interests = [i.lower() for i in (profile or {}).get("interests", [])]
    return interests.count(study.category.lower())


def answered_count(store: Store, study_id: str) -> int:
    return sum(1 for r in store.responses.values() if r.study_id == study_id and r.status != "rejected")


def has_answered(store: Store, study_id: str, user_id: str) -> bool:
    return any(r.study_id == study_id and r.user_id == user_id for r in store.responses.values())


def is_full(store: Store, study: Study) -> bool:
    return answered_count(store, study.id) >= study.required_respondents


def rank_feed(store: Store, user) -> list[Study]:
    studies = [
        s for s in store.studies.values()
        if s.status == "open" and s.owner_id != user.id and s.community == user.community
        and not has_answered(store, s.id, user.id)
        and not is_full(store, s)
        and is_eligible(user.profile, s.criteria)
    ]
    studies.sort(key=lambda s: s.deadline)
    studies.sort(key=lambda s: match_score(user.profile, s), reverse=True)
    return studies


def post_block(store: Store, study: Study, viewer_id: str) -> dict:
    owner = store.users.get(study.owner_id)
    return {
        "author": {"name": owner.name if owner else "Unknown",
                   "program": (owner.profile or {}).get("program", "") if owner else ""},
        "caption": study.caption,
        "created_at": study.created_at,
        "heart_count": len(study.hearts),
        "hearted": viewer_id in study.hearts,
        "comment_count": sum(1 for c in store.comments.values() if c.study_id == study.id),
        "answered_count": answered_count(store, study.id),
        "you_answered": has_answered(store, study.id, viewer_id),
    }


def study_out(store: Store, study: Study, viewer_id: str, questions: bool = True) -> dict:
    d = asdict(study)
    d.pop("hearts")
    if not questions:
        d.pop("questions")
        d["question_count"] = len(study.questions)
    d["est_minutes"] = max(1, math.ceil(estimated_seconds(study.questions) / 60))
    d["post"] = post_block(store, study, viewer_id)
    return d
