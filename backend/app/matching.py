import math
from dataclasses import asdict
from datetime import date, datetime, timedelta, timezone

from .communities import school_info
from .profile import WORK_TRAITS, derived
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


def match(user, criteria: dict) -> tuple[str, list[str]]:
    """eligible / maybe (answers missing) / no, plus the missing answer groups."""
    p = user.profile
    if not p or not is_eligible(p, criteria):
        return "no", []
    missing: list[str] = []
    level = derived(p, user.community)["level"]
    if criteria.get("programs") and p.get("program_field") not in criteria["programs"]:
        return "no", []
    if criteria.get("levels") and level not in criteria["levels"]:
        return "no", []
    if criteria.get("public_only") and school_info(user.community)["public"] is not True:
        return "no", []
    for key, answer in (("traits_any", "traits"), ("languages_any", "languages")):
        if criteria.get(key):
            if not p.get("more_done"):
                missing.append("more")
            elif not set(criteria[key]) & set(p.get(answer) or []):
                return "no", []
    employed = criteria.get("employed")
    if employed is not None:
        works = bool(set(p.get("traits") or []) & WORK_TRAITS)
        if p.get("employment"):
            has_job = True
        elif p.get("more_done") and not works:
            has_job = False
        else:
            has_job = None
        if has_job is None:
            missing.append("employment")
        elif has_job != employed:
            return "no", []
    for field, accepted in (criteria.get("sensitive") or {}).items():
        if field not in user.private:
            missing.append(f"private:{field}")
        elif user.private[field] not in accepted:
            return "no", []
    missing = list(dict.fromkeys(missing))
    return ("maybe", missing) if missing else ("eligible", [])


GROUP_ORDER = ["more", "employment", "enrollment", "household"]


def may_qualify(store: Store, user) -> dict:
    studies, groups = [], []
    for s in store.studies.values():
        if (s.status != "open" or s.hidden or s.owner_id == user.id or s.community != user.community
                or has_answered(store, s.id, user.id) or is_full(store, s)):
            continue
        status, missing = match(user, s.criteria)
        if status == "maybe":
            studies.append({"id": s.id, "title": s.title, "missing": missing})
            groups += missing
    ordered = [g for g in GROUP_ORDER if g in groups] + sorted({g for g in groups if g.startswith("private:")})
    return {"count": len(studies), "groups": ordered, "studies": studies}


def match_score(profile: dict | None, study: Study) -> int:
    interests = [i.lower() for i in (profile or {}).get("interests", [])]
    return interests.count(study.category.lower())


def answered_count(store: Store, study_id: str) -> int:
    return sum(1 for r in store.responses.values() if r.study_id == study_id and r.status != "rejected")


def has_answered(store: Store, study_id: str, user_id: str) -> bool:
    return any(r.study_id == study_id and r.user_id == user_id for r in store.responses.values())


def ph_today() -> date:
    return datetime.now(timezone(timedelta(hours=8))).date()  # Philippine time


def parse_deadline(value: str) -> date | None:
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        return None


def past_deadline(study: Study) -> bool:
    """Open through the whole deadline day, Philippine time."""
    d = parse_deadline(study.deadline)
    return d is not None and d < ph_today()


def is_full(store: Store, study: Study) -> bool:
    return answered_count(store, study.id) >= study.required_respondents


def rank_feed(store: Store, user) -> list[Study]:
    studies = [
        s for s in store.studies.values()
        if s.status == "open" and not s.hidden and s.owner_id != user.id and s.community == user.community
        and not has_answered(store, s.id, user.id)
        and not is_full(store, s)
        and not past_deadline(s)
        and match(user, s.criteria)[0] == "eligible"
    ]
    studies.sort(key=lambda s: s.deadline)
    studies.sort(key=lambda s: match_score(user.profile, s), reverse=True)
    return studies


def post_block(store: Store, study: Study, viewer_id: str) -> dict:
    owner = store.users.get(study.owner_id)
    return {
        "author": {"name": owner.name if owner else "Unknown",
                   "program": (owner.profile or {}).get("program", "") if owner else "",
                   "photo": owner.photo if owner else None},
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
        d.pop("stimuli")
        d["question_count"] = len(study.questions)
        d["stimulus_count"] = len(study.stimuli)
    d["est_minutes"] = max(1, math.ceil(estimated_seconds(study.questions) / 60))
    d["post"] = post_block(store, study, viewer_id)
    return d
