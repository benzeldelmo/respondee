"""Demo seed data. Every seeded response is marked sample=True and shown as "Sample data" in the UI."""
import base64
import os
import random
import time
from pathlib import Path
from datetime import date, timedelta

from . import matching, tokens
from .communities import community_of
from .passwords import hash_password
from .profile import program_field_for
from .universities import STATIC


def _colleges(campus: str) -> list[dict]:
    cat = STATIC["batstate-u.edu.ph"]["catalog"]
    return next((c["colleges"] for c in cat if c["name"] == campus), [])
from .store import Comment, ContactMessage, Question, Report, Response, Store, Study, UniversityRequest, User

ANY = {"courses": [], "year_levels": [], "age_min": None, "age_max": None, "sex": [],
       "programs": [], "levels": [], "traits_any": [], "employed": None, "languages_any": [],
       "public_only": None, "sensitive": {}}
COURSES = ["BS Information Technology", "BS Computer Science", "BS Nursing", "Bachelor of Secondary Education", "BS Business Administration"]
FIRST = ["Aira", "Bea", "Carlo", "Dani", "Enzo", "Faye", "Gab", "Hans", "Ina", "Jem", "Kyla", "Luis", "Mae",
         "Nico", "Oli", "Pia", "Quin", "Rafa", "Sam", "Tin", "Uly", "Vince", "Wen", "Xian", "Yna", "Zed",
         "Alex", "Bryan", "Cess", "Dom"]
LAST = ["Reyes", "Santos", "Cruz", "Bautista", "Garcia", "Mendoza", "Torres", "Ramos", "Aquino", "Castillo"]

COMMENTS = [
    "Done! Good luck with your research 🙏", "Answered, took me 4 minutes.", "Interesting topic!",
    "Can 2nd years join next time?", "Shared this with our block GC.", "Done po!",
    "Nice questions, very relatable.", "Hope you reach your target soon!",
]


# Where each seeded program sits in the BatStateU catalog (campus, college)
PLACEMENT = {
    "BS Information Technology": ("Alangilan", "College of Informatics and Computing Sciences"),
    "BS Computer Science": ("Alangilan", "College of Informatics and Computing Sciences"),
    "BS Nursing": ("Pablo Borbon", "College of Nursing and Allied Health"),
    "Bachelor of Secondary Education": ("Pablo Borbon", "College of Teacher Education"),
    "BS Business Administration": ("Pablo Borbon", "College of Accountancy, Business, Economics and International Hospitality Management"),
}
PLACES = [("Batangas City", "Batangas"), ("Lipa City", "Batangas"), ("Tanauan City", "Batangas"),
          ("Santo Tomas City", "Batangas"), ("Calaca City", "Batangas")]
CROWD_TRAITS = [["Full-time student"], ["Working student"], ["Full-time student", "Scholar"],
                ["Full-time student", "Student leader"], ["Part-time student", "Working student"]]


WORK = {"type": "Part-time", "industry": "IT", "support": "Combination"}


def _person(store: Store, uid: str, name: str, course: str, year: int, age: int, sex: str, interests,
            traits=None, i: int = 0):
    traits = traits or ["Full-time student"]
    city, province = PLACES[i % len(PLACES)]
    campus, college = PLACEMENT.get(course, ("Pablo Borbon", "College of Arts and Sciences"))
    today = date.today().replace(day=min(date.today().day, 28))
    birth = today.replace(year=today.year - age) - timedelta(days=30 + (i * 37) % 300)  # exactly `age` years old
    u = User(id=uid, email=f"{uid}@g.batstate-u.edu.ph", name=name, profile={
        "age": age, "birth_date": birth.isoformat(), "sex": sex, "city": city, "province": province, "region": "CALABARZON",
        "campus": campus, "college": college, "program_other": course not in sum((c["programs"] for c in _colleges(campus)), []),
        "program": course, "program_field": program_field_for(course), "year_level": year,
        "traits": traits, "interests": interests, "languages": ["Filipino", "English"],
        "answered_before": True, "conducted_before": False, "more_done": True,
        "employment": WORK if "Working student" in traits else None, "enrollment": None, "household": None,
    })
    u.community = community_of(u.email)
    store.users[uid] = u
    return u


ASSETS = Path(__file__).resolve().parent.parent / "seed_assets"  # sources and how they were made: seed_assets/src


def _stimulus(store: Store, kind: str, filename: str, mime: str, name: str) -> dict:
    data = base64.b64encode((ASSETS / filename).read_bytes()).decode()
    return {"id": store.new_id("st"), "kind": kind, "name": name, "data_url": f"data:{mime};base64,{data}"}


