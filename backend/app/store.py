import itertools
import secrets
import time
from dataclasses import dataclass, field
from typing import Literal


DEFAULT_SETTINGS = {"theme": "system", "celebrations": True, "reduce_motion": False}


@dataclass
class User:
    id: str
    email: str
    name: str
    balance: int = 0
    community: str = ""
    profile: dict | None = None  # see profile.py: Step1 + Step2 + Extra keys
    private: dict = field(default_factory=dict)  # sensitive answers; never sent to researchers
    photo: str | None = None  # data URL, validated in main.set_photo
    bio: str = ""
    settings: dict = field(default_factory=lambda: dict(DEFAULT_SETTINGS))
    suspended: bool = False
    password_hash: str | None = None  # scrypt hash; see passwords.py. None for Google-only accounts
    email_verified: bool = False  # confirmed the school email by sign-up code or Google; demo sign-in never does


@dataclass
class Question:
    id: str
    type: str  # one of questions.TYPES
    text: str
    options: list[str] = field(default_factory=list)  # choices, or grid columns
    description: str = ""
    required: bool = True
    rows: list[str] = field(default_factory=list)  # grid rows
    scale_min: int = 1
    scale_max: int = 5
    min_label: str = ""
    max_label: str = ""
    allow_other: bool = False  # multiple choice: let respondents type their own answer


@dataclass
class Study:
    id: str
    owner_id: str
    title: str
    abstract: str
    category: str
    deadline: str
    required_respondents: int
    budget: int
    reward: int
    held: int
    eligibility_text: str
    criteria: dict
    questions: list[Question]
    caption: str = ""
    created_at: float = 0.0
    hearts: set[str] = field(default_factory=set)
    community: str = ""
    invite_token: str = field(default_factory=lambda: secrets.token_urlsafe(9))
    status: Literal["open", "closed"] = "open"
    insight: str | None = None  # last AI interpretation, kept for exports
    hidden: bool = False  # hidden from feeds by an admin; the owner still sees it
    stimuli: list[dict] = field(default_factory=list)  # {id, kind: photo|model, name, data_url}; see stimuli.py


@dataclass
class Response:
    id: str
    study_id: str
    user_id: str
    answers: dict
    duration_seconds: float
    flags: list[str]
    status: Literal["valid", "flagged", "approved", "rejected"]
    sample: bool = False
    submitted_at: float = field(default_factory=time.time)
    consented_at: float | None = None  # when the respondent agreed to the consent summary (None on seeded samples)
    respondent_name: str | None = None  # only when the respondent chose to show their name; anonymous otherwise
    verified: bool = False  # respondent had confirmed their school email when they answered; kept after account deletion
    ai_ok: bool = False  # respondent agreed that their written answers, masked, may go to the AI summary


@dataclass
class Comment:
    id: str
    study_id: str
    user_id: str
    text: str
    created_at: float


@dataclass
class UniversityRequest:
    id: str
    email: str
    domain: str
    university_name: str
    note: str
    status: Literal["pending", "approved", "rejected"]
    created_at: float
    reason: str = ""


@dataclass
class ContactMessage:
    id: str
    name: str
    email: str
    topic: str
    message: str
    created_at: float
    resolved: bool = False


@dataclass
class Report:
    id: str
    reporter_id: str
    kind: Literal["study", "comment"]
    target_id: str
    reason: Literal["spam", "inappropriate", "misleading", "other"]
    note: str
    status: Literal["open", "dismissed", "actioned"]
    created_at: float


@dataclass
class AuditEntry:
    admin_id: str
    action: str
    target: str
    reason: str
    at: float


@dataclass
class Txn:
    user_id: str
    amount: int  # signed
    kind: str  # welcome, profile, hold, reward, ai, refund
    note: str


class Store:
    def __init__(self):
        self.users: dict[str, User] = {}
        self.studies: dict[str, Study] = {}
        self.responses: dict[str, Response] = {}
        self.comments: dict[str, Comment] = {}
        self.txns: list[Txn] = []
        self.starts: dict[tuple[str, str], float] = {}
        self.consents: dict[tuple[str, str], float] = {}  # (study id, user id) -> when they agreed to take part
        self.share_name: dict[tuple[str, str], bool] = {}  # (study id, user id) -> chose to show their name
        self.ai_ok: dict[tuple[str, str], bool] = {}  # (study id, user id) -> agreed to AI reading their written answers
        self.pending_signups: dict[str, dict] = {}  # email -> {name, password_hash, code, expires_at, tries}
        self.login_fails: dict[str, list[float]] = {}  # email -> times of recent failed log-ins
        self.ad_starts: dict[tuple[str, str], float] = {}  # (ad id, user id) -> start time
        self.ad_claims: set[tuple[str, str, int]] = set()  # (user id, ad id, day)
        self.sessions: dict[str, str] = {}  # token -> user id
        self.reset_tokens: dict[str, dict] = {}  # reset token -> {user_id, expires_at, used}; see passwords.py
        self.contacts: dict[str, ContactMessage] = {}
        self.licenses: dict[str, dict] = {}  # domain -> {tier, until (ISO date)}; see universities.license_of
        self.universities: dict[str, dict] = {}  # admin-approved, same shape as universities.STATIC entries
        self.uni_requests: dict[str, UniversityRequest] = {}
        self.reports: dict[str, Report] = {}
        self.audit: list[AuditEntry] = []
        self.ads: dict[str, dict] = {}  # sponsor ads: id, sponsor, title, body, active
        self._ids = itertools.count(1)

    def new_id(self, prefix: str) -> str:
        return f"{prefix}{next(self._ids)}"
