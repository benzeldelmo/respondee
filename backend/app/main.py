import time
from dataclasses import asdict
from typing import Literal

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

from . import ai, analysis, auth, communities, matching, profile as prof, quality, tokens
from .store import Comment, ContactMessage, Question, Response, Store, Study, User

load_dotenv()



class SignupIn(BaseModel):
    email: str
    name: str = Field(min_length=1, max_length=80)


class ContactIn(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+\.[^@\s]+$", max_length=200)
    topic: Literal["General", "Research help", "Report a problem", "Privacy request"]
    message: str = Field(min_length=10, max_length=2000)


class GoogleIn(BaseModel):
    credential: str = Field(min_length=1)


class TextIn(BaseModel):
    text: str = Field(min_length=1, max_length=1000)


class QuestionIn(BaseModel):
    type: Literal["mc", "likert", "text"]
    text: str = Field(min_length=1, max_length=300)
    options: list[str] = []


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


class AnswersIn(BaseModel):
    answers: dict[str, int | str]


class CommentIn(BaseModel):
    text: str


INSIGHT_COST = 3
AI_DOWN = "AI service unavailable, enter criteria manually"


def user_out(u: User) -> dict:
    school = communities.school_info(u.community)
    out = {"id": u.id, "email": u.email, "name": u.name, "balance": u.balance, "profile": u.profile,
           "community": u.community, "community_name": school["name"], "derived": None, "tags": [],
           "private_fields": sorted(u.private)}
    if u.profile:
        out["derived"] = prof.derived(u.profile, u.community)
        out["tags"] = prof.tags(u.profile, u.community)
    return out


def create_app(seed: bool = True) -> FastAPI:
    app = FastAPI(title="Respondee demo")
    app.state.store = store = Store()

    def current_user(request: Request) -> User:
        header = request.headers.get("Authorization", "")
        uid = store.sessions.get(header[7:]) if header.startswith("Bearer ") else None
        if uid is None and auth.dev_auth_enabled():
            uid = request.headers.get("X-User-Id", "")
        user = store.users.get(uid or "")
        if not user:
            raise HTTPException(401, "Sign in first")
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
            raise HTTPException(400, err)
        return start_session(find_or_create(email, str(claims.get("name", ""))))

    @app.get("/api/public/invites/{token}")
    def public_invite(token: str):
        study = next((s for s in store.studies.values() if s.invite_token == token), None)
        if not study:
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
                       "program": (owner.profile or {}).get("program", "") if owner else ""},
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

    @app.post("/api/signup")
    def signup(body: SignupIn):
        if not auth.dev_auth_enabled():
            raise HTTPException(404, "Not found")
        email = body.email.strip().lower()
        err = communities.signup_error(email)
        if err:
            raise HTTPException(400, err)
        # demo mode has no passwords: same email = log back in
        session = start_session(find_or_create(email, body.name))
        return {**session["user"], "token": session["token"]}

    @app.get("/api/me")
    def me(user: User = Depends(current_user)):
        return user_out(user)

    @app.put("/api/me/profile")
    def set_profile(body: prof.Step1, user: User = Depends(current_user)):
        first = user.profile is None
        base = user.profile or {"traits": [], "interests": [], "languages": [], "answered_before": None,
                                "conducted_before": None, "more_done": False, "employment": None,
                                "enrollment": None, "household": None}
        user.profile = {**base, **body.model_dump()}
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
            raise HTTPException(422, "This study doesn't ask for that information")
        if body.value not in prof.SENSITIVE[body.field] + ["prefer_not"]:
            raise HTTPException(422, "Choose one of the listed answers")
        user.private[body.field] = body.value
        return user_out(user)

    @app.put("/api/me/profile/extra")
    def set_extra(body: prof.Extra, user: User = Depends(current_user)):
        p = need_profile(user)
        user.profile = {**p, **body.model_dump(exclude_unset=True, mode="json")}
        return user_out(user)

    @app.get("/api/wallet")
    def wallet(user: User = Depends(current_user)):
        txns = [asdict(t) for t in store.txns if t.user_id == user.id]
        return {"balance": user.balance, "transactions": txns[::-1]}

    def same_community(user: User, study: Study) -> None:
        if study.community != user.community:
            name = communities.school_info(study.community)["name"]
            raise HTTPException(403, f"This study is only open to students at {name}")

    def visible_study(study_id: str, user: User) -> Study:
        study = get_study(study_id)
        same_community(user, study)
        return study

    def get_study(study_id: str):
        study = store.studies.get(study_id)
        if not study:
            raise HTTPException(404, "Study not found")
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
        return {**matching.study_out(store, study, user.id), "eligibility": {"status": status, "missing": missing}}

    @app.post("/api/eligibility/parse")
    def parse_eligibility(body: TextIn, user: User = Depends(current_user)):
        try:
            return ai.parse_eligibility(body.text)
        except ai.AIError:
            raise HTTPException(502, AI_DOWN)

    @app.post("/api/studies")
    def publish(body: StudyIn, user: User = Depends(current_user)):
        if body.budget < 2 * body.required_respondents:
            raise HTTPException(400, f"Budget must be at least {2 * body.required_respondents} tokens (2 per respondent)")
        for q in body.questions:
            opts = [o.strip() for o in q.options if o.strip()]
            if q.type == "mc" and len(opts) < 2:
                raise HTTPException(422, f"'{q.text}' needs at least 2 options")
        try:
            tokens.debit(store, user.id, body.budget, "hold", f"Held for study: {body.title}")
        except tokens.InsufficientTokens as e:
            raise HTTPException(400, str(e))
        study = Study(
            id=store.new_id("s"), owner_id=user.id, title=body.title.strip(), abstract=body.abstract.strip(),
            category=body.category, deadline=body.deadline,
            required_respondents=body.required_respondents, budget=body.budget,
            reward=body.budget // body.required_respondents, held=body.budget,
            eligibility_text=body.eligibility_text,
            criteria={**body.criteria.model_dump(), "courses": [c.strip() for c in body.criteria.courses if c.strip()]},
            questions=[Question(id=f"q{i}", type=q.type, text=q.text.strip(),
                                options=[o.strip() for o in q.options if o.strip()] if q.type == "mc" else [])
                       for i, q in enumerate(body.questions, 1)],
            caption=body.caption.strip(), created_at=time.time(), community=user.community,
        )
        store.studies[study.id] = study
        return matching.study_out(store, study, user.id)

    @app.get("/api/my-studies")
    def my_studies(user: User = Depends(current_user)):
        own = sorted((s for s in store.studies.values() if s.owner_id == user.id), key=lambda s: -s.created_at)
        return [{**matching.study_out(store, s, user.id, questions=False),
                 "response_count": matching.answered_count(store, s.id)} for s in own]

    @app.post("/api/studies/{study_id}/start")
    def start(study_id: str, user: User = Depends(current_user)):
        visible_study(study_id, user)
        store.starts.setdefault((study_id, user.id), time.time())
        return {"ok": True}

    @app.post("/api/studies/{study_id}/responses")
    def respond(study_id: str, body: AnswersIn, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        if study.owner_id == user.id:
            raise HTTPException(403, "You can't answer your own study")
        if matching.match(user, study.criteria)[0] != "eligible":
            raise HTTPException(403, "You don't meet this study's eligibility")
        if matching.has_answered(store, study.id, user.id):
            raise HTTPException(409, "You already answered this study")
        if study.status != "open" or matching.is_full(store, study):
            raise HTTPException(409, "This study is no longer taking responses")
        for q in study.questions:
            if q.id not in body.answers:
                raise HTTPException(422, f"'{q.text}' needs an answer")
            err = quality.answer_error(q, body.answers[q.id])
            if err:
                raise HTTPException(422, err)
        answers = {q.id: body.answers[q.id] for q in study.questions}
        started = store.starts.get((study.id, user.id))
        duration = time.time() - started if started is not None else 0.0
        flags = quality.quality_flags(study.questions, answers, duration)
        # AI quality review of written answers: adds a flag for the researcher; never rejects or pays by itself
        text_pairs = [(q.text, str(answers[q.id])) for q in study.questions if q.type == "text"]
        if text_pairs:
            try:
                review = ai.review_answers(text_pairs)
                if review["flag"]:
                    flags.append(f"AI review: {review['reason']}")
            except ai.AIError:
                pass  # rules still apply; the response is judged on them alone
        resp = Response(id=store.new_id("r"), study_id=study.id, user_id=user.id, answers=answers,
                        duration_seconds=round(duration, 1), flags=flags,
                        status="flagged" if flags else "valid")
        store.responses[resp.id] = resp
        if not flags:
            pay(study, user.id)
        return {"status": resp.status, "reward": study.reward, "flags": flags}

    def pay(study: Study, user_id: str):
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
            "responses": [{"id": r.id, "status": r.status, "flags": r.flags,
                           "duration_seconds": r.duration_seconds, "sample": r.sample} for r in rs],
            "has_sample": any(r.sample for r in rs),
        }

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

    @app.post("/api/studies/{study_id}/insights")
    def insights(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        try:
            tokens.debit(store, user.id, INSIGHT_COST, "ai", f"AI insights: {study.title}")
        except tokens.InsufficientTokens as e:
            raise HTTPException(400, str(e))
        payload = {"title": study.title, "abstract": study.abstract,
                   "stats": analysis.compute_stats(study, study_responses(study.id))}
        try:
            summary = ai.summarize(payload)
        except ai.AIError:
            tokens.credit(store, user.id, INSIGHT_COST, "refund", "AI insights failed, refunded")
            raise HTTPException(502, "AI service unavailable, no tokens were charged")
        return {"summary": summary, "cost": INSIGHT_COST}

    @app.post("/api/studies/{study_id}/close")
    def close(study_id: str, user: User = Depends(current_user)):
        study = own_study(study_id, user)
        if study.status == "open":
            pending = sum(1 for r in study_responses(study.id) if r.status == "flagged")
            refund = max(study.held - pending * study.reward, 0)
            study.held -= refund
            study.status = "closed"
            if refund:
                tokens.credit(store, user.id, refund, "refund", f"Unused tokens returned: {study.title}")
        return matching.study_out(store, study, user.id)

    @app.post("/api/studies/{study_id}/heart")
    def heart(study_id: str, user: User = Depends(current_user)):
        study = visible_study(study_id, user)
        study.hearts ^= {user.id}
        return {"hearted": user.id in study.hearts, "heart_count": len(study.hearts)}

    def comment_out(c: Comment) -> dict:
        author = store.users.get(c.user_id)
        return {"id": c.id, "text": c.text, "created_at": c.created_at,
                "author": {"name": author.name if author else "Unknown",
                           "program": (author.profile or {}).get("program", "") if author else ""}}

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

    if seed:
        from .seed import seed as run_seed
        run_seed(store)
    return app


app = create_app()
