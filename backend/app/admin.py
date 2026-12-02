"""Admin API: everything an operator needs. Every route requires an admin; every write is audited."""
import time
from datetime import date
from dataclasses import asdict
from typing import Literal

from fastapi import Depends, HTTPException, Request
from pydantic import BaseModel, Field, field_validator

from . import analysis, ads, auth, communities, matching, tokens
from .store import AuditEntry, Store, User


class Reason(BaseModel):
    reason: str = Field(min_length=1, max_length=500)

    @field_validator("reason")
    @classmethod
    def _not_blank(cls, v):
        if not v.strip():
            raise ValueError("Give a reason")
        return v.strip()


class LicenseIn(BaseModel):
    tier: Literal["pilot", "campus", "university", "system"]
    until: date


class ApproveIn(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    short: str = Field(min_length=1, max_length=40)
    public: bool


class TokensIn(Reason):
    amount: int = Field(ge=-10_000, le=10_000)

    @field_validator("amount")
    @classmethod
    def _nonzero(cls, v):
        if v == 0:
            raise ValueError("Amount can't be zero")
        return v


class ResolveIn(Reason):
    action: Literal["dismiss", "hide_study", "delete_comment"]


class AdIn(BaseModel):
    sponsor: str = Field(min_length=1, max_length=80)
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=280)


class AdPatch(BaseModel):
    sponsor: str | None = Field(None, min_length=1, max_length=80)
    title: str | None = Field(None, min_length=1, max_length=120)
    body: str | None = Field(None, min_length=1, max_length=280)
    active: bool | None = None


