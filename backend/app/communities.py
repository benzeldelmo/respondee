"""University communities: a user's school is the domain of their email."""
import re

from . import universities

SUFFIXES = (".edu.ph", ".edu")
_LABEL = re.compile(r"^[a-z0-9-]+$")
NOT_UNIVERSITY = "Use your university email (ending in .edu or .edu.ph)."
NOT_RECOGNIZED = "Your university isn't on Respondee yet. Send a request and we'll let you know."


def community_of(email: str) -> str | None:
    email = email.strip().lower()
    if email.count("@") != 1:
        return None
    local, domain = email.split("@")
    if not local:
        return None
    for suffix in SUFFIXES:
        if domain.endswith(suffix):
            labels = domain[: -len(suffix)].split(".")
            school = labels[-1]
            if school and _LABEL.match(school) and all(labels):
                return school + suffix
            return None
    return None


def school_info(community: str) -> dict:
    entry = universities.find(None, community)
    if not entry:
        return {"domain": community, "name": community, "short": community, "full_name": community, "logo": None,
                "public": None, "official": False}
    lic = universities.license_of(None, community)
    return {"domain": community, "name": entry["short"], "short": entry["short"], "full_name": entry["name"],
            "logo": entry["logo"], "public": entry["public"], "official": bool(lic and lic["active"])}


def signup_error(email: str) -> tuple[int, str] | None:
    """(status, message) when this email can't join, or None."""
    community = community_of(email)
    if not community:
        return 400, NOT_UNIVERSITY
    if not universities.find(None, community):
        return 403, NOT_RECOGNIZED
    return None
