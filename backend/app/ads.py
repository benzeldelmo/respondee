"""Rewarded ads: watch a short student-related ad, earn a token.
Everyone sees the same ads; no profile data is used to pick them."""
import time

REWARD = 1  # tokens per watched ad
SECONDS = 15  # minimum watch time, checked on the server
DAILY_CAP = 5  # paid ads per student per day
KIND = "ad"

# Sample sponsors for the prototype. Real partners replace these.
SAMPLE_ADS = [
    {"id": "ad1", "sponsor": "Campus Print Hub", "title": "Research paper binding in 24 hours", "body": "Hardbound and softbound copies, ready for your defense."},
    {"id": "ad2", "sponsor": "Quiet Corner Study Cafe", "title": "Reserve a quiet study room", "body": "Group rooms with whiteboards, open until midnight."},
    {"id": "ad3", "sponsor": "StatsHelp Tutors", "title": "Stuck on your statistics chapter?", "body": "One-on-one sessions on SPSS, Excel and weighted means."},
    {"id": "ad4", "sponsor": "ReadyNotes", "title": "Notebooks made for research", "body": "Grid pages for field notes, interview logs and drafts."},
    {"id": "ad5", "sponsor": "Career Fair Week", "title": "Meet employers on campus", "body": "Bring your resume. Internships and first jobs for graduating students."},
    {"id": "ad6", "sponsor": "LinguaLab", "title": "Proofreading for your manuscript", "body": "Grammar and format checks before you submit."},
]
def seed(store) -> None:
    """Load the sample sponsors into the store, where admins can edit them."""
    for a in SAMPLE_ADS:
        store.ads.setdefault(a["id"], {**a, "active": True})


def active(store) -> list[dict]:
    return [a for a in store.ads.values() if a["active"]]


def get(store, ad_id: str) -> dict | None:
    """An ad students can watch: it exists and is turned on."""
    ad = store.ads.get(ad_id)
    return ad if ad and ad["active"] else None


def day(t: float | None = None) -> int:
    """Calendar day in Philippine time (UTC+8), so the cap resets at local midnight."""
    return int(((time.time() if t is None else t) + 8 * 3600) // 86400)