def _study(store: Store, owner: User, now: float, hours_ago: float, **kw) -> Study:
    budget = kw.pop("budget")
    tokens.debit(store, owner.id, budget, "hold", f"Set aside for: {kw['title']}")
    s = Study(id=store.new_id("s"), owner_id=owner.id, budget=budget, held=budget,
              reward=budget // kw["required_respondents"], created_at=now - hours_ago * 3600,
              community=owner.community, **kw)
    store.studies[s.id] = s
    return s


def _answer(rng: random.Random, q: Question, lean: int):
    if q.type == "mc":
        return rng.choices(q.options, weights=[len(q.options) - i if lean > 0 else i + 1
                                               for i in range(len(q.options))])[0]
    if q.type == "likert":
        return max(1, min(5, round(rng.gauss(3 + lean * 0.8, 0.9))))
    return rng.choice(TEXT_ANSWERS)


TEXT_ANSWERS = [
    "Turning off notifications and putting my phone in my bag.", "Studying in the library with friends.",
    "Pomodoro timer, 25 minutes then a short break.", "Music without lyrics.",
    "Studying early in the morning before classes.", "Deleting TikTok during exam week.",
    "Writing a to-do list first.", "A quiet place and coffee.",
]


def _respond(store, rng, study, user, status="valid", answers=None, duration=None, flags=None):
    answers = answers or {q.id: _answer(rng, q, rng.choice([1, 1, 0, -1])) for q in study.questions}
    r = Response(id=store.new_id("r"), study_id=study.id, user_id=user.id, answers=answers,
                 duration_seconds=duration or round(rng.uniform(90, 400), 1), flags=flags or [],
                 status=status, sample=True, ai_ok=True)  # fictional sample answers
    store.responses[r.id] = r
    if status == "valid":
        study.held -= study.reward
        tokens.credit(store, user.id, study.reward, "reward", f"Answered: {study.title}")


def _in_days(n: int) -> str:
    """Deadlines relative to today, so the seeded studies never show as already closed."""
    return (date.today() + timedelta(days=n)).isoformat()


