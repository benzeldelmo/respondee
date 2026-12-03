# Respondee: demo day script (5 min pitch + 5 min Q&A)

Order: problem, target users, solution, live demo (key features and AI woven in), technical implementation, impact.
The whole talk follows one student researcher, Maiki. Every feature is shown as a step in Maiki's thesis.

**The elevator pitch (memorise this one):**
> "Respondee helps student researchers get the *right* respondents and *trustworthy* answers, so their thesis findings hold up. Not just more responses. Better data."

---

## The personas

**Maiki Kin Tos, the researcher (main persona).**
4th-year BS Information Technology student. Thesis: *"Social media use and study habits of IT students."* Needs 30 qualified respondents: IT students, 3rd year. Has two weeks before the defense.
- Today: posts the link in group chats, begs friends, messages strangers.
- Gets answers from people who don't fit the criteria, and some who clicked the same answer for every question in 10 seconds.
- Fear: the panel asks, *"How do you know your respondents are valid?"*

**Jess, the respondent.**
3rd-year BS Information Technology student, 20, a working student. Answers between classes on a phone.
- Today: gets 15 "pasagot naman" messages a week, most for studies she doesn't even qualify for.
- Wants: only studies meant for her, and something back for her time.

Use the persona names on stage. "Maiki needs…", "Jess sees…". Judges remember people, not features.

---

## Timing at a glance

| Time | Section | Rubric item covered |
|---|---|---|
| 0:00 – 0:35 | Hook and problem | Problem |
| 0:35 – 0:55 | Who it's for and the solution | Target users, proposed solution |
| 0:55 – 3:45 | Live demo: Maiki's thesis | Demonstration, key features, AI integration |
| 3:45 – 4:20 | How it's built | Technical implementation |
| 4:20 – 5:00 | Impact and close | Expected impact and value |

Two people on stage: **Speaker** talks, **Driver** clicks. Driver never talks over the speaker.

---

## 1. Hook and problem (0:00 – 0:35)

**Screen:** landing page, https://respondee-seven.vercel.app

**Speaker:**
"This is Maiki. 4th-year IT. Her thesis needs 30 respondents: 3rd-year IT students.

So she does what every student does. She posts in the group chat. *'Pasagot naman, need na bukas.'*

She gets 30 answers. But 8 aren't IT students. And 3 clicked the same answer for every question, in 10 seconds.

Her thesis now rests on bad data. And at the defense, the panel will ask one question: *how do you know your respondents are valid?*"

*(pause)*

"Finding respondents is hard. Finding the **right** ones, who **actually** answer, is the real problem."

---

## 2. Who it's for and the solution (0:35 – 0:55)

**Speaker:**
"Respondee is for university students: researchers like Maiki, and respondents like Jess.

It's a research feed, like a social app, but every post is a study. Each university is its own closed community, joined with your school email.

Researchers say who they need. Only students who qualify see the study. They earn tokens for real answers. And the researcher gets results they can defend.

Let me show you Maiki's thesis, start to finish."

---

## 3. Live demo: Maiki's thesis (0:55 – 3:45)

**Setup before going on stage:** see the checklist at the end. Two browser windows are already open:
- **Window A, phone size:** Jess, signed in, background questions done.
- **Window B, laptop size:** Maiki, signed in as `researcher@g.batstate-u.edu.ph`.

### Step 1: Maiki says who she needs, in plain words (0:55 – 1:35)

**Driver (Window B):** on **New questionnaire**, scroll to **Who can answer**. Type: *"3rd-year working IT students aged 19–22"*. Press **Interpret with AI** (about 4 seconds). It fills in BS Information Technology, year 3, ages 19–22. Open **More criteria (optional)** to show **Working student** selected.

**Speaker:**
"Maiki doesn't fill in filters. She just describes who she needs, like she'd say it to a friend.

*[AI result appears]*

That's our first AI feature. Gemini turns her sentence into eligibility criteria: year level 3, IT, ages 19 to 22, working students. Maiki checks them and can change any of them. AI suggests. She decides.

