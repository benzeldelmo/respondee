"""Recognized universities: who can sign up, how they are named, and their campus catalog.

Static entries live here; universities an admin approves live in store.universities.
BatStateU's catalog comes from the team's starter dataset (10 Nov 2026), which is not an
officially verified admissions list: students can type a program that isn't listed."""
from datetime import date, datetime, timedelta, timezone

CABEIHM = "College of Accountancy, Business, Economics and International Hospitality Management"
CICS = "College of Informatics and Computing Sciences"
CTE = "College of Teacher Education"
CAS = "College of Arts and Sciences"
CIT = "College of Industrial Technology"
CE = "College of Engineering"
NAH = "College of Nursing and Allied Health"


def _bit(*majors: str) -> list[str]:
    return [f"Bachelor of Industrial Technology major in {m} Technology" for m in majors]


BUSINESS = ["BS Accountancy", "BS Management Accounting", "BS Business Administration",
            "BS Hospitality Management", "BS Tourism Management"]
COMPUTING = ["BS Computer Science", "BS Information Technology"]

BATSTATEU_CATALOG = [
    ("Pablo Borbon", [
        (CABEIHM, BUSINESS),
        (CAS, ["BS Biology", "BS Psychology", "BA Communication"]),
        (CTE, ["Bachelor of Elementary Education", "Bachelor of Secondary Education"]),
        (NAH, ["BS Nursing", "BS Nutrition and Dietetics"]),
        ("College of Law", ["Juris Doctor"]),
        ("College of Criminal Justice Education", ["BS Criminology"]),
        ("College of Medicine", ["Doctor of Medicine"]),
    ]),
    ("Alangilan", [
        (CE, ["BS Civil Engineering", "BS Mechanical Engineering", "BS Electrical Engineering",
              "BS Electronics Engineering", "BS Chemical Engineering", "BS Industrial Engineering",
              "BS Computer Engineering"]),
        ("College of Architecture, Fine Arts and Design", ["BS Architecture", "Bachelor of Fine Arts", "BS Interior Design"]),
        (CICS, COMPUTING),
    ]),
    ("ARASOF-Nasugbu", [
        ("College of Fisheries and Aquatic Sciences", ["BS Fisheries and Aquatic Sciences"]),
        (CICS, COMPUTING),
        (CAS, ["BS Psychology", "BA Communication"]),
        (CABEIHM, BUSINESS),
        (CE, ["BS Computer Engineering"]),
        (NAH, ["BS Nursing"]),
        (CTE, ["Bachelor of Elementary Education"]),
    ]),
    ("JPLPC-Malvar", [
        (CIT, _bit("Automotive", "Computer", "Civil", "Drafting", "Electrical", "Electronics", "Food",
                   "Mechanical", "Mechatronics")),
        (CE, ["BS Mechatronics Engineering"]),
        (CICS, COMPUTING),
        (CTE, ["Bachelor of Elementary Education", "Bachelor of Physical Education", "Bachelor of Secondary Education"]),
        (CAS, ["BS Criminology", "BS Psychology"]),
        (CABEIHM, ["BS Hospitality Management", "BS Business Administration", "BS Management Accounting"]),
    ]),
    ("Lipa", [
        (CICS, ["BS Information Technology"]),
        (CAS, ["BA Communication", "BS Psychology"]),
        (CIT, _bit("Computer", "Electrical", "Electronics", "Instrumentation and Control")),
        (CTE, ["Bachelor of Secondary Education"]),
    ]),
    ("Balayan", [
        (CICS, ["BS Information Technology"]),
        (CIT, _bit("Automotive", "Civil", "Computer", "Drafting", "Electrical")),
        (CTE, ["BS Industrial Education major in Industrial Arts"]),
        (CABEIHM, ["BS Hospitality Management"]),
    ]),
    ("Lobo", [
        ("College of Agriculture and Forestry", ["BS Agriculture", "BS Forestry"]),
    ]),
    ("Mabini", [
        (CICS, ["BS Information Technology"]),
    ]),
    ("Lemery", [
        (CICS, ["BS Computer Science"]),
        (CABEIHM, ["BS Accountancy", "BS Management Accounting", "BS Business Administration major in Financial Management",
                   "BS Business Administration major in Marketing Management"]),
        (CTE, ["BS Industrial Education major in Industrial Arts"]),
        (CIT, _bit("Computer", "Electronics", "Electrical")),
    ]),
    ("Rosario", [
        (CABEIHM, ["BS Business Administration major in Financial Management",
                   "BS Business Administration major in Marketing Management",
                   "BS Business Administration major in Human Resource Management", "BS Management Accounting"]),
        (CTE, ["Bachelor of Technical-Vocational Teacher Education"]),
    ]),
    ("San Juan", [
        (CABEIHM, ["BS Business Administration"]),
        (CTE, ["Bachelor of Elementary Education", "Bachelor of Secondary Education"]),
    ]),
]

STATIC = {
    "batstate-u.edu.ph": {
        "name": "Batangas State University – The National Engineering University",
        "short": "BatStateU",
        "logo": "/logos/batstateu.png",  # DEMO ONLY: the seal is BatStateU's mark; get written permission before any public launch
        "public": True,
        "catalog": [{"name": campus, "colleges": [{"name": c, "programs": list(p)} for c, p in colleges]}
                    for campus, colleges in BATSTATEU_CATALOG],
    },
    "up.edu.ph": {"name": "University of the Philippines", "short": "UP", "logo": None, "public": True, "catalog": []},
}


_active_store = None


def bind(store) -> None:
    """Point lookups at the running app's store (admin-approved universities live there)."""
    global _active_store
    _active_store = store


def find(store, community: str | None) -> dict | None:
    """The registry entry for a community domain, or None if the university isn't recognized."""
    if not community:
        return None
    if community in STATIC:
        return STATIC[community]
    store = store if store is not None else _active_store
    return store.universities.get(community) if store is not None else None


TIERS = ("pilot", "campus", "university", "system")


def license_of(store, domain: str) -> dict | None:
    """The university's institutional license with an `active` flag, or None when it has none."""
    store = store if store is not None else _active_store
    lic = store.licenses.get(domain) if store is not None else None
    if not lic:
        return None
    today = datetime.now(timezone(timedelta(hours=8))).date()  # Philippine time
    return {**lic, "active": date.fromisoformat(lic["until"]) >= today}


def catalog(store, community: str) -> list[dict]:
    entry = find(store, community)
    return entry["catalog"] if entry else []
