"""Sign in with Google, plus a demo mode for local development and tests."""
import os
import secrets


def google_client_id() -> str | None:
    return os.environ.get("GOOGLE_CLIENT_ID") or None


def dev_auth_enabled() -> bool:
    flag = os.environ.get("RESPONDEE_DEV_AUTH")
    if flag is not None:
        return flag == "1"
    return google_client_id() is None


def verify_google(credential: str) -> dict:
    """Verify a Google ID token and return its claims. Raises ValueError on any failure."""
    from google.auth.transport import requests as grequests
    from google.oauth2 import id_token

    client_id = google_client_id()
    if not client_id:
        raise ValueError("Google sign-in is not configured")
    try:
        return id_token.verify_oauth2_token(credential, grequests.Request(), client_id)
    except Exception as e:  # expired, wrong audience, bad signature, network
        raise ValueError(str(e)) from e


def new_session_token() -> str:
    return secrets.token_urlsafe(24)


def is_admin(user) -> bool:
    """Admins are listed by email in RESPONDEE_ADMIN_EMAILS (comma-separated, case-insensitive)."""
    allowed = {e.strip().lower() for e in os.environ.get("RESPONDEE_ADMIN_EMAILS", "").split(",") if e.strip()}
    return bool(user) and user.email.lower() in allowed
