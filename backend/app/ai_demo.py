"""Fixed AI output for the demo. Shapes match what ai.py returns; every response is labelled demo."""
from . import ai

_CRITERIA = {**ai.DEFAULT_CRITERIA, "courses": ["BS Information Technology"], "year_levels": [3],
             "age_min": 19, "age_max": 22}

_RAW_QUESTIONS = [
    {"type": "mc", "text": "Do you study at night?", "options": ["Yes", "No"]},
    {"type": "likert", "text": "I check social media while studying."},
    {"type": "text", "text": "Anything else you want to add?"},
]

_SUMMARY = ("Demo output, not a real analysis. Most respondents in this sample say they study at night, "
            "and agree that they check social media while studying. Responses are too few to draw conclusions. "
            "This is AI-generated interpretation, demo build.")


def criteria() -> dict:
    return {**_CRITERIA, "demo": True}


def questions() -> dict:
    return {"title": "Sample questionnaire", "questions": ai.clean_questions(_RAW_QUESTIONS), "demo": True}


def summary() -> str:
    return _SUMMARY