She can also import her existing questionnaire from a PDF, and AI drafts the questions for her to review."

*(Driver does not publish. Moves to Window A.)*

### Step 2: Jess sees only what fits her (1:35 – 2:20)

**Driver (Window A):** show Jess's feed. Maiki's study is the first post. Press **Participate**. Scroll to **Before you start**.

**Speaker:**
"This is Jess. Her feed only shows studies she qualifies for. No more 15 random requests a week.

Every post shows the reward and how many slots are left. Researchers set their budget up front, so the tokens are already held. Jess knows she'll be rewarded before she starts.

Before answering, she reads what the study is for, chooses whether Maiki sees her name or stays anonymous, and gives her consent."

**Driver:** tick **I agree to take part**, press **Start · earn 2 tokens**. Answer as fast as possible: first option on questions 1 and 2, **3** on all three rating questions, type "music" in the last box. **Submit answers.**

**Speaker:**
"Now, I'm going to answer this the way some respondents do. Fast. Same answer every time.

*[Submit. Jess sees: "Thanks! Your reward is pending researcher review."]*

Her reward isn't paid yet. Remember this response. We'll see it again."

### Step 3: Maiki's results, and the quality check (2:20 – 3:30)

**Driver (Window B):** My Research → **View results** on "Social media use and study habits". The top shows **3 need your review**. Jess's response is the **last one** in Needs review: two flags, "took 18s" (the seconds vary).

**Speaker:**
"Back to Maiki. Here's the response we just sent, at the bottom. **Flagged twice.** Too fast: about 18 seconds for a questionnaire that takes almost two minutes. And straight-lining: the same answer on every rating question.

Respondee checks every response against how long the questionnaire should take, and for answer patterns. It doesn't delete anything. It flags, and Maiki decides. Approve, or reject.

That's how Maiki answers her panel: every response is checked, and every decision is hers."

**Driver:** press **Reject** on Jess's response (the last one). Scroll down to the charts and weighted means.

**Speaker:**
"Flagged responses are left out of her results until she reviews them. What's left is computed for her: counts, percentages, and the weighted means her Chapter 4 needs."

**Driver:** scroll to **AI interpretation**. Press **Generate AI insights · 3 tokens**, then **Use 3 tokens**. It takes about 5 seconds; keep talking.

**Speaker:**
"Second AI feature. Gemini reads the computed tables and drafts a plain-language summary, even a draft Summary of Findings. It's labelled as AI-generated, and it tells her to check it against the numbers. Every number comes from the system's own statistics. The AI only explains them."

**Driver:** scroll back up to **Export**. Point at the four options. Don't open them.

**Speaker:**
"And she can export a summary report, one answer sheet per respondent, a spreadsheet for Excel or SPSS, or an image for her slides."

### Step 4: one line on trust (3:30 – 3:45)

**Speaker:**
"Everything you saw is guarded by plain rules. Only her university's students can answer. Passwords are hashed. Sensitive answers never reach the researcher. And an admin console reviews new universities, reported studies and users."

---

## 4. How it's built (3:45 – 4:20)

**Screen:** optional single slide, or keep the results page up.

**Speaker:**
"Under the hood:
- A **React** web app, built for phones first, because that's where students answer.
- A **Python FastAPI** backend, with over 220 automated tests.
- **Google Gemini** for the two AI jobs: reading eligibility and explaining results. AI is called only from the server, and its output is always reviewed by a person.
- Matching, quality flags, tokens and statistics are **plain rules**, not AI. So every number is traceable.
- It's live right now on **Vercel**."

---

## 5. Impact and close (4:20 – 5:00)

**Speaker:**
"For researchers like Maiki: qualified respondents, faster, and data she can defend.

For respondents like Jess: only studies meant for her, and a fair reward for her time.

For universities: a stronger research culture. Better theses, better data, and that's quality education, SDG 4.

We started with Maiki's question from the panel: *'How do you know your respondents are valid?'*

With Respondee, she has the answer."

*(pause)*

"Respondee. **Be part of the answer.**"

---

## Q&A prep (5 min)

