"""Study stimuli: photos and one 3D model a researcher attaches so respondents can rate them."""
import base64
import binascii
import re

MAX_PHOTOS = 5
MAX_MODELS = 1
PHOTO_MAX = 400_000  # bytes after decoding, same limit as profile photos
MODEL_MAX = 5 * 1024 * 1024

PHOTO_RE = re.compile(r"^data:image/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$")
MODEL_RE = re.compile(r"^data:[\w./+-]+;base64,([A-Za-z0-9+/=]+)$")
PHOTO_MAGIC = {"png": lambda b: b.startswith(b"\x89PNG"), "jpeg": lambda b: b.startswith(b"\xff\xd8"),
               "webp": lambda b: b[:4] == b"RIFF" and b[8:12] == b"WEBP"}


def _decode(pattern, data_url: str):
    m = pattern.match(data_url)
    if not m:
        return None
    try:
        return base64.b64decode(m.group(m.re.groups), validate=True)
    except binascii.Error:
        return None


def check(kind: str, name: str, data_url: str) -> str | None:
    """Why a stimulus can't be attached, or None."""
    if kind == "photo":
        m = PHOTO_RE.match(data_url)
        raw = _decode(PHOTO_RE, data_url)
        if not m or raw is None or not PHOTO_MAGIC[m.group(1)](raw):
            return "That image couldn't be read"
        if len(raw) > PHOTO_MAX:
            return "Photo is too large"
        return None
    if kind == "model":
        if not name.lower().endswith(".glb"):
            return "3D model must be a .glb file"
        raw = _decode(MODEL_RE, data_url)
        if raw is None or not raw.startswith(b"glTF"):
            return "That 3D model couldn't be read"
        if len(raw) > MODEL_MAX:
            return "3D model is too large (5 MB max)"
        return None
    return "Unknown stimulus type"


def count_error(existing: list[dict], kind: str) -> str | None:
    """Why one more stimulus of this kind won't fit, or None."""
    n = sum(1 for s in existing if s["kind"] == kind)
    if kind == "photo" and n >= MAX_PHOTOS:
        return f"A study can have up to {MAX_PHOTOS} photos"
    if kind == "model" and n >= MAX_MODELS:
        return "A study can have one 3D model"
    return None
