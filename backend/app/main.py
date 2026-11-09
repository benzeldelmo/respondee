from dataclasses import asdict

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Request
from pydantic import BaseModel, Field

from . import matching, tokens
from .store import Store, User

load_dotenv()

DOMAIN = "@g.batstate-u.edu.ph"


class SignupIn(BaseModel):
    email: str
    name: str = Field(min_length=1, max_length=80)


class ProfileIn(BaseModel):
    course: str = Field(min_length=1)
    year_level: int = Field(ge=1, le=6)
    age: int = Field(ge=15, le=80)
    sex: str
    interests: list[str] = []


def user_out(u: User) -> dict:
    return {"id": u.id, "email": u.email, "name": u.name, "balance": u.balance, "profile": u.profile}


def create_app(seed: bool = True) -> FastAPI:
    app = FastAPI(title="Respondee demo")
    app.state.store = store = Store()

    def current_user(request: Request) -> User:
        user = store.users.get(request.headers.get("X-User-Id", ""))
        if not user:
            raise HTTPException(401, "Sign in first")
        return user

    @app.post("/api/signup")
    def signup(body: SignupIn):
        email = body.email.strip().lower()
        if not email.endswith(DOMAIN) or len(email) == len(DOMAIN):
            raise HTTPException(400, f"Use your BatStateU email ({DOMAIN})")
        if any(u.email == email for u in store.users.values()):
            raise HTTPException(409, "That email already has an account")
        user = User(id=store.new_id("u"), email=email, name=body.name.strip())
        store.users[user.id] = user
        tokens.credit(store, user.id, 15, "welcome", "Welcome bonus")
        return user_out(user)

    @app.get("/api/me")
    def me(user: User = Depends(current_user)):
        return user_out(user)

    @app.put("/api/me/profile")
    def set_profile(body: ProfileIn, user: User = Depends(current_user)):
        first = user.profile is None
        user.profile = body.model_dump()
        if first:
            tokens.credit(store, user.id, 5, "profile", "Profile completed")
        return user_out(user)

    @app.get("/api/wallet")
    def wallet(user: User = Depends(current_user)):
        txns = [asdict(t) for t in store.txns if t.user_id == user.id]
        return {"balance": user.balance, "transactions": txns[::-1]}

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
        return matching.study_out(store, get_study(study_id), user.id)

    app.state.current_user = current_user
    return app


app = create_app()
