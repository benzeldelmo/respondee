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

from typing import Literal  # noqa: E402

from pydantic import BaseModel, Field, field_validator  # noqa: E402

from .communities import school_info  # noqa: E402


class Step1(BaseModel):
    age: int = Field(ge=16, le=80)
    sex: Literal["F", "M", "X"]
    city: str = Field(min_length=1, max_length=80)
    province: str = Field(min_length=1, max_length=80)
    region: str = Field(min_length=1, max_length=80)
    program: str = Field(min_length=1, max_length=120)
    program_field: str
    year_level: int = Field(ge=1, le=6)

    @field_validator("program_field")
    @classmethod
    def _field(cls, v):
        if v not in FIELDS:
            raise ValueError("unknown field of study")
        return v


class Step2(BaseModel):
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
