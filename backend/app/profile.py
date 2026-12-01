"""Student profile vocabulary and rules."""

FIELDS = [
    "Information Technology", "Computer Science", "Engineering", "Education", "Business and Management",
    "Health Sciences", "Psychology", "Social Sciences", "Communication and Media", "Natural Sciences",
    "Arts and Humanities", "Agriculture", "Others",
]

TRAITS = [
    "Full-time student", "Part-time student", "Working student", "Freelancer", "Entrepreneur", "Athlete",
    "Student leader", "Org officer", "Scholar", "Student researcher", "Living independently", "Student parent",
    "First-generation college student",
]
WORK_TRAITS = {"Working student", "Freelancer", "Entrepreneur"}
LANGUAGES = ["Filipino", "English", "Other regional language"]
YEAR_TAGS = {1: "1st year", 2: "2nd year", 3: "3rd year", 4: "4th year", 5: "5th year+", 6: "Graduate"}

from datetime import date  # noqa: E402
from typing import Literal  # noqa: E402

from pydantic import BaseModel, Field, field_validator, model_validator  # noqa: E402

from .communities import school_info  # noqa: E402


MIN_AGE, MAX_AGE = 18, 80  # university students only


def age_on(birth: date, today: date) -> int:
    return today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))


# First match wins; order matters ("Industrial Technology" before "Technology", "Education" before others).
_FIELD_KEYWORDS = [
    ("Industrial Technology", "Engineering"), ("Information Technology", "Information Technology"),
    ("Computer Science", "Computer Science"), ("Engineering", "Engineering"), ("Education", "Education"),
    ("Teacher", "Education"), ("Accountancy", "Business and Management"), ("Accounting", "Business and Management"),
    ("Business", "Business and Management"), ("Hospitality", "Business and Management"),
    ("Tourism", "Business and Management"), ("Management", "Business and Management"),
    ("Nursing", "Health Sciences"), ("Nutrition", "Health Sciences"), ("Medicine", "Health Sciences"),
    ("Psychology", "Psychology"), ("Criminology", "Social Sciences"), ("Juris Doctor", "Social Sciences"),
    ("Communication", "Communication and Media"), ("Biology", "Natural Sciences"), ("Fisheries", "Natural Sciences"),
    ("Architecture", "Arts and Humanities"), ("Fine Arts", "Arts and Humanities"), ("Interior Design", "Arts and Humanities"),
    ("Agriculture", "Agriculture"), ("Forestry", "Agriculture"),
]


def program_field_for(program: str) -> str:
    """The field of study (one of FIELDS) a program belongs to, for matching."""
    for word, field in _FIELD_KEYWORDS:
        if word.lower() in program.lower():
            return field
    return "Others"


class Step1(BaseModel):
    """Background questions, general to specific: who you are, then university → campus → college → program → year."""
    name: str | None = Field(None, min_length=1, max_length=80)
    birth_date: date
    sex: Literal["F", "M", "X"]
    campus: str = Field(min_length=1, max_length=80)
    college: str = Field(min_length=1, max_length=120)
    program: str = Field(min_length=1, max_length=120)
    program_other: bool = False
    year_level: int = Field(ge=1, le=6)

    @field_validator("birth_date")
    @classmethod
    def _birth(cls, v):
        today = date.today()
        if v > today:
            raise ValueError("birthday can't be in the future")
        age = age_on(v, today)
        if age < MIN_AGE or age > MAX_AGE:
            raise ValueError(f"you need to be {MIN_AGE} to {MAX_AGE} years old")
        return v

    def stored(self) -> dict:
        """What goes in user.profile: no name, plus computed age and field of study."""
        d = self.model_dump(exclude={"name"})
        return {**d, "birth_date": self.birth_date.isoformat(), "age": age_on(self.birth_date, date.today()),
                "program": self.program.strip(), "program_field": program_field_for(self.program)}


def catalog_error(catalog: list[dict], body: Step1) -> str | None:
    """Why the campus/college/program path doesn't fit the university's catalog, or None. No catalog: anything goes."""
    if not catalog:
        return None
    campus = next((c for c in catalog if c["name"] == body.campus), None)
    if not campus:
        return "Choose your campus from the list"
    college = next((c for c in campus["colleges"] if c["name"] == body.college), None)
    if not college:
        return "Choose your college from the list for your campus"
    if body.program not in college["programs"] and not body.program_other:
        return "That program isn't listed for your college. Choose \"My program isn't listed\" to type it."
    return None


class Step2(BaseModel):
    city: str | None = Field(None, max_length=80)
    province: str | None = Field(None, max_length=80)
    region: str | None = Field(None, max_length=80)
    traits: list[str] = []
    interests: list[str] = []
    languages: list[str] = []
    answered_before: bool | None = None
    conducted_before: bool | None = None

    @field_validator("traits")
    @classmethod
    def _traits(cls, v):
        if any(t not in TRAITS for t in v):
            raise ValueError("unknown trait")
        return v

    @field_validator("interests")
    @classmethod
    def _interests(cls, v):
        if any(t not in FIELDS for t in v):
            raise ValueError("unknown interest")
        return v

    @field_validator("languages")
    @classmethod
    def _langs(cls, v):
        if any(t not in LANGUAGES for t in v):
            raise ValueError("unknown language")
        return v

    @model_validator(mode="after")
    def _matching_answers(self):
        """Matching needs these; only the home city is optional."""
        for k, label in (("traits", "what describes you"), ("interests", "a research topic"), ("languages", "a language")):
            if not getattr(self, k):
                raise ValueError(f"Pick at least one: {label}")
        if self.answered_before is None or self.conducted_before is None:
            raise ValueError("Answer both research experience questions")
        return self


class Employment(BaseModel):
    type: Literal["Full-time", "Part-time", "Freelance", "Self-employed"]
    industry: Literal["IT", "Education", "Healthcare", "Business", "Government", "Engineering", "Others"]
    support: Literal["Parents", "Scholarship", "Personal income", "Government assistance", "Combination", "Others"]


class Extra(BaseModel):
    employment: Employment | None = None
    enrollment: Literal["Regular", "Irregular", "Part-time", "On leave"] | None = None
    household: Literal["Parents", "Relatives", "Friends", "Alone", "Dormitory", "Partner or spouse"] | None = None


def age_group(age: int) -> str:
    if age < 18:
        return "Under 18"
    if age <= 24:
        return "18–24"
    if age <= 34:
        return "25–34"
    return "35+"


def derived(profile: dict, community: str) -> dict:
    return {
        "level": "Graduate" if profile.get("year_level") == 6 else "Undergraduate",
        "age_group": age_group(profile["age"]),
        "public": school_info(community)["public"],
    }


def tags(profile: dict, community: str) -> list[str]:
    d = derived(profile, community)
    out = [d["age_group"], d["level"]]
    year = YEAR_TAGS.get(profile.get("year_level"))
    if year and year not in out:
        out.append(year)
    if profile.get("program_field"):
        out.append(f"{profile['program_field']} student")
    out += profile.get("traits") or []
    if profile.get("employment"):
        out.append("Employed")
    return out


SENSITIVE = {
    "civil_status": ["Single", "Married", "Widowed", "Separated"],
    "pwd": ["Yes", "No"],
    "indigenous": ["Yes", "No"],
    "supports_others": ["Yes", "No"],
}
LEVELS = ["Undergraduate", "Graduate"]
