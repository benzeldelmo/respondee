"""Mask personal identifiers in free text before it leaves Respondee for a third party (the AI provider)."""
import re

_MASKS = [
    (re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+"), "[email]"),
    (re.compile(r"https?://\S+|www\.\S+"), "[link]"),
    (re.compile(r"(?<!\d)(?:\+?63|0)9\d{2}[\s-]?\d{3}[\s-]?\d{4}(?!\d)"), "[phone]"),  # PH mobile numbers
    (re.compile(r"(?<!\d)\d{2}-\d{4,6}(?!\d)"), "[id number]"),  # student numbers like 21-12345
    (re.compile(r"(?<!\d)\d{7,}(?!\d)"), "[number]"),  # any other long number
]


def redact(text: str) -> str:
    for pattern, mask in _MASKS:
        text = pattern.sub(mask, text)
    return text
