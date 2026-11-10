"""Gemini calls. Only the backend talks to Gemini; the key never reaches the browser."""
import json
import os

from google import genai

from .profile import FIELDS, LANGUAGES, LEVELS, SENSITIVE, TRAITS

DEFAULT_CRITERIA = {"courses": [], "year_levels": [], "age_min": None, "age_max": None, "sex": [],
                    "programs": [], "levels": [], "traits_any": [], "employed": None, "languages_any": [],
                    "public_only": None, "sensitive": {}}
_ALLOWED = {"programs": FIELDS, "levels": LEVELS, "traits_any": TRAITS, "languages_any": LANGUAGES}

PARSE_PROMPT = """Convert this research eligibility description into JSON with exactly these keys:
"courses": list of full course names (e.g. "BS Information Technology"), empty if any course;
"year_levels": list of integers 1-6, empty if any year;
"age_min": integer or null; "age_max": integer or null;
"sex": list of "M"/"F", empty if any;
"programs": fields of study from {fields}, empty if any;
"levels": from ["Undergraduate", "Graduate"], empty if any;
"traits_any": student types from {traits}, empty if any;
"employed": true, false, or null if not mentioned;
"languages_any": from {languages}, empty if any;
"public_only": true only if the text asks for public universities, else null;
"sensitive": {{}} unless the text asks about civil status, PWD, Indigenous Peoples or supporting others; then
  an object like {{"civil_status": ["Married"]}} using values {sensitive}.
Return only the JSON object.

Description: {text}"""

SUMMARY_PROMPT = """You are helping a university student researcher understand survey results.
Below are the study title, abstract and statistics that were ALREADY COMPUTED by the system.
Write two short sections in plain language:
1. "Summary" - what the numbers show, 3-5 sentences.
2. "Draft Summary of Findings" - numbered findings in thesis style, one per question.
Use only the numbers given. Do not invent statistics, tests or percentages.
Write plain text with simple markdown (### headings, **bold**, numbered lists). Never use LaTeX or $ signs.

{payload}"""


class AIError(Exception):
    pass


def _client():
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        raise AIError("GEMINI_API_KEY is not set")
    return genai.Client(api_key=key)


_RETRYABLE = ("503", "UNAVAILABLE", "429", "RESOURCE_EXHAUSTED")


def _generate(**kwargs):
    """Call Gemini, retrying twice on overload or rate-limit errors (free tier spikes)."""
    import time
    client = _client()  # keep a reference: the SDK closes an unreferenced client mid-request
    for attempt in range(3):
        try:
            return client.models.generate_content(model=_model(), **kwargs)
        except Exception as e:
            if attempt == 2 or not any(code in str(e) for code in _RETRYABLE):
                raise
            time.sleep(2 * (attempt + 1))


def _model() -> str:
    return os.environ.get("GEMINI_MODEL", "gemini-3.5-flash")


def parse_eligibility(text: str) -> dict:
    try:
        resp = _generate(
            contents=PARSE_PROMPT.format(text=text, fields=json.dumps(FIELDS), traits=json.dumps(TRAITS),
                                        languages=json.dumps(LANGUAGES), sensitive=json.dumps(SENSITIVE)),
            config={"response_mime_type": "application/json"},
        )
        data = json.loads(resp.text)
    except AIError:
        raise
    except Exception as e:  # network, quota, bad JSON
        raise AIError(str(e)) from e
    if not isinstance(data, dict):
        raise AIError("AI returned the wrong shape")
    out = {**DEFAULT_CRITERIA, **{k: v for k, v in data.items() if k in DEFAULT_CRITERIA}}
    ok = (
        isinstance(out["courses"], list) and all(isinstance(c, str) for c in out["courses"])
        and isinstance(out["year_levels"], list) and all(isinstance(y, int) for y in out["year_levels"])
        and isinstance(out["sex"], list) and all(isinstance(s, str) for s in out["sex"])
        and all(out[k] is None or isinstance(out[k], int) for k in ("age_min", "age_max"))
    )
    if not ok:
        raise AIError("AI returned the wrong shape")
    # The newer keys are cleaned rather than rejected: unknown values are dropped.
    for key, allowed in _ALLOWED.items():
        out[key] = [v for v in out[key] if v in allowed] if isinstance(out[key], list) else []
    out["employed"] = out["employed"] if isinstance(out["employed"], bool) else None
    out["public_only"] = True if out["public_only"] is True else None
    sens = out["sensitive"] if isinstance(out["sensitive"], dict) else {}
    out["sensitive"] = {k: [v for v in vals if v in SENSITIVE[k]] for k, vals in sens.items()
                        if k in SENSITIVE and isinstance(vals, list)}
    out["sensitive"] = {k: v for k, v in out["sensitive"].items() if v}
    return out


def summarize(payload: dict) -> str:
    try:
        resp = _generate(
            contents=SUMMARY_PROMPT.format(payload=json.dumps(payload, indent=1))
        )
        text = (resp.text or "").strip()
    except AIError:
        raise
    except Exception as e:
        raise AIError(str(e)) from e
    if not text:
        raise AIError("AI returned an empty answer")
    return text
