import base64
import csv
import hmac
import io
import re
import os
import secrets
import time
from dataclasses import asdict
from datetime import datetime, timedelta, timezone
from typing import Literal

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import Response as RawResponse
from starlette.concurrency import run_in_threadpool
import asyncio
from pydantic import BaseModel, Field, field_validator

from . import admin, ads, ai, ai_demo, analysis, mailer, passwords, persistence, questions as qtypes, universities, auth, communities, matching, profile as prof, quality, stimuli, tokens
from .store import Comment, ContactMessage, Report, UniversityRequest, Question, Response, Store, Study, User

load_dotenv()



class EmailSignupIn(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(min_length=8, max_length=200)
    name: str = Field(min_length=1, max_length=80)


class VerifyIn(BaseModel):
    email: str = Field(max_length=200)
    code: str = Field(max_length=10)


class DeleteIn(BaseModel):
    confirm: bool = False


class LoginIn(BaseModel):
    email: str = Field(max_length=200)
    password: str = Field(max_length=200)


class ForgotIn(BaseModel):
    email: str = Field(max_length=200)


class ResetIn(BaseModel):
    token: str = Field(max_length=100)
    password: str = Field(min_length=8, max_length=200)


class SignupIn(BaseModel):
    email: str
    name: str = Field(min_length=1, max_length=80)


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
    topic: Literal["General", "University pilot", "Research help", "Report a problem", "Privacy request"]
    message: str = Field(min_length=10, max_length=2000)


class LookupIn(BaseModel):
    email: str = Field(max_length=200)


class UniRequestIn(BaseModel):
    email: str = Field(max_length=200)
    university_name: str = Field(min_length=2, max_length=160)
    note: str = Field("", max_length=500)


class ReportIn(BaseModel):
    kind: Literal["study", "comment"]
    target_id: str = Field(min_length=1, max_length=40)
    reason: Literal["spam", "inappropriate", "misleading", "other"]
    note: str = Field("", max_length=500)


class SettingsIn(BaseModel):
    theme: Literal["system", "light", "dark"] | None = None
    celebrations: bool | None = None
    reduce_motion: bool | None = None


class AccountIn(BaseModel):
    name: str | None = Field(None, max_length=80)
    bio: str | None = Field(None, max_length=160)

    @field_validator("name")
    @classmethod
    def name_not_blank(cls, v):
        if v is not None and not v.strip():
            raise ValueError("Name can't be empty")
        return v.strip() if v else v


class PhotoIn(BaseModel):
    data_url: str = Field(max_length=700_000)


PHOTO_RE = re.compile(r"^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$")
PHOTO_MAX = 400_000  # bytes after decoding; the app resizes to 256 px before upload
MAGIC = {"png": lambda b: b.startswith(b"\x89PNG"), "jpeg": lambda b: b.startswith(b"\xff\xd8"),
         "webp": lambda b: b[:4] == b"RIFF" and b[8:12] == b"WEBP"}
PH = timezone(timedelta(hours=8))


def csv_cell(v) -> str:
    """Text a spreadsheet won't run as a formula."""
    s = "" if v is None else str(v)
    return "'" + s if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s


class GoogleIn(BaseModel):
    credential: str = Field(min_length=1)


class TextIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class QuestionIn(BaseModel):
    type: Literal["text", "paragraph", "mc", "checkbox", "dropdown", "likert", "scale", "rating",
                  "mc_grid", "checkbox_grid", "date", "time"]
    text: str = Field(min_length=1, max_length=300)
    description: str = Field("", max_length=500)
    required: bool = True
    options: list[str] = Field([], max_length=30)
    rows: list[str] = Field([], max_length=20)
    scale_min: int = 1
    scale_max: int = 5
    min_label: str = Field("", max_length=40)
    max_label: str = Field("", max_length=40)
    allow_other: bool = False

    def to_question(self, qid: str) -> Question:
        clean = lambda xs: list(dict.fromkeys(x.strip()[:120] for x in xs if x.strip()))  # noqa: E731
        t = self.type
        return Question(
            id=qid, type=t, text=self.text.strip(), description=self.description.strip(), required=self.required,
            options=clean(self.options) if t in qtypes.CHOICE + qtypes.GRID else [],
            rows=clean(self.rows) if t in qtypes.GRID else [],
            scale_min=self.scale_min if t == "scale" else 1, scale_max=self.scale_max if t == "scale" else 5,
            min_label=self.min_label.strip() if t == "scale" else "", max_label=self.max_label.strip() if t == "scale" else "",
            allow_other=self.allow_other if t == "mc" else False,
        )


class CriteriaIn(BaseModel):
    courses: list[str] = []
    year_levels: list[int] = []
    age_min: int | None = None
    age_max: int | None = None
    sex: list[str] = []
    programs: list[str] = []
    levels: list[str] = []
    traits_any: list[str] = []
    employed: bool | None = None
    languages_any: list[str] = []
    public_only: bool | None = None
    sensitive: dict[str, list[str]] = {}


class PrivateIn(BaseModel):
    field: Literal["civil_status", "pwd", "indigenous", "supports_others"]
    value: str
    study_id: str
    consent: bool


class StimulusIn(BaseModel):
    kind: Literal["photo", "model"]
    name: str = Field(min_length=1, max_length=120)
    data_url: str = Field(max_length=7_000_000)


class StudyIn(BaseModel):
    title: str = Field(min_length=1, max_length=150)
    abstract: str = Field(min_length=1, max_length=3000)
    category: str = Field(min_length=1)
    deadline: str
    required_respondents: int = Field(ge=1, le=1000)
    budget: int = Field(ge=1)
    eligibility_text: str = ""
    criteria: CriteriaIn = CriteriaIn()
    caption: str = Field(default="", max_length=500)
    questions: list[QuestionIn] = Field(min_length=1, max_length=50)
    stimuli: list[StimulusIn] = Field([], max_length=6)


class StartIn(BaseModel):
    consent: bool = False
    share_name: bool = False  # anonymous unless the respondent opts in
    ai_ok: bool = False  # written answers reach the AI summary only if the respondent opts in


class AnswersIn(BaseModel):
    answers: dict[str, int | str | list[str] | dict[str, str | list[str]] | None]


class CommentIn(BaseModel):
    text: str


INSIGHT_COST = 3
CODE_TTL, CODE_TRIES = 15 * 60, 5  # sign-up code: valid 15 minutes, 5 guesses
LOGIN_TRIES, LOGIN_WINDOW = 5, 15 * 60  # failed log-ins per email before a 15-minute wait


def show_codes() -> bool:
    """Demo only: put sign-up codes and reset links on screen instead of emailing them."""
    return os.environ.get("RESPONDEE_DEV_AUTH") == "1"


def public_url(request: Request) -> str:
    return (os.environ.get("RESPONDEE_PUBLIC_URL") or str(request.base_url)).rstrip("/")
AI_DOWN = "AI service unavailable, enter criteria manually"


def live_ai() -> bool:
    """Real Gemini calls only when RESPONDEE_LIVE_AI=1; the demo returns fixed output."""
    return os.environ.get("RESPONDEE_LIVE_AI") == "1"


def user_out(u: User) -> dict:
    school = communities.school_info(u.community)
    out = {"id": u.id, "email": u.email, "name": u.name, "balance": u.balance, "profile": u.profile,
           "community": u.community, "community_name": school["name"], "derived": None, "tags": [],
           "private_fields": sorted(u.private), "photo": u.photo, "bio": u.bio, "settings": u.settings,
           "university": {"name": school["full_name"], "short": school["short"], "logo": school["logo"], "official": school["official"]},
           "is_admin": auth.is_admin(u)}
    if u.profile:
        out["derived"] = prof.derived(u.profile, u.community)
        out["tags"] = prof.tags(u.profile, u.community)
    return out


def create_app(seed: bool = True) -> FastAPI:
    app = FastAPI(title="Respondee demo")
    app.state.store = store = Store()
    universities.bind(store)
    ads.seed(store)

    def current_user(request: Request) -> User:
        header = request.headers.get("Authorization", "")
        uid = store.sessions.get(header[7:]) if header.startswith("Bearer ") else None
        if uid is None and auth.dev_auth_enabled():
            uid = request.headers.get("X-User-Id", "")
        user = store.users.get(uid or "")
        if not user:
            raise HTTPException(401, "Sign in first")
        if user.suspended:
            raise HTTPException(403, "Your account is suspended. Contact support if you think this is a mistake.")
        return user

    def start_session(user: User) -> dict:
        token = auth.new_session_token()
        store.sessions[token] = user.id
        return {"token": token, "user": user_out(user)}

    def find_or_create(email: str, name: str) -> User:
        existing = next((u for u in store.users.values() if u.email == email), None)
        if existing:
            return existing
        user = User(id=store.new_id("u"), email=email, name=name.strip() or email.split("@")[0],
                    community=communities.community_of(email))
        store.users[user.id] = user
        return user

    @app.get("/api/auth/config")
    def auth_config():
        return {"google_client_id": auth.google_client_id(), "dev_auth": auth.dev_auth_enabled()}

    @app.post("/api/auth/google")
    def google_login(body: GoogleIn):
        try:
            claims = auth.verify_google(body.credential)
        except ValueError:
            raise HTTPException(401, "Google sign-in failed. Try again.")
        email = str(claims.get("email", "")).strip().lower()
        if not claims.get("email_verified"):
            raise HTTPException(400, "Your Google account email isn't verified.")
        err = communities.signup_error(email)
        if err:
            raise HTTPException(*err)
        user = find_or_create(email, str(claims.get("name", "")))
        user.email_verified = True
        return start_session(user)

    @app.post("/api/auth/signup")
    def email_signup(body: EmailSignupIn):
        email = body.email.strip().lower()
        err = communities.signup_error(email)
        if err:
            raise HTTPException(*err)
        if any(u.email == email for u in store.users.values()):
            # a Google-only account must not get a password from anyone who only types its address
            raise HTTPException(409, "An account with this email already exists. Log in instead.")
        if not mailer.configured() and not show_codes():
            # shortcut: no mail server, so the account opens at once, unverified; set RESPONDEE_SMTP_HOST to bring codes back
            user = User(id=store.new_id("u"), email=email, name=body.name.strip(), community=communities.community_of(email),
                        password_hash=passwords.hash_password(body.password), email_verified=False)
            store.users[user.id] = user
            return start_session(user)
        # the account exists only after the code sent to this address comes back: proves the person owns it
        code = f"{secrets.randbelow(10**6):06d}"
        store.pending_signups[email] = {"name": body.name.strip(), "password_hash": passwords.hash_password(body.password),
                                        "code": code, "expires_at": time.time() + CODE_TTL, "tries": 0}
        out = {"verify": True, "email": email}
        if mailer.configured():
            sent = mailer.send(email, "Your Respondee sign-up code",
                               f"Your Respondee code is {code}. It expires in 15 minutes.\n\n"
                               "If you didn't sign up for Respondee, ignore this email.")
            if not sent:
                store.pending_signups.pop(email, None)
                raise HTTPException(502, "We couldn't send the code. Try again in a minute.")
            store.pending_signups[email]["mailed"] = True  # only a code that reached the inbox proves ownership
        if show_codes():
            out["dev_code"] = code
        return out

    @app.post("/api/auth/verify")
    def verify_email(body: VerifyIn):
        email = body.email.strip().lower()
        pending = store.pending_signups.get(email)
        if not pending or pending["expires_at"] < time.time() or pending["tries"] >= CODE_TRIES:
            store.pending_signups.pop(email, None)
            raise HTTPException(400, "That code has expired. Sign up again to get a new one.")
        if not hmac.compare_digest(pending["code"], body.code.strip()):
            pending["tries"] += 1
            raise HTTPException(400, "That code isn't right. Check your email and try again.")
        del store.pending_signups[email]
        if any(u.email == email for u in store.users.values()):
            raise HTTPException(409, "An account with this email already exists. Log in instead.")
        user = User(id=store.new_id("u"), email=email, name=pending["name"],
                    community=communities.community_of(email), password_hash=pending["password_hash"],
                    email_verified=pending.get("mailed", False))  # demo codes shown on screen prove nothing
        store.users[user.id] = user
        return start_session(user)

    def recent_fails(email: str) -> list[float]:
        now = time.time()
        fails = [t for t in store.login_fails.get(email, []) if now - t < LOGIN_WINDOW]
        store.login_fails[email] = fails
        return fails

    @app.post("/api/auth/login")
    def email_login(body: LoginIn):
        email = body.email.strip().lower()
        if len(recent_fails(email)) >= LOGIN_TRIES:
            raise HTTPException(429, "Too many tries. Wait 15 minutes, or reset your password.")
        user = next((u for u in store.users.values() if u.email == email), None)
        if not user or not passwords.check_password(body.password, user.password_hash):
            store.login_fails[email].append(time.time())
            raise HTTPException(401, "Email or password is incorrect")
        store.login_fails.pop(email, None)
        if user.suspended:
            raise HTTPException(403, "Your account is suspended. Contact support if you think this is a mistake.")
        return start_session(user)

    @app.post("/api/auth/forgot")
    def forgot(body: ForgotIn, request: Request):
        """Same answer whether or not the account exists. Emailed when SMTP is set; demo shows it on screen."""
        email = body.email.strip().lower()
        user = next((u for u in store.users.values() if u.email == email and u.password_hash), None)
        out = {"ok": True, "message": "If that account exists, a reset link is on its way."}
        if user:
            token = passwords.new_reset_token(store, user.id, time.time())
            link = f"/#/reset?token={token}"
            if mailer.configured():
                mailer.send(email, "Reset your Respondee password",
                            f"Open this link within 30 minutes to choose a new password:\n{public_url(request)}{link}\n\n"
                            "If you didn't ask for this, ignore this email. Your password stays the same.")
            if show_codes():
                out["reset_link"] = link
        return out

    @app.post("/api/auth/reset")
    def reset(body: ResetIn):
        user_id = passwords.use_reset_token(store, body.token, time.time())
        user = store.users.get(user_id) if user_id else None
        if not user:
            raise HTTPException(400, "That reset link is invalid or expired")
        if user.suspended:
            raise HTTPException(403, "Your account is suspended. Contact support if you think this is a mistake.")
        user.password_hash = passwords.hash_password(body.password)
        for tok, uid in list(store.sessions.items()):
            if uid == user.id:
                del store.sessions[tok]
        return start_session(user)

    @app.get("/api/public/invites/{token}")
    def public_invite(token: str):
        study = next((s for s in store.studies.values() if s.invite_token == token), None)
        if not study or study.hidden:
            raise HTTPException(404, "This invite link isn't valid.")
        owner = store.users.get(study.owner_id)
        answered = matching.answered_count(store, study.id)
        return {
            "id": study.id, "token": study.invite_token, "title": study.title, "abstract": study.abstract,
            "category": study.category, "deadline": study.deadline, "reward": study.reward,
            "required_respondents": study.required_respondents, "answered_count": answered,
            "est_minutes": matching.study_out(store, study, "")["est_minutes"], "criteria": study.criteria,
            "status": study.status, "full": answered >= study.required_respondents,
            "community": study.community, "community_name": communities.school_info(study.community)["name"],
            "author": {"name": owner.name if owner else "Unknown",
                       "program": (owner.profile or {}).get("program", "") if owner else "",
                       "photo": owner.photo if owner else None},
            "caption": study.caption,
        }

    @app.post("/api/contact")
    def contact(body: ContactIn):
        msg = ContactMessage(id=store.new_id("m"), name=body.name.strip(), email=body.email.strip(),
                             topic=body.topic, message=body.message.strip(), created_at=time.time())
        store.contacts[msg.id] = msg
        return {"ok": True}

    @app.post("/api/auth/logout")
    def logout(request: Request, user: User = Depends(current_user)):
        header = request.headers.get("Authorization", "")
        store.sessions.pop(header[7:], None)
        return {"ok": True}

    @app.post("/api/universities/lookup")
    def lookup_university(body: LookupIn):
        community = communities.community_of(body.email)
        if not community:
            raise HTTPException(400, communities.NOT_UNIVERSITY)
        entry = universities.find(store, community)
        if not entry:
            return {"recognized": False, "domain": community, "name": None, "short": None, "logo": None}
        return {"recognized": True, "domain": community, "name": entry["name"], "short": entry["short"], "logo": entry["logo"],
                "official": communities.school_info(community)["official"]}

    @app.post("/api/university-requests")
    def request_university(body: UniRequestIn):
        email = body.email.strip().lower()
        community = communities.community_of(email)
        if not community:
            raise HTTPException(400, communities.NOT_UNIVERSITY)
        if universities.find(store, community):
            raise HTTPException(409, "Your university is already on Respondee. You can sign in.")
        if any(r.email == email and r.status == "pending" for r in store.uni_requests.values()):
            raise HTTPException(409, "You already sent a request. We'll let you know.")
        rid = store.new_id("ureq")
        store.uni_requests[rid] = UniversityRequest(rid, email, community, body.university_name.strip(), body.note.strip(), "pending", time.time())
        return {"ok": True}

    @app.post("/api/signup")
    def signup(body: SignupIn):
        if not auth.dev_auth_enabled():
            raise HTTPException(404, "Not found")
        email = body.email.strip().lower()
        err = communities.signup_error(email)
        if err:
            raise HTTPException(*err)
        existing = next((u for u in store.users.values() if u.email == email), None)
        if existing and existing.suspended:
            raise HTTPException(403, "Your account is suspended. Contact support if you think this is a mistake.")
        # demo mode has no passwords: same email = log back in
        session = start_session(find_or_create(email, body.name))
        return {**session["user"], "token": session["token"]}

    @app.get("/api/me")
    def me(user: User = Depends(current_user)):
        return user_out(user)

    @app.get("/api/me/catalog")
    def my_catalog(user: User = Depends(current_user)):
        """Campuses → colleges → programs for the caller's university (empty when we don't have its catalog)."""
        return {"university": user_out(user)["university"], "campuses": universities.catalog(store, user.community)}

    @app.put("/api/me/profile")
    def set_profile(body: prof.Step1, user: User = Depends(current_user)):
        err = prof.catalog_error(universities.catalog(store, user.community), body)
        if err:
            raise HTTPException(422, err)
        first = user.profile is None
        base = user.profile or {"traits": [], "interests": [], "languages": [], "answered_before": None,
                                "conducted_before": None, "more_done": False, "employment": None,
                                "enrollment": None, "household": None, "city": None, "province": None, "region": None}
        user.profile = {**base, **body.stored()}
        if body.name:
            user.name = body.name.strip()
        if first:
            amount = tokens.welcome_grant_amount(store)
            tokens.credit(store, user.id, amount, tokens.GRANT_KIND, f"Welcome gift for finishing your background ({amount} tokens)")
        return user_out(user)

    def need_profile(user: User) -> dict:
        if not user.profile:
            raise HTTPException(409, "Finish the first step of your profile first")
        return user.profile

    @app.put("/api/me/profile/more")
    def set_more(body: prof.Step2, user: User = Depends(current_user)):
        p = need_profile(user)
        user.profile = {**p, **body.model_dump(), "more_done": True}
        return user_out(user)

    @app.get("/api/me/may-qualify")
    def may_qualify(user: User = Depends(current_user)):
        return matching.may_qualify(store, user)

    @app.put("/api/me/private")
    def set_private(body: PrivateIn, user: User = Depends(current_user)):
        study = visible_study(body.study_id, user)
        if not body.consent:
            raise HTTPException(422, "Please confirm you agree to share this answer")
        if body.field not in (study.criteria.get("sensitive") or {}):
            raise HTTPException(422, "This questionnaire doesn't ask for that information")
        if body.value not in prof.SENSITIVE[body.field] + ["prefer_not"]:
            raise HTTPException(422, "Choose one of the listed answers")
        user.private[body.field] = body.value
        return user_out(user)

    @app.put("/api/me/profile/extra")
    def set_extra(body: prof.Extra, user: User = Depends(current_user)):
        p = need_profile(user)
        user.profile = {**p, **body.model_dump(exclude_unset=True, mode="json")}
        return user_out(user)

    @app.put("/api/me/settings")
    def set_settings(body: SettingsIn, user: User = Depends(current_user)):
        user.settings = {**user.settings, **body.model_dump(exclude_none=True)}
        return user_out(user)

    @app.put("/api/me/account")
    def set_account(body: AccountIn, user: User = Depends(current_user)):
        if body.name is not None:
            user.name = body.name
        if body.bio is not None:
            user.bio = body.bio.strip()
        return user_out(user)

    @app.put("/api/me/photo")
    def set_photo(body: PhotoIn, user: User = Depends(current_user)):
        m = PHOTO_RE.match(body.data_url)
        if not m:
            raise HTTPException(422, "Use a PNG, JPEG or WebP image")
        try:
            raw = base64.b64decode(m.group(2), validate=True)
        except ValueError:
            raise HTTPException(422, "That image couldn't be read")
        if len(raw) > PHOTO_MAX:
            raise HTTPException(413, "Photo is too large")
        if not MAGIC[m.group(1)](raw):
            raise HTTPException(422, "That image couldn't be read")
        user.photo = body.data_url
        return user_out(user)

    @app.delete("/api/me/photo")
    def remove_photo(user: User = Depends(current_user)):
        user.photo = None
        return user_out(user)

    @app.get("/api/me/data")
    def my_data(user: User = Depends(current_user)):
        """Everything Respondee holds about the caller, as one JSON file."""
        def answers_out(r: Response) -> dict:
            study = store.studies.get(r.study_id)
            qs = study.questions if study else []
            return {"questionnaire": study.title if study else "", "submitted_at": r.submitted_at, "status": r.status,
                    "name_shown": r.respondent_name is not None, "ai_summary_allowed": r.ai_ok,
                    "answers": {q.text: qtypes.answer_text(q, r.answers.get(q.id)) for q in qs if q.id in r.answers}}
        return {
            "exported_at": datetime.now(PH).isoformat(timespec="seconds"),
            "account": user_out(user),
            "private_answers": user.private,
            "responses": [answers_out(r) for r in store.responses.values() if r.user_id == user.id],
            "questionnaires": [{"title": s.title, "status": s.status, "created_at": s.created_at}
                               for s in store.studies.values() if s.owner_id == user.id],
            "comments": [{"questionnaire": store.studies[c.study_id].title if c.study_id in store.studies else "",
                          "text": c.text, "created_at": c.created_at} for c in store.comments.values() if c.user_id == user.id],
            "transactions": [asdict(t) for t in store.txns if t.user_id == user.id],
        }

    @app.post("/api/me/delete")
    def delete_account(body: DeleteIn, user: User = Depends(current_user)):
        """Deletes the account and everything tied to it. Submitted answers stay in researchers' results, unnamed."""
        if not body.confirm:
            raise HTTPException(400, "Confirm that you want to delete your account")
        if any(s.owner_id == user.id and s.status == "open" for s in store.studies.values()):
            raise HTTPException(409, "Close your open questionnaires first, so unused tokens and respondents' rewards are settled.")
        uid = user.id
        own = {s.id for s in store.studies.values() if s.owner_id == uid}
        for sid in own:
            del store.studies[sid]
        store.responses = {k: r for k, r in store.responses.items() if r.study_id not in own}
        for r in store.responses.values():
            if r.user_id == uid:
                r.user_id, r.respondent_name = "", None
        store.comments = {k: c for k, c in store.comments.items() if c.user_id != uid and c.study_id not in own}
        for s in store.studies.values():
            s.hearts.discard(uid)
        for d in (store.consents, store.starts, store.share_name, store.ai_ok, store.ad_starts):
            for key in [k for k in d if k[1] == uid]:
                del d[key]
        store.ad_claims = {c for c in store.ad_claims if c[0] != uid}
        store.txns = [t for t in store.txns if t.user_id != uid]
        store.sessions = {t: u for t, u in store.sessions.items() if u != uid}
        store.reset_tokens = {t: v for t, v in store.reset_tokens.items() if v.get("user_id") != uid}
        for rep in store.reports.values():
            if rep.reporter_id == uid:
                rep.reporter_id = ""
        store.login_fails.pop(user.email, None)
        del store.users[uid]
        return {"ok": True}

    @app.get("/api/wallet")
    def wallet(user: User = Depends(current_user)):
        txns = [asdict(t) for t in store.txns if t.user_id == user.id]
        return {"balance": user.balance, "transactions": txns[::-1]}

    def ad_or_404(ad_id: str) -> dict:
        ad = ads.get(store, ad_id)
        if not ad:
            raise HTTPException(404, "Ad not found")
        return ad

    def claimed_today(user: User) -> set[str]:
        today = ads.day()
        return {a for (u, a, d) in store.ad_claims if u == user.id and d == today}

    @app.get("/api/ads")
    def list_ads(user: User = Depends(current_user)):
        done = claimed_today(user)
        return {"ads": [{**a, "seconds": ads.SECONDS, "reward": ads.REWARD, "claimed": a["id"] in done} for a in ads.active(store)],
                "claimed_today": len(done), "daily_cap": ads.DAILY_CAP}

    @app.post("/api/ads/{ad_id}/start")
    def start_ad(ad_id: str, user: User = Depends(current_user)):
        ad_or_404(ad_id)
        need_profile(user)
        store.ad_starts[(ad_id, user.id)] = time.time()
        return {"ok": True, "seconds": ads.SECONDS}

    @app.post("/api/ads/{ad_id}/claim")
    def claim_ad(ad_id: str, user: User = Depends(current_user)):
        ad = ad_or_404(ad_id)
        need_profile(user)
        done = claimed_today(user)
        if ad_id in done:
            raise HTTPException(409, "You already earned a token from this ad today")
        if len(done) >= ads.DAILY_CAP:
            raise HTTPException(429, f"Daily limit reached: {ads.DAILY_CAP} ads a day. Come back tomorrow.")
        started = store.ad_starts.get((ad_id, user.id))
        if started is None:
            raise HTTPException(400, "Start the ad first")
        if time.time() - started < ads.SECONDS:
            raise HTTPException(400, f"Watch the full ad ({ads.SECONDS} seconds) to earn the token")
        del store.ad_starts[(ad_id, user.id)]
        store.ad_claims.add((user.id, ad_id, ads.day()))
        tokens.credit(store, user.id, ads.REWARD, ads.KIND, f"Watched an ad: {ad['sponsor']}")
        return {"reward": ads.REWARD, "balance": user.balance}

    def same_community(user: User, study: Study) -> None:
        if study.community != user.community:
            name = communities.school_info(study.community)["name"]
            raise HTTPException(403, f"This questionnaire is only open to students at {name}")

    def visible_study(study_id: str, user: User) -> Study:
        study = get_study(study_id)
        if study.hidden and study.owner_id != user.id:
            raise HTTPException(404, "Questionnaire not found")
        same_community(user, study)
        return study

    def get_study(study_id: str):
        study = store.studies.get(study_id)
        if not study:
            raise HTTPException(404, "Questionnaire not found")
        return study

    @app.get("/api/feed")
    def feed(user: User = Depends(current_user)):
        return [
            {**matching.study_out(store, s, user.id, questions=False),
             "match_score": matching.match_score(user.profile, s)}
            for s in matching.rank_feed(store, user)
        ]

    @app.get("/api/studies/{study_id}")
    def study_detail(study_id: str, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        status, missing = matching.match(user, study.criteria)
        out = matching.study_out(store, study, user.id)
        if study.owner_id != user.id and (study.id, user.id) not in store.consents:
            out.pop("stimuli")  # attachments are for people taking part, not the public
            out["stimulus_count"] = len(study.stimuli)
        return {**out, "eligibility": {"status": status, "missing": missing}}

    @app.post("/api/eligibility/parse")
    def parse_eligibility(body: TextIn, user: User = Depends(current_user)):
        if not live_ai():
            return ai_demo.criteria()
        try:
            return ai.parse_eligibility(body.text)
        except ai.AIError:
            raise HTTPException(502, AI_DOWN)

    IMPORT_MAX = 5 * 1024 * 1024  # 5 MB PDF

    @app.post("/api/ai/import-questions")
    async def import_questions(file: UploadFile | None = File(None), text: str = Form(""),
                               user: User = Depends(current_user)):
        """Draft a questionnaire from a PDF or pasted text. Nothing is saved: the researcher reviews it first."""
        if not live_ai():
            return ai_demo.questions()
        data = None
        if file is not None:
            data = await file.read(IMPORT_MAX + 1)
            if file.content_type != "application/pdf" or not data.startswith(b"%PDF-"):
                raise HTTPException(415, "Upload a PDF file")
            if len(data) > IMPORT_MAX:
                raise HTTPException(413, "That PDF is over 5 MB")
        elif not text.strip():
            raise HTTPException(400, "Upload a PDF or paste your questions")
        try:
            # Gemini takes seconds: run it off the event loop so other requests keep flowing
            draft = await run_in_threadpool(ai.questions_from_document, data, "application/pdf" if data else None, text.strip()[:20000])
        except ai.AIError:
            raise HTTPException(502, "AI service unavailable. Add your questions by hand.")
        questions = ai.clean_questions(draft.get("questions"))
        if not questions:
            raise HTTPException(422, "AI couldn't find questions in that document. Add them by hand.")
        return {"title": draft.get("title", ""), "questions": questions}

    @app.post("/api/studies")
    def publish(body: StudyIn, user: User = Depends(current_user)):
        if body.budget < 2 * body.required_respondents:
            raise HTTPException(400, f"Budget must be at least {2 * body.required_respondents} tokens (2 per respondent)")
        deadline = matching.parse_deadline(body.deadline)
        if deadline is None or deadline < matching.ph_today():
            raise HTTPException(422, "Pick a deadline from today onward (YYYY-MM-DD).")
        questions = [q.to_question(f"q{i}") for i, q in enumerate(body.questions, 1)]
        for q in questions:
            err = qtypes.definition_error(q)
            if err:
                raise HTTPException(422, err)
        stimuli_list = []
        for item in body.stimuli:
            err = stimuli.check(item.kind, item.name, item.data_url) or stimuli.count_error(stimuli_list, item.kind)
            if err:
                raise HTTPException(422, err)
            stimuli_list.append({"id": store.new_id("st"), "kind": item.kind, "name": item.name.strip(), "data_url": item.data_url})
        try:
            tokens.debit(store, user.id, body.budget, "hold", f"Set aside for: {body.title}")
        except tokens.InsufficientTokens as e:
            raise HTTPException(400, str(e))
        study = Study(
            id=store.new_id("s"), owner_id=user.id, title=body.title.strip(), abstract=body.abstract.strip(),
            category=body.category, deadline=body.deadline,
            required_respondents=body.required_respondents, budget=body.budget,
            reward=body.budget // body.required_respondents, held=body.budget,
            eligibility_text=body.eligibility_text,
            criteria={**body.criteria.model_dump(), "courses": [c.strip() for c in body.criteria.courses if c.strip()]},
            questions=questions,
            caption=body.caption.strip(), created_at=time.time(), community=user.community,
            stimuli=stimuli_list,
        )
        store.studies[study.id] = study
        return matching.study_out(store, study, user.id)

    @app.get("/api/my-studies")
    def my_studies(user: User = Depends(current_user)):
        own = sorted((s for s in store.studies.values() if s.owner_id == user.id), key=lambda s: -s.created_at)
        return [{**matching.study_out(store, s, user.id, questions=False),
                 "response_count": matching.answered_count(store, s.id)} for s in own]

    @app.post("/api/studies/{study_id}/start")
    def start(study_id: str, body: StartIn | None = None, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        if not (body and body.consent):
            raise HTTPException(400, "Agree to take part before you start")
        now = time.time()
        store.consents.setdefault((study_id, user.id), now)
        store.share_name[(study_id, user.id)] = body.share_name
        store.ai_ok[(study_id, user.id)] = body.ai_ok
        store.starts.setdefault((study_id, user.id), now)
        return {"ok": True, "stimuli": study.stimuli}

    @app.post("/api/studies/{study_id}/responses")
    def respond(study_id: str, body: AnswersIn, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        if study.owner_id == user.id:
            raise HTTPException(403, "You can't answer your own questionnaire")
        consented_at = store.consents.get((study.id, user.id))
        if consented_at is None:
            raise HTTPException(400, "Agree to take part before you answer")
        if matching.match(user, study.criteria)[0] != "eligible":
            raise HTTPException(403, "This questionnaire is for students with a different profile")
        if matching.has_answered(store, study.id, user.id):
            raise HTTPException(409, "You already answered this questionnaire")
        if study.status != "open" or matching.is_full(store, study) or matching.past_deadline(study):
            raise HTTPException(409, "This questionnaire is no longer taking responses")
        for q in study.questions:
            err = quality.answer_error(q, body.answers.get(q.id))
            if err:
                raise HTTPException(422, err)
        answers = {q.id: body.answers[q.id] for q in study.questions if not qtypes.is_blank(body.answers.get(q.id))}
        started = store.starts.get((study.id, user.id))
        duration = time.time() - started if started is not None else 0.0
        flags = quality.quality_flags(study.questions, answers, duration)
        resp = Response(id=store.new_id("r"), study_id=study.id, user_id=user.id, answers=answers,
                        duration_seconds=round(duration, 1), flags=flags,
                        status="flagged" if flags else "valid", consented_at=consented_at,
                        respondent_name=user.name if store.share_name.get((study.id, user.id)) else None,
                        ai_ok=store.ai_ok.get((study.id, user.id), False), verified=user.email_verified)
        store.responses[resp.id] = resp
        if not flags:
            pay(study, user.id)
        return {"status": resp.status, "reward": study.reward, "flags": flags}

    def pay(study: Study, user_id: str):
        if user_id not in store.users:  # respondent deleted their account: the reward stays held, returned on close
            return
        amount = min(study.reward, study.held)
        study.held -= amount
        tokens.credit(store, user_id, amount, "reward", f"Answered: {study.title}")

    def own_study(study_id: str, user: User) -> Study:
        study = get_study(study_id)
        if study.owner_id != user.id:
            raise HTTPException(403, "Only the researcher can do this")
        return study

    def study_responses(study_id: str):
        return [r for r in store.responses.values() if r.study_id == study_id]

    @app.get("/api/studies/{study_id}/results")
    def results(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        rs = study_responses(study.id)
        return {
            "study": matching.study_out(store, study, user.id),
            "stats": analysis.compute_stats(study, rs),
            "responses": [{"id": r.id, "name": r.respondent_name, "status": r.status, "flags": r.flags, "verified": r.verified,
                           "duration_seconds": r.duration_seconds, "sample": r.sample} for r in rs],
            "has_sample": any(r.sample for r in rs),
            "insight": study.insight,
            "verification": analysis.verification(study, rs),
        }

    def export_rows(study: Study) -> list[dict]:
        rs = sorted(study_responses(study.id), key=lambda r: (r.submitted_at, r.id))
        return [{"n": i + 1, "name": r.respondent_name, "status": r.status, "flags": r.flags, "duration_seconds": r.duration_seconds,
                 "sample": r.sample, "submitted_at": r.submitted_at, "answers": r.answers} for i, r in enumerate(rs)]

    @app.get("/api/studies/{study_id}/export")
    def export(study_id: str, user: User = Depends(current_user)):
        """Everything a researcher needs for a report: respondents are numbered, never named."""
        study = own_study(study_id, user)
        return {"study": matching.study_out(store, study, user.id),
                "stats": analysis.compute_stats(study, study_responses(study.id)),
                "responses": export_rows(study), "insight": study.insight,
                "verification": analysis.verification(study, study_responses(study.id)),
                "community_name": communities.school_info(study.community)["name"]}

    @app.get("/api/studies/{study_id}/export.csv")
    def export_csv(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        buf = io.StringIO()
        w = csv.writer(buf)
        if study.stimuli:  # what respondents rated; only written when there is something to name
            w.writerow([csv_cell("Stimuli: " + "; ".join(s["name"] for s in study.stimuli))])
        w.writerow(["Respondent", "Name", "Submitted", "Status", "Sample", "Duration (s)", "Flags"]
                   + [f"{i + 1}. {q.text}" for i, q in enumerate(study.questions)])
        for r in export_rows(study):
            when = datetime.fromtimestamp(r["submitted_at"], PH).strftime("%Y-%m-%d %H:%M")
            w.writerow([csv_cell(x) for x in [r["n"], r["name"] or "Anonymous", when, r["status"], "yes" if r["sample"] else "no",
                                                r["duration_seconds"], "; ".join(r["flags"])]
                        + [qtypes.answer_text(q, r["answers"].get(q.id)) for q in study.questions]])
        return RawResponse(buf.getvalue(), media_type="text/csv; charset=utf-8",
                           headers={"Content-Disposition": f'attachment; filename="respondee-{study.id}-responses.csv"'})

    def flagged_response(response_id: str, user: User):
        resp = store.responses.get(response_id)
        if not resp:
            raise HTTPException(404, "Response not found")
        study = own_study(resp.study_id, user)
        if resp.status != "flagged":
            raise HTTPException(409, "Only flagged responses can be reviewed")
        return resp, study

    @app.post("/api/responses/{response_id}/approve")
    def approve(response_id: str, user: User = Depends(current_user)):
        resp, study = flagged_response(response_id, user)
        resp.status = "approved"
        pay(study, resp.user_id)
        return {"id": resp.id, "status": resp.status}

    @app.post("/api/responses/{response_id}/reject")
    def reject(response_id: str, user: User = Depends(current_user)):
        resp, study = flagged_response(response_id, user)
        resp.status = "rejected"
        if study.status == "closed":  # nothing left to fund: return the reserved reward
            amount = min(study.reward, study.held)
            study.held -= amount
            tokens.credit(store, user.id, amount, "refund", f"Rejected response refund: {study.title}")
        return {"id": resp.id, "status": resp.status}

    @app.post("/api/studies/{study_id}/stimuli")
    def add_stimulus(study_id: str, body: StimulusIn, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        if study_responses(study.id):
            raise HTTPException(409, "Attachments can't change after people have answered")
        err = stimuli.check(body.kind, body.name, body.data_url) or stimuli.count_error(study.stimuli, body.kind)
        if err:
            raise HTTPException(422, err)
        study.stimuli.append({"id": store.new_id("st"), "kind": body.kind, "name": body.name.strip(), "data_url": body.data_url})
        return matching.study_out(store, study, user.id)

    @app.delete("/api/studies/{study_id}/stimuli/{stimulus_id}")
    def remove_stimulus(study_id: str, stimulus_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        if study_responses(study.id):
            raise HTTPException(409, "Attachments can't change after people have answered")
        study.stimuli = [s for s in study.stimuli if s["id"] != stimulus_id]
        return matching.study_out(store, study, user.id)

    @app.post("/api/studies/{study_id}/insights")
    def insights(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        try:
            tokens.debit(store, user.id, INSIGHT_COST, "ai", f"AI insights: {study.title}")
        except tokens.InsufficientTokens as e:
            raise HTTPException(400, str(e))
        if not live_ai():
            study.insight = ai_demo.summary()
            return {"summary": study.insight, "cost": INSIGHT_COST, "demo": True}
        payload = {"title": study.title, "abstract": study.abstract,
                   "stats": analysis.ai_stats(study, study_responses(study.id))}
        try:
            summary = ai.summarize(payload)
        except ai.AIError:
            tokens.credit(store, user.id, INSIGHT_COST, "refund", "AI insights failed, refunded")
            raise HTTPException(502, "AI service unavailable, no tokens were charged")
        study.insight = summary
        return {"summary": summary, "cost": INSIGHT_COST}

    @app.post("/api/studies/{study_id}/close")
    def close(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        close_study(study)
        return matching.study_out(store, study, user.id)

    def close_study(study: Study) -> int:
        """Close an open study and return unused tokens to its owner (flagged answers keep their reward held)."""
        if study.status != "open":
            return 0
        pending = sum(1 for r in study_responses(study.id) if r.status == "flagged")
        refund = max(study.held - pending * study.reward, 0)
        study.held -= refund
        study.status = "closed"
        if refund:
            tokens.credit(store, study.owner_id, refund, "refund", f"Unused tokens returned: {study.title}")
        return refund

    app.state.close_study = close_study

    @app.post("/api/studies/{study_id}/heart")
    def heart(study_id: str, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        study.hearts ^= {user.id}
        return {"hearted": user.id in study.hearts, "heart_count": len(study.hearts)}

    def comment_out(c: Comment) -> dict:
        author = store.users.get(c.user_id)
        return {"id": c.id, "text": c.text, "created_at": c.created_at,
                "author": {"name": author.name if author else "Unknown",
                           "program": (author.profile or {}).get("program", "") if author else "",
                           "photo": author.photo if author else None}}

    @app.get("/api/studies/{study_id}/comments")
    def comments(study_id: str, user: User = Depends(current_user)):
        visible_study(study_id, user)
        cs = sorted((c for c in store.comments.values() if c.study_id == study_id), key=lambda c: c.created_at)
        return [comment_out(c) for c in cs]

    @app.post("/api/studies/{study_id}/comments")
    def add_comment(study_id: str, body: CommentIn, user: User = Depends(current_user)):
        visible_study(study_id, user)
        text = body.text.strip()
        if not text or len(text) > 500:
            raise HTTPException(422, "Comments must be 1 to 500 characters")
        c = Comment(id=store.new_id("c"), study_id=study_id, user_id=user.id, text=text, created_at=time.time())
        store.comments[c.id] = c
        return comment_out(c)

    from .seed import seed as run_seed
    if persistence.enabled():
        persist = persistence.Persist(store)
        persist.boot(run_seed if seed else None)  # loads the saved data; seeds only an empty database
        lock = asyncio.Lock()  # one request at a time per server copy, so a save never mixes two requests

        @app.middleware("http")
        async def keep_in_database(request: Request, call_next):
            if not request.url.path.startswith("/api/"):
                return await call_next(request)
            async with lock:
                if request.method in ("GET", "HEAD", "OPTIONS"):
                    await run_in_threadpool(persist.refresh)
                    return await call_next(request)
                await run_in_threadpool(persist.begin_write)
                try:
                    response = await call_next(request)
                except Exception:
                    await run_in_threadpool(persist.abort_write)
                    raise
                if response.status_code >= 500:
                    await run_in_threadpool(persist.abort_write)
                else:
                    await run_in_threadpool(persist.commit_write)
                return response
    elif seed:
        run_seed(store)
    @app.post("/api/reports")
    def report(body: ReportIn, user: User = Depends(current_user)):
        """A student flags a study or a comment for an admin to review."""
        if body.kind == "study":
            visible_study(body.target_id, user)
        else:
            c = store.comments.get(body.target_id)
            if not c:
                raise HTTPException(404, "Comment not found")
            visible_study(c.study_id, user)
        if any(r.reporter_id == user.id and r.target_id == body.target_id and r.status == "open" for r in store.reports.values()):
            raise HTTPException(409, "You already reported this. An admin will review it.")
        rid = store.new_id("rep")
        store.reports[rid] = Report(rid, user.id, body.kind, body.target_id, body.reason, body.note.strip(), "open", time.time())
        return {"ok": True}

    admin.register(app, store, current_user, user_out, close_study, study_responses)
    return app


app = create_app()
