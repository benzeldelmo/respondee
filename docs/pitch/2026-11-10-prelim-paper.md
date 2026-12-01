# Respondee: Preliminary Submission

AIdeathon, Tech Connect: SYNC. BatStateU The National Engineering University.

## Team

- Team leader: [name, program, school ID no.]
- Member 2: [name, role]
- Member 3: [name, role]
- Member 4: [name, role]
- Faculty adviser: [name]

## 1. Problem

Respondents are a small, invisible problem that decides a big one. A thesis or class study is only as good as its data, and its data is only as good as its respondents. Today, student researchers find respondents through group chats and personal networks. Respondents are unscreened, so some answers are rushed, copied or from people who don't fit the study. Those answers flow into conclusions that students, schools and later researchers build on.

Evidence: [TBD: number of students and research groups interviewed, results of our pilot study, dates].

## 2. Target Users

- **Researchers:** undergraduate and graduate university students who need respondents for a thesis, capstone or class study.
- **Respondents:** undergraduate and graduate students willing to answer studies for tokens.

Respondee is for universities only and is not limited to one school. It is community-based: each university is its own community, set by the school email (.edu or .edu.ph) a student registers with. A researcher can send a questionnaire only to students in the same university, and students see only studies whose criteria they meet.

## 3. Proposed Solution

Respondee is a feed-based research platform. A researcher describes who they need in plain words. The system turns that into eligibility criteria, and the researcher confirms them. Only qualifying students see the study. Responses are checked by rules, and flagged responses wait for the researcher's approval. Tokens are held when a study is published and paid per valid response.

Respondee also curates solutions: studies, their criteria and their results stay in one place, so later researchers can find and build on work that was checked.

## 4. AI-Powered Solution and AI Integration

AI does two jobs. Everything else is rule-based.

1. **Criteria parsing (LLM, Google Gemini `gemini-3.5-flash`).** Converts a plain-words description, such as "3rd-year IT students aged 19 to 22 who work part-time", into structured criteria: courses, fields of study, year level (1 to 6), level (undergraduate or graduate), age range, sex, student type (for example working student), employment, languages, public universities only, and sensitive fields when a study needs them. Values outside the allowed lists are dropped. The researcher reviews and edits the result. AI suggests; the researcher decides.
2. **Results summary (LLM).** Writes a plain-language summary and a draft Summary of Findings from the computed tables. Labeled "AI-generated interpretation" and kept apart from the numbers.

Rule-based, not AI: eligibility matching, response quality flags (completion time below the estimate; all Likert answers identical), token holds and payouts, statistics (counts, percentages, weighted mean), and privacy controls.

Why this matters for quality: researchers state needs in natural language, and AI turns each need into criteria that can be checked. The rules then keep out respondents who don't match and answers that look rushed or copied. AI does not judge answer quality in this version.

## 5. Key Features

- Study publishing with a token budget (at least 2 tokens per respondent).
- Eligibility-gated feed: students see only studies they qualify for.
- Two-step student profile. Sensitive questions are asked only when a study needs them, and researchers never see those answers.
- Response quality flags, with researcher approve or reject.
- Results: counts, percentages, weighted mean, and the AI interpretation.
- Share by link or QR code. Viewing needs no account; answering does.
- Welcome gift: first 10 students get 50 tokens, later students 20, on completing background questions.
- Earn tokens by watching short sponsored ads: 1 token per ad watched in full (15 seconds, checked on the server), up to 5 a day, each ad once a day. Every student sees the same ads; no profile data is used to choose them.

## 6. Product and Demonstration

Working prototype: FastAPI backend, React frontend. The demo video (under 2 minutes) shows the flow end to end with sample data, labeled as sample data.

Built and demonstrable: the features in section 5.

Planned, not built: email sign-in with confirmation, password reset, rate limiting, user reports with admin review, data export, and account deletion. We do not claim these as live.

## 7. Expected Impact and Value

Pilot target: [TBD, e.g. valid responses per study and days to reach quota, at one BatStateU campus].

- **Researchers:** faster access to screened respondents, and fewer studies that stall for lack of data.
- **Students:** fair, paid participation in studies that fit their profile.
- **Research quality:** better respondents mean more reliable data, which means conclusions others can safely build on.
- **Alignment:** SDG 4 (Quality Education), through better-supported thesis and class research in universities.

## 8. Market Potential

Market potential is the size of the audience and the value it can generate, in three tiers. All figures are to be cited from official sources before submission.

- **Total market:** all undergraduate and graduate students in Philippine higher education. [TBD: CHED enrollment figure, with citation.]
- **Reachable market:** students at universities whose communities are active on Respondee. Any university with a .edu or .edu.ph email can join. [TBD: enrollment of the first target universities, with citation.]
- **Pilot:** BatStateU. [TBD: share of students who run or join a study each term.]

Revenue and sustainability (planned, not yet implemented):

- Platform fee on each researcher's token budget, paid by researchers. Respondents receive their full reward.
- Partnerships: sponsored studies and partner-funded token budgets from schools, CTI/CAIST and organizations that need student respondents.
- Rewarded ads (built in the prototype with sample sponsors): students choose to watch student-related ads for tokens. Sponsors pay for views; students earn tokens. Ads are not targeted using profile data, and sponsors receive no student data.

## 9. Limitations and Next Steps

- The pilot focuses on BatStateU. Signup is open to any university, but other campuses have not been recruited yet.
- Quality flags catch rushed and copied answers, not every bad answer.
- Results so far are demo-scale. [Update with pilot data.]
- Next: build the planned security features, run a pilot study, and measure impact against the target in section 7.
- Next: decide whether AI-assisted answer-quality checks are added, and if so, how they are evaluated.

## 10. Responsible AI and Privacy

- AI never decides eligibility or payouts on its own.
- Researchers see answers and whether a respondent matches their criteria, not names.
- Sensitive answers are hidden from researchers.
- Respondee is for university students only. Senior high school students are not supported.
- Ads use no profile data, and sponsors receive no student data.
- The prototype stores demo data only. [Confirm before submission.]

## 11. AI Tools Disclosure

- Development: Claude Code (coding assistance).
- In the product: Google Gemini API (criteria parsing and results summaries).

[Confirm the exact tools and versions before submission.]
