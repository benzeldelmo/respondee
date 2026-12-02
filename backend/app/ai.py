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
2. "Draft Summary of Findings" - numbered findings in research-paper style, one per question.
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


IMPORT_PROMPT = """You turn a research questionnaire into a form, like Google Forms.
Read the document{source} and return ONLY JSON:
{{"title": "the study title if one is written, else empty",
  "questions": [{{"type": one of {types},
                 "text": "the question, without its number",
                 "description": "helper text printed with it, else empty",
                 "required": true unless the document marks it optional,
                 "options": [choices for mc, checkbox, dropdown; column labels for grids],
                 "rows": [row labels for mc_grid and checkbox_grid],
                 "scale_min": 0 or 1, "scale_max": 2 to 10, "min_label": "", "max_label": "",
                 "allow_other": true when an "Others, please specify" choice is listed}}]}}
Rules: a 5-point agree/disagree statement is "likert". Any other numbered scale is "scale".
Pick one answer -> "mc" (or "dropdown" if more than 10 choices); pick all that apply -> "checkbox".
A table of statements rated on the same columns -> "mc_grid". Star ratings -> "rating".
Write-in answers -> "text" (short) or "paragraph" (long). Dates -> "date", times -> "time".
Skip consent text, instructions and section headings that are not questions. Keep the original wording and order.
{body}"""

_DRAFT_KEYS = {"description": "", "required": True, "options": [], "rows": [], "scale_min": 1, "scale_max": 5,
               "min_label": "", "max_label": "", "allow_other": False}


def clean_questions(raw) -> list[dict]:
    """Keep the AI's drafts that make valid questions, in the shape the study form sends. At most 50."""
    from . import questions as qtypes
    from .store import Question
    out = []
    for item in raw if isinstance(raw, list) else []:
        if not isinstance(item, dict) or item.get("type") not in qtypes.TYPES:
            continue
        text = str(item.get("text") or "").strip()[:300]
        if not text:
            continue
        d = {"type": item["type"], "text": text}
        for k, default in _DRAFT_KEYS.items():
            v = item.get(k, default)
            if isinstance(default, list):
                v = list(dict.fromkeys(str(x).strip()[:120] for x in v if str(x).strip())) if isinstance(v, list) else []
            elif isinstance(default, bool):
                v = v if isinstance(v, bool) else default
            elif isinstance(default, int):
                v = v if type(v) is int else default
            else:
                v = str(v or "").strip()[:40 if k.endswith("label") else 500]
            d[k] = v
        t = d["type"]
        if t not in qtypes.CHOICE + qtypes.GRID:
            d["options"] = []
        if t not in qtypes.GRID:
            d["rows"] = []
        if t != "scale":
            d.update(scale_min=1, scale_max=5, min_label="", max_label="")
        if t != "mc":
            d["allow_other"] = False
        if qtypes.definition_error(Question(id="x", **d)):
            continue
        out.append({"type": t, "text": text, **{k: d[k] for k in ("options", "required", "description", "rows", "scale_min",
                                                                    "scale_max", "min_label", "max_label", "allow_other")}})
        if len(out) == 50:
            break
    return out


def questions_from_document(data: bytes | None, mime: str | None, text: str | None) -> dict:
    """Ask Gemini to read a PDF (or pasted text) and draft the questionnaire. Returns {title, questions}."""
    from google.genai import types
    from . import questions as qtypes
    source = " (attached PDF)" if data else " below"
    prompt = IMPORT_PROMPT.format(source=source, types=json.dumps(list(qtypes.TYPES)),
                                  body="" if data else f"\nDocument:\n{text}")
    contents = [types.Part.from_bytes(data=data, mime_type=mime), prompt] if data else prompt
    try:
        resp = _generate(contents=contents, config={"response_mime_type": "application/json"})
        parsed = json.loads(resp.text)
    except AIError:
        raise
    except Exception as e:
        raise AIError(str(e)) from e
    if not isinstance(parsed, dict):
        raise AIError("AI returned the wrong shape")
    return {"title": str(parsed.get("title") or "").strip()[:150], "questions": parsed.get("questions") or []}