def seed(store: Store) -> None:
    rng = random.Random(42)
    now = time.time()
    # demo: BatStateU runs on a pilot license, so the official mark shows
    store.licenses["batstate-u.edu.ph"] = {"tier": "pilot", "until": (date.today() + timedelta(days=180)).isoformat()}
    demo = _person(store, "demo-researcher", "Maiki Kin Tos", "BS Information Technology", 4, 21, "F",
                   ["Information Technology", "Education"])
    demo.email = "researcher@g.batstate-u.edu.ph"
    tokens.credit(store, demo.id, 140, "welcome", "Demo account")

    crowd = [_person(store, f"student{i}", f"{FIRST[i]} {LAST[i % len(LAST)]}", "BS Information Technology",
                     3, rng.randint(19, 22), rng.choice("MF"), ["Information Technology"],
                     traits=CROWD_TRAITS[i % len(CROWD_TRAITS)], i=i) for i in range(30)]
    # Demo-day respondent: a 3rd-year IT student who still has questionnaires to answer
    respondent = _person(store, "demo-respondent", "Shea Ramos", "BS Information Technology", 3, 20, "F",
                         ["Information Technology", "Health Sciences", "Business and Management"], i=7)
    respondent.email = "respondent@g.batstate-u.edu.ph"
    tokens.credit(store, respondent.id, 20, "welcome", "Demo account")

    owners = [
        _person(store, "owner-jonas", "Jonas Dela Cruz", "BS Nursing", 3, 21, "M", ["Health Sciences"]),
        _person(store, "owner-ana", "Ana Villanueva", "Bachelor of Secondary Education", 4, 22, "F", ["Education"]),
        _person(store, "owner-carlo", "Carlo Mendoza", "BS Business Administration", 4, 22, "M", ["Business and Management"]),
        _person(store, "owner-paolo", "Paolo Santos", "BS Computer Science", 4, 21, "M", ["Information Technology"]),
    ]
    for o in owners:
        tokens.credit(store, o.id, 200, "welcome", "Demo account")

    main = _study(store, demo, now, 2,
        title="Social media use and study habits of IT students",
        abstract="This study looks at how much time 3rd-year IT students at BatStateU spend on social media "
                 "during study hours, which platforms they use, and how they rate its effect on their focus.",
        category="Information Technology", deadline=_in_days(10), required_respondents=30, budget=60,
        eligibility_text="3rd-year IT students aged 19-22",
        criteria={**ANY, "courses": ["BS Information Technology"], "year_levels": [3], "age_min": 19, "age_max": 22},
        caption="Need 5 more 3rd-year IT folks for my research! Takes about 4 minutes, promise.",
        questions=[
            Question("q1", "mc", "How many hours a day do you spend on social media?",
                     ["Less than 1", "1 to 3", "3 to 5", "More than 5"]),
            Question("q2", "mc", "Which platform do you use most while studying?",
                     ["Facebook", "TikTok", "YouTube", "Instagram", "X"]),
            Question("q3", "likert", "I check social media while studying."),
            Question("q4", "likert", "Social media distracts me from finishing school tasks."),
            Question("q5", "likert", "I use social media to help me study (groups, tutorials)."),
            Question("q6", "text", "What helps you stay focused while studying?"),
        ])
    for u in crowd[:23]:
        _respond(store, rng, main, u)
    fast = {q.id: _answer(rng, q, 1) for q in main.questions}
    _respond(store, rng, main, crowd[23], "flagged", fast, 12.0, ["Too fast: 12s vs 105s estimated"])
    same = {**fast, "q3": 3, "q4": 3, "q5": 3}
    _respond(store, rng, main, crowd[24], "flagged", same, 140.0,
             ["Straight-lining: all Likert answers identical"])
    second = _study(store, demo, now, 6,
        title="Online versus face-to-face classes", category="Information Technology",
        abstract="Which class format students prefer, and why.",
        caption="Quick one: online or face-to-face? 2 minutes.", deadline=_in_days(18),
        required_respondents=20, budget=40, eligibility_text="Any student", criteria=dict(ANY),
        questions=[Question("q1", "mc", "Which class format do you prefer?", ["Face-to-face", "Online", "A mix of both"]),
                   Question("q2", "likert", "I focus better in face-to-face classes."),
                   Question("q3", "likert", "Online classes save me time and money.")])
    for u in crowd[:9]:
        _respond(store, rng, second, u)

    others = [
        (owners[2], 3, dict(title="Working students and academic load", category="Business and Management",
            abstract="How working students balance paid work with their class load, and what helps them keep up.",
            caption="Working while studying? I'd love to hear how you manage. 3 minutes, anonymous.",
            deadline=_in_days(28), required_respondents=20, budget=60,
            criteria_extra={"traits_any": ["Working student"], "employed": True}, eligibility_text="Working students",
            questions=[Question("q1", "mc", "How many hours do you work in a typical week?", ["Under 10", "10 to 20", "21 to 30", "Over 30"]),
                       Question("q2", "likert", "My job makes it hard to finish school requirements on time."),
                       Question("q3", "likert", "My employer is flexible with my class schedule.")])),
        (owners[0], 5, dict(title="Sleep quality during exam week", category="Health Sciences",
            abstract="How well do BatStateU students sleep during exam week, and how stressed do they feel?",
            caption="How did you sleep during finals? Anonymous, 5 minutes.", deadline=_in_days(15),
            required_respondents=20, budget=60,
            questions=[Question("q1", "mc", "Average hours of sleep during exam week?", ["Under 4", "4 to 6", "6 to 8", "Over 8"]),
                       Question("q2", "likert", "I felt rested during exam week."),
                       Question("q3", "likert", "Stress kept me awake at night."),
                       Question("q4", "text", "What helps you sleep before an exam?")])),
        (owners[1], 20, dict(title="Commute time and class attendance", category="Education",
            abstract="Does a long commute affect how often students are late or absent?",
            caption="Commuters, this one's for you. 3 minutes!", deadline=_in_days(8),
            required_respondents=10, budget=40,
            questions=[Question("q1", "mc", "How long is your commute one way?", ["Under 30 min", "30 to 60 min", "Over 1 hour"]),
                       Question("q2", "likert", "My commute makes me late to class."),
                       Question("q3", "likert", "I have skipped class because of the commute.")])),
        (owners[2], 30, dict(title="How students spend their weekly allowance", category="Business and Management",
            abstract="A look at budgeting habits: food, load, transport and savings.",
            caption="Quick money survey for our marketing class. No names collected.", deadline=_in_days(22),
            required_respondents=15, budget=45,
            questions=[Question("q1", "mc", "Weekly allowance range?", ["Under 500", "500 to 1000", "1000 to 2000", "Over 2000"]),
                       Question("q2", "mc", "Biggest expense?", ["Food", "Load and data", "Transport", "School supplies"]),
                       Question("q3", "likert", "I save part of my allowance every week.")])),
        (owners[3], 8, dict(title="Use of AI tools in programming classes", category="Computer Science",
            criteria_extra={"programs": ["Information Technology", "Computer Science"]},
            eligibility_text="IT and Computer Science students",
            abstract="How students use AI assistants for coding work, and whether they feel it helps them learn.",
            caption="Do you use AI for your coding labs? Honest answers only, it's anonymous.", deadline=_in_days(25),
            required_respondents=25, budget=75,
            questions=[Question("q1", "mc", "How often do you use AI tools for programming?", ["Never", "Sometimes", "Often", "Every lab"]),
                       Question("q2", "likert", "AI tools help me understand code better."),
                       Question("q3", "likert", "I could finish my labs without AI tools."),
                       Question("q4", "text", "What do you use AI tools for the most?")])),
    ]
    # Studies with stimuli: respondents rate a prototype they can see (photos) or turn around (3D model)
    others += [
        (owners[3], 3, dict(title="Rate our canteen pre-order app prototype", category="Information Technology",
            abstract="KainNa lets students order canteen meals ahead and pick them up at a set time. "
                     "We want first impressions of three prototype screens before we build it.",
            caption="Three screens from our capstone app. Would you use this instead of lining up?", deadline=_in_days(24),
            required_respondents=20, budget=60,
            stimuli=[_stimulus(store, "photo", "canteen-menu.png", "image/png", "Menu screen.png"),
                     _stimulus(store, "photo", "canteen-cart.png", "image/png", "Cart and pick-up time.png"),
                     _stimulus(store, "photo", "canteen-ready.png", "image/png", "Order ready screen.png")],
            questions=[Question("q1", "likert", "The menu screen is easy to understand."),
                       Question("q2", "likert", "Choosing a pick-up time is clear."),
                       Question("q3", "mc", "Would you use this instead of lining up?", ["Yes", "Maybe", "No"]),
                       Question("q4", "text", "What would you change first?")])),
        (owners[2], 5, dict(title="Smart plant watering kit: rate the prototype design", category="Engineering",
            abstract="An Arduino Uno reads a soil moisture sensor and runs a small pump when the soil is dry. "
                     "Turn the 3D model around and tell us how it looks before we build the enclosure.",
            caption="Help us out! Spin the board around and rate the design before we build it.", deadline=_in_days(26),
            required_respondents=15, budget=45,
            stimuli=[_stimulus(store, "model", "arduino-uno.glb", "model/gltf-binary", "arduino-uno.glb")],
            questions=[Question("q1", "likert", "The board layout looks easy to wire up."),
                       Question("q2", "likert", "I would trust this kit to water my plants."),
                       Question("q3", "mc", "Where would you use it?", ["Dorm room", "Home garden", "Campus greenhouse", "I wouldn't"]),
                       Question("q4", "text", "What should the enclosure protect most?")])),
    ]
    studies = [main, second]
    for owner, hours, kw in others:
        extra = kw.pop("criteria_extra", {})
        s = _study(store, owner, now, hours, eligibility_text=kw.pop("eligibility_text", "Any student"),
                   criteria={**ANY, **extra}, **kw)
        pool = [u for u in crowd if matching.match(u, s.criteria)[0] == "eligible"]  # only students who qualify answer
        for u in rng.sample(pool, min(len(pool), rng.randint(3, 8))):
            _respond(store, rng, s, u)
        studies.append(s)

    for s in studies:
        s.hearts = {u.id for u in rng.sample(crowd, rng.randint(3, 25))}
        for i, text in enumerate(rng.sample(COMMENTS, rng.randint(1, 4))):
            c = Comment(id=store.new_id("c"), study_id=s.id, user_id=rng.choice(crowd).id, text=text,
                        created_at=s.created_at + 600 * (i + 1))
            store.comments[c.id] = c

    # Admin side: one account and a little work waiting for it
    admin = User(id="admin", email="admin@g.batstate-u.edu.ph", name="Respondee Admin")
    admin.community = community_of(admin.email)
    store.users[admin.id] = admin
    rid = store.new_id("ureq")
    store.uni_requests[rid] = UniversityRequest(rid, "jamie@dlsu.edu.ph", "dlsu.edu.ph", "De La Salle University",
                                                "Manila campus, psychology department", "pending", now - 5400)
    rep = store.new_id("rep")
    store.reports[rep] = Report(rep, crowd[0].id, "study", studies[-1].id, "misleading",
                                "Says 5 minutes but it took me 20.", "open", now - 3600)
    # Demo-day logins: the password comes from the environment, never the (public) repo
    demo_password = os.environ.get("RESPONDEE_DEMO_PASSWORD")
    if demo_password:
        demo.password_hash = admin.password_hash = respondent.password_hash = hash_password(demo_password)

    msg = store.new_id("m")
    store.contacts[msg] = ContactMessage(msg, "Paolo Garcia", "paolo@g.batstate-u.edu.ph", "Research help",
                                         "How do I get more respondents from other colleges?", now - 7200)
