"""Password hashing and one-use reset tokens. Standard library only; data lives in memory."""
import hashlib
import hmac
import secrets

RESET_SECONDS = 30 * 60


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"scrypt${salt.hex()}${digest.hex()}"


def check_password(password: str, stored: str | None) -> bool:
    if not stored:
        return False
    _, salt_hex, digest_hex = stored.split("$")
    digest = hashlib.scrypt(password.encode(), salt=bytes.fromhex(salt_hex), n=2**14, r=8, p=1)
    return hmac.compare_digest(digest, bytes.fromhex(digest_hex))


def new_reset_token(store, user_id: str, now: float) -> str:
    token = secrets.token_urlsafe(24)
    store.reset_tokens[token] = {"user_id": user_id, "expires_at": now + RESET_SECONDS, "used": False}
    return token


def use_reset_token(store, token: str, now: float) -> str | None:
    entry = store.reset_tokens.get(token)
    if not entry or entry["used"] or now > entry["expires_at"]:
        return None
    entry["used"] = True
    return entry["user_id"]