def register(app, store: Store, current_user, user_out, close_study, study_responses):
    def admin(request: Request, user: User = Depends(current_user)) -> User:
        if not auth.is_admin(user):
            raise HTTPException(403, "Admins only")
        # The demo X-User-Id header can't open the admin side: it needs a real session token
        token = request.headers.get("Authorization", "")
        if not token.startswith("Bearer ") or store.sessions.get(token[7:]) != user.id:
            raise HTTPException(403, "Sign in again to use the admin side")
        return user

    def log(who: User, action: str, target: str, reason: str = "") -> None:
        store.audit.append(AuditEntry(who.id, action, target, reason, time.time()))

    def user_or_404(uid: str) -> User:
        u = store.users.get(uid)
        if not u:
            raise HTTPException(404, "User not found")
        return u

    def study_or_404(sid: str):
        s = store.studies.get(sid)
        if not s:
            raise HTTPException(404, "Questionnaire not found")
        return s

    def safe_user(u: User) -> dict:
        """Account facts for admins. Sensitive (private) answers are never included."""
        out = user_out(u)
        out.pop("private_fields", None)
        return {**out, "suspended": u.suspended}

    def audit_out(e: AuditEntry) -> dict:
        who = store.users.get(e.admin_id)
        return {**asdict(e), "admin_name": who.name if who else "Unknown"}

    # ---- overview ----
    @app.get("/api/admin/overview")
    def overview(me: User = Depends(admin)):
        rs = list(store.responses.values())
        today = ads.day()
        return {
            "counts": {
                "users": len(store.users),
                "suspended": sum(1 for u in store.users.values() if u.suspended),
                "studies_open": sum(1 for s in store.studies.values() if s.status == "open"),
                "studies_closed": sum(1 for s in store.studies.values() if s.status == "closed"),
                "studies_hidden": sum(1 for s in store.studies.values() if s.hidden),
                "responses": len(rs),
                "flagged_waiting": sum(1 for r in rs if r.status == "flagged"),
                "tokens_in_wallets": sum(u.balance for u in store.users.values()),
                "ad_tokens_today": sum(ads.REWARD for (_, _, d) in store.ad_claims if d == today),
                "pending_requests": sum(1 for r in store.uni_requests.values() if r.status == "pending"),
                "open_reports": sum(1 for r in store.reports.values() if r.status == "open"),
                "unread_messages": sum(1 for m in store.contacts.values() if not m.resolved),
            },
            "recent_actions": [audit_out(e) for e in store.audit[::-1][:10]],
        }

    # ---- universities ----
    @app.get("/api/admin/university-requests")
    def uni_requests(me: User = Depends(admin)):
        order = {"pending": 0, "approved": 1, "rejected": 2}
        return [asdict(r) for r in sorted(store.uni_requests.values(), key=lambda r: (order[r.status], -r.created_at))]

    def pending_request(rid: str):
        r = store.uni_requests.get(rid)
        if not r:
            raise HTTPException(404, "Request not found")
        if r.status != "pending":
            raise HTTPException(409, f"This request was already {r.status}")
        return r

    @app.post("/api/admin/university-requests/{rid}/approve")
    def approve(rid: str, body: ApproveIn, me: User = Depends(admin)):
        r = pending_request(rid)
        if communities.universities.find(store, r.domain):
            raise HTTPException(409, "This university is already recognized")
        store.universities[r.domain] = {"name": body.name.strip(), "short": body.short.strip(), "logo": None,
                                        "public": body.public, "catalog": []}
        r.status = "approved"
        log(me, "approve_university", r.domain, body.name.strip())
        return asdict(r)

    @app.post("/api/admin/university-requests/{rid}/reject")
    def reject(rid: str, body: Reason, me: User = Depends(admin)):
        r = pending_request(rid)
        r.status, r.reason = "rejected", body.reason
        log(me, "reject_university", r.domain, body.reason)
        return asdict(r)

    def uni_row(d: str) -> dict:
        e = communities.universities.find(store, d)
        return {"domain": d, "name": e["name"], "short": e["short"], "public": e["public"],
                "campuses": len(e["catalog"]), "students": sum(1 for u in store.users.values() if u.community == d),
                "approved_by_admin": d in store.universities, "license": communities.universities.license_of(store, d)}

    @app.get("/api/admin/universities")
    def unis(me: User = Depends(admin)):
        return [uni_row(d) for d in list(communities.universities.STATIC) + list(store.universities)]

    def recognized(domain: str) -> str:
        if not communities.universities.find(store, domain):
            raise HTTPException(404, "University not found")
        return domain

    @app.put("/api/admin/universities/{domain}/license")
    def set_license(domain: str, body: LicenseIn, me: User = Depends(admin)):
        store.licenses[recognized(domain)] = {"tier": body.tier, "until": body.until.isoformat()}
        log(me, "set_license", domain, f"{body.tier} until {body.until.isoformat()}")
        return uni_row(domain)

    @app.delete("/api/admin/universities/{domain}/license")
    def remove_license(domain: str, me: User = Depends(admin)):
        store.licenses.pop(recognized(domain), None)
        log(me, "remove_license", domain)
        return uni_row(domain)

    # ---- users ----
    @app.get("/api/admin/users")
    def users(q: str = "", me: User = Depends(admin)):
        q = q.strip().lower()
        found = [u for u in store.users.values() if not q or q in u.name.lower() or q in u.email.lower()]
        return [{"id": u.id, "name": u.name, "email": u.email, "community": u.community, "balance": u.balance,
                 "suspended": u.suspended, "is_admin": auth.is_admin(u), "photo": u.photo} for u in found[:100]]

    @app.get("/api/admin/users/{uid}")
    def user_detail(uid: str, me: User = Depends(admin)):
        u = user_or_404(uid)
        return {
            "user": safe_user(u),
            "studies": [{"id": s.id, "title": s.title, "status": s.status, "hidden": s.hidden}
                        for s in store.studies.values() if s.owner_id == u.id],
            "responses": sum(1 for r in store.responses.values() if r.user_id == u.id),
            "transactions": [asdict(t) for t in store.txns if t.user_id == u.id][::-1][:30],
        }

    @app.post("/api/admin/users/{uid}/suspend")
    def suspend(uid: str, body: Reason, me: User = Depends(admin)):
        u = user_or_404(uid)
        if auth.is_admin(u):
            raise HTTPException(400, "Admins can't be suspended here")
        u.suspended = True
        for token in [t for t, owner in store.sessions.items() if owner == u.id]:
            del store.sessions[token]
        log(me, "suspend_user", u.id, body.reason)
        return safe_user(u)

    @app.post("/api/admin/users/{uid}/restore")
    def restore(uid: str, body: Reason, me: User = Depends(admin)):
        u = user_or_404(uid)
        u.suspended = False
        log(me, "restore_user", u.id, body.reason)
        return safe_user(u)

    @app.post("/api/admin/users/{uid}/tokens")
    def adjust(uid: str, body: TokensIn, me: User = Depends(admin)):
        u = user_or_404(uid)
        if u.balance + body.amount < 0:
            raise HTTPException(400, f"That would leave a negative balance ({u.balance} tokens now)")
        note = f"Adjusted by Respondee: {body.reason}"
        if body.amount > 0:
            tokens.credit(store, u.id, body.amount, "admin", note)
        else:
            tokens.debit(store, u.id, -body.amount, "admin", note)
        log(me, "adjust_tokens", u.id, f"{body.amount:+d}: {body.reason}")
        return safe_user(u)

    # ---- studies ----
    @app.get("/api/admin/studies")
    def studies(status: Literal["open", "closed", "hidden"] | None = None, me: User = Depends(admin)):
        out = []
        for s in sorted(store.studies.values(), key=lambda s: -s.created_at):
            if status == "hidden" and not s.hidden or status in ("open", "closed") and s.status != status:
                continue
            owner = store.users.get(s.owner_id)
            out.append({"id": s.id, "title": s.title, "status": s.status, "hidden": s.hidden, "community": s.community,
                        "owner": owner.name if owner else "Unknown", "owner_id": s.owner_id, "created_at": s.created_at,
                        "responses": len(study_responses(s.id)), "required": s.required_respondents})
        return out

    @app.post("/api/admin/studies/{sid}/hide")
    def hide(sid: str, body: Reason, me: User = Depends(admin)):
        s = study_or_404(sid)
        s.hidden = True
        log(me, "hide_study", s.id, body.reason)
        return {"id": s.id, "hidden": True}

    @app.post("/api/admin/studies/{sid}/unhide")
    def unhide(sid: str, body: Reason, me: User = Depends(admin)):
        s = study_or_404(sid)
        s.hidden = False
        log(me, "unhide_study", s.id, body.reason)
        return {"id": s.id, "hidden": False}

    @app.post("/api/admin/studies/{sid}/close")
    def admin_close(sid: str, body: Reason, me: User = Depends(admin)):
        s = study_or_404(sid)
        if s.status != "open":
            raise HTTPException(409, "This questionnaire is already closed")
        refund = close_study(s)
        log(me, "close_study", s.id, body.reason)
        return {"id": s.id, "status": s.status, "refund": refund}

    # ---- reports ----
    def report_out(r) -> dict:
        target_title = ""
        if r.kind == "study":
            s = store.studies.get(r.target_id)
            target_title = s.title if s else "(deleted)"
        else:
            c = store.comments.get(r.target_id)
            target_title = c.text if c else "(deleted)"
        reporter = store.users.get(r.reporter_id)
        return {**asdict(r), "target_title": target_title, "reporter_name": reporter.name if reporter else "Unknown"}

    @app.get("/api/admin/reports")
    def reports(me: User = Depends(admin)):
        order = {"open": 0, "actioned": 1, "dismissed": 2}
        return [report_out(r) for r in sorted(store.reports.values(), key=lambda r: (order[r.status], -r.created_at))]

    @app.post("/api/admin/reports/{rid}/resolve")
    def resolve(rid: str, body: ResolveIn, me: User = Depends(admin)):
        r = store.reports.get(rid)
        if not r:
            raise HTTPException(404, "Report not found")
        if r.status != "open":
            raise HTTPException(409, "This report is already resolved")
        if body.action == "hide_study":
            if r.kind != "study":
                raise HTTPException(400, "Only a reported questionnaire can be hidden")
            study_or_404(r.target_id).hidden = True
        elif body.action == "delete_comment":
            if r.kind != "comment":
                raise HTTPException(400, "Only a reported comment can be deleted")
            store.comments.pop(r.target_id, None)
        r.status = "dismissed" if body.action == "dismiss" else "actioned"
        log(me, f"report_{body.action}", r.target_id, body.reason)
        return report_out(r)

    # ---- messages ----
    @app.get("/api/admin/messages")
    def messages(me: User = Depends(admin)):
        return [asdict(m) for m in sorted(store.contacts.values(), key=lambda m: (m.resolved, -m.created_at))]

    @app.post("/api/admin/messages/{mid}/resolve")
    def resolve_message(mid: str, body: Reason, me: User = Depends(admin)):
        m = store.contacts.get(mid)
        if not m:
            raise HTTPException(404, "Message not found")
        m.resolved = True
        log(me, "resolve_message", m.id, body.reason)
        return asdict(m)

    # ---- ads ----
    @app.get("/api/admin/ads")
    def list_ads(me: User = Depends(admin)):
        claims = {}
        for (_, ad_id, _) in store.ad_claims:
            claims[ad_id] = claims.get(ad_id, 0) + 1
        return [{**a, "claims": claims.get(a["id"], 0)} for a in store.ads.values()]

    @app.post("/api/admin/ads")
    def create_ad(body: AdIn, me: User = Depends(admin)):
        aid = store.new_id("ad-")  # sample ads are ad1..ad6; never collide with them
        store.ads[aid] = {"id": aid, **body.model_dump(), "active": True}
        log(me, "create_ad", aid, body.sponsor)
        return store.ads[aid]

    @app.put("/api/admin/ads/{aid}")
    def update_ad(aid: str, body: AdPatch, me: User = Depends(admin)):
        ad = store.ads.get(aid)
        if not ad:
            raise HTTPException(404, "Ad not found")
        ad.update(body.model_dump(exclude_none=True))
        log(me, "update_ad", aid, ", ".join(body.model_dump(exclude_none=True)))
        return ad

    # ---- audit ----
    @app.get("/api/admin/audit")
    def audit(me: User = Depends(admin)):
        return [audit_out(e) for e in store.audit[::-1][:200]]