Answer in two sentences, then stop. If you don't know, say "That's next on our roadmap" only if it really is.

| Likely question | Answer |
|---|---|
| **Why not just Google Forms?** | Forms collects answers. Respondee finds the right respondents, rewards them, and checks answer quality before the data reaches your thesis. |
| **How do you stop fake accounts?** | Sign-up needs a school email from a recognized university, and each university is its own closed community. New universities are approved by an admin. |
| **What if the AI gets the criteria wrong?** | The researcher sees every criterion and can edit it before publishing. AI suggests, people decide. |
| **Can the AI make up results?** | No. Every number is computed by the system. The AI only explains those numbers, and its text is labelled as AI-generated. |
| **How do quality flags work?** | Two rules: answering in under 30% of the expected time, and giving the same answer to every rating-scale question. They're flags, not verdicts. The researcher reviews each one. |
| **Are tokens real money?** | No. Tokens have no cash value. They're rewards inside Respondee, earned by answering and spent to publish your own studies. |
| **How is it sustainable?** | Universities partner with us as their research-respondent platform, and sponsors can run short ads that give students tokens. |
| **What about data privacy?** | Researchers never see sensitive answers, passwords are hashed, and respondents give consent before every study. We designed with the Data Privacy Act of 2012 in mind. |
| **Which AI model?** | Google Gemini 3.5 Flash-Lite, called only from our server. |
| **Is it production-ready?** | It's a working prototype. Next steps: a real database, university sign-in with Google, and a pilot with one college. |
| **Doesn't paying respondents bias the answers?** | The reward is fixed and small, it's paid for any approved answer (not for a particular answer), and the quality checks catch people who rush for tokens. |

**Don't claim:** terms acceptance at sign-up, data download, or account deletion. They aren't built yet.

---

## Before you go on stage (checklist)

**The night before:**
- [ ] Rehearse the full 5 minutes with a timer, twice. Cut words, not steps.
- [ ] Note the demo password for `researcher@g.batstate-u.edu.ph`. Get it from the team, never put it on a slide.

**10 minutes before your slot** (the live site resets if it sits idle, so don't set up earlier):
- [ ] Open https://respondee-seven.vercel.app to wake it up.
- [ ] **Window A (Jess):** switch the browser to phone size first (DevTools, 390 wide). Sign up a new account: name "Jess Ramos", a new `@g.batstate-u.edu.ph` email you haven't used today, any password.
  - **Step 1 of 2:** birthday **2006-03-15** (age 20), Female. Campus: type "Lipa" and pick it. College: **College of Informatics and Computing Sciences**. Program: type "Information" and pick **BS Information Technology**. Year **3rd**. Continue.
  - **Step 2 of 2** (there is no skip; every row except home city is required): **Working student**; topic **Information Technology**; languages **Filipino** and **English**; answered a questionnaire before **Yes**; conducted research **No**. Finish.
  - The **+50 tokens welcome** card appears: press **Close**. Then a **"Start a questionnaire here"** tip appears: press **Got it**. Leave Jess on the feed, with Maiki's study at the top.
- [ ] **Window B (Maiki):** log in as `researcher@g.batstate-u.edu.ph`. Press **New questionnaire** and leave it there.
- [ ] Press **Interpret with AI** once as a test (about 4 seconds), then reload the page to clear it.
- [ ] Don't press **Generate AI insights** during setup: it only appears until it's used once.
- [ ] Browser zoom 100%, notifications off, charger in, HDMI adapter tested.

**If something breaks on stage:**
- **AI is slow (more than 5 seconds):** "While that loads: the AI only turns her words into criteria she can edit." Move on.
- **Jess or Maiki is signed out:** the site restarted. Switch to the backup laptop (below) or the recorded demo video. Don't debug on stage.
- **Wi-Fi is down:** run the backup locally.

**Backup:** the same app runs on the presenting laptop with no internet except AI.
`cd backend && .venv/bin/uvicorn app.main:app --port 8000` and `cd frontend && npm run dev`, then open http://localhost:5173. Same accounts and password. Keep the recorded demo video open in another tab as the last resort.
