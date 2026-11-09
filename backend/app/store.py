import itertools
import secrets
from dataclasses import dataclass, field
from typing import Literal


@dataclass
class User:
    id: str
    email: str
    name: str
    balance: int = 0
    community: str = ""
    profile: dict | None = None  # see profile.py: Step1 + Step2 + Extra keys
    private: dict = field(default_factory=dict)  # sensitive answers; never sent to researchers


@dataclass
class Question:
    id: str
    type: Literal["mc", "likert", "text"]
    text: str
    options: list[str] = field(default_factory=list)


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


@dataclass
class Comment:
    id: str
    study_id: str
    user_id: str
    text: str
    created_at: float


@dataclass
class ContactMessage:
    id: str
    name: str
    email: str
    topic: str
    message: str
    created_at: float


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
        self.sessions: dict[str, str] = {}  # token -> user id
        self.contacts: dict[str, ContactMessage] = {}
        self._ids = itertools.count(1)

    def new_id(self, prefix: str) -> str:
        return f"{prefix}{next(self._ids)}"
