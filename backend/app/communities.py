"""University communities: a user's school is the domain of their email."""
import os
import re

SUFFIXES = (".edu.ph", ".edu")
KNOWN = {
    "batstate-u.edu.ph": ("BatStateU", True),
    "up.edu.ph": ("UP", True),
}
_LABEL = re.compile(r"^[a-z0-9-]+$")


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
    name, public = KNOWN.get(community, (community, None))
    return {"domain": community, "name": name, "public": public}


def open_schools() -> set[str]:
    raw = os.environ.get("RESPONDEE_OPEN_SCHOOLS", "batstate-u.edu.ph")
    return {d.strip().lower() for d in raw.split(",") if d.strip()}


def signup_error(email: str) -> str | None:
    """Why this email can't join, or None."""
    community = community_of(email)
    if not community:
        return "Use your university email (ending in .edu or .edu.ph)."
    if community not in open_schools():
        return "Respondee is open to BatStateU students for now. More universities are coming soon."
    return None
