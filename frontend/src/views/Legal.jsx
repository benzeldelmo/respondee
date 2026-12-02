import { LandingFooter, LandingNav } from './Landing'

const EFFECTIVE = 'November 11, 2026'
const OPERATOR = 'Respondee Labs, a student developer group'

function LegalPage({ title, intro, children }) {
  return (
    <div className="landing">
      <LandingNav />
      <main className="legal">
        <h1>{title}</h1>
        <p className="legal-meta">Effective {EFFECTIVE} · {OPERATOR}</p>
        <p className="legal-intro">{intro}</p>
        {children}
      </main>
      <LandingFooter />
    </div>
  )
}

export function Privacy() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro="This policy explains what Respondee collects, why, who can see it, and what you can do about it. We follow the Data Privacy Act of 2012 (Republic Act No. 10173) and try to collect only what matching and rewards need."
    >
      <h2>Who we are</h2>
      <p>Respondee is run by {OPERATOR}. For any privacy question or request, use the <a href="#/contact?topic=Privacy%20request">Contact form</a> and choose “Privacy request”.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account:</b> your name and university email from Google sign-in. Your email sets your university community.</li>
        <li><b>Background profile:</b> name, birthday (we use it for your age), sex, university, campus, college, degree program, year level, your home city if you add it, and any optional matching details you add (student type, research interests, languages, research experience, work and enrollment details).</li>
        <li><b>Private answers:</b> civil status, PWD status, Indigenous Peoples membership and whether you financially support others. We only ask for these when a questionnaire needs them, and only after you agree for that questionnaire.</li>
        <li><b>Your activity:</b> the answers you submit, how long you took, hearts, comments, questionnaires you publish, and your token history.</li>
        <li><b>Messages:</b> what you send through the Contact form, with the email you give us.</li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To show you questionnaires you qualify for and to check you fit a questionnaire before you answer.</li>
        <li>To set aside, reward and return tokens.</li>
        <li>To flag responses that look rushed or copied, so researchers can review them.</li>
        <li>To compute results for the researchers whose questionnaires you answer.</li>
        <li>To reply to your messages and keep the service safe.</li>
      </ul>

      <h2>Who sees what</h2>
      <ul>
        <li><b>Researchers</b> see the answers to their own questionnaire, how long each response took, and quality flags. They do not see your name or email. They see that you met their criteria, never your private answers.</li>
        <li><b>Students at your university</b> see your name, program, the questionnaires you publish, your comments and heart counts. People outside your university can open a questionnaire's share link to read about it; they cannot see your answers.</li>
        <li><b>Our AI provider (Google Gemini)</b> receives a questionnaire's description of who can answer when a researcher asks AI to read it, and, when a researcher asks for AI insights, the questionnaire title, abstract and computed statistics. It receives your written answers only if you agreed when you started that questionnaire, with emails, phone numbers, ID numbers and links removed. It never receives names or emails.</li>
        <li>We do not sell your data or use it for advertising.</li>
        <li>You can choose to watch sponsored ads in your wallet to earn tokens. Everyone sees the same ads. We don't use your profile to pick them, and sponsors don't receive your data. We record only which ads you watched and when, to give you your tokens and keep to the daily limit.</li>
      </ul>

      <h2>How long we keep it</h2>
      <p>We keep your data while your account is active. When you delete your account (Profile, Account, Delete), we delete your profile, private answers, comments, tokens and your closed questionnaires. Answers you already submitted stay in the researcher's results without your name, because removing them would change finished research.</p>

      <h2>Your rights</h2>
      <p>You can see, correct, download or delete your data, or object to how we use it. Edit your profile any time from your Profile page. Download your data or delete your account from Profile, Account. For anything else, send a <a href="#/contact?topic=Privacy%20request">Privacy request</a>. You can also file a complaint with the National Privacy Commission.</p>

      <h2>Security</h2>
      <p>You confirm your university email with a one-time code before your account is created. Passwords are stored only as salted scrypt hashes, and repeated wrong passwords pause log-in for 15 minutes. Private answers are stored apart from your profile and are never sent to researchers. No system is perfectly secure; if something goes wrong that affects you, we will tell you.</p>

      <h2>Changes</h2>
      <p>If we change this policy in a way that matters, we will tell you in the app before it takes effect.</p>
    </LegalPage>
  )
}

export function Terms() {
  return (
    <LegalPage
      title="Terms and Conditions"
      intro="These terms are the rules for using Respondee. By signing in, you agree to them. They are written to be read, so please do."
    >
      <h2>Who can use Respondee</h2>
      <p>Respondee is for university students. You sign in with your school's Google account, and you may have one account. Any university with a school email (.edu or .edu.ph) can join. Each university is its own community: you can only see and answer questionnaires from students at your own school.</p>

      <h2>Being honest</h2>
      <ul>
        <li>Fill in your profile truthfully. Questionnaires rely on it to reach the right people.</li>
        <li>Answer questionnaires honestly and with care. Rushed, copied or made-up answers can be flagged and rejected, and earn no tokens.</li>
        <li>Never submit answers for someone else or use more than one account.</li>
      </ul>

      <h2>If you publish a questionnaire</h2>
      <ul>
        <li>Your questionnaire must be real academic research, with a clear purpose and an honest description.</li>
        <li>Ask only what your research needs. Do not ask for passwords, bank or card details, or personal details you don't need.</li>
        <li>Tell respondents what their answers will be used for. Respect their consent and their privacy.</li>
        <li>Review flagged responses fairly. Flags are hints, not proof.</li>
      </ul>

      <h2>Tokens</h2>
      <ul>
        <li>Tokens are earned and spent only inside Respondee. They have no cash value and cannot be sold, transferred or exchanged for money.</li>
        <li>You can earn 1 token for each sponsored ad you watch in full, up to 5 ads a day.</li>
        <li>When you publish, your tokens are set aside. Each accepted response earns the reward shown on the questionnaire. When you close a questionnaire, unused tokens come back to you.</li>
        <li>We may remove tokens gained through cheating, fake accounts or bugs.</li>
      </ul>

      <h2>AI features</h2>
      <p>AI helps turn "who can answer" into criteria and explain results. It can be wrong. Check the criteria it suggests and the summaries it writes before you rely on them. Statistics shown in your results are computed by the system, not by AI.</p>

      <h2>Your content</h2>
      <p>You own what you write. You let Respondee show it to the people these terms describe, so the service can work. Do not post anything unlawful, hateful, harassing or misleading. We may remove content or suspend accounts that break these rules.</p>

      <h2>Ending your account</h2>
      <p>You can stop using Respondee and ask us to delete your account any time. We may suspend an account that breaks these terms, and we will tell you why.</p>

      <h2>Limits</h2>
      <p>We work hard to keep Respondee running and accurate, but we provide it as it is. We are not responsible for how researchers use their results, or for losses caused by outages we could not reasonably prevent.</p>

      <h2>Changes and governing law</h2>
      <p>If we change these terms in a way that matters, we will tell you in the app first. These terms are governed by the laws of the Philippines. Questions? <a href="#/contact">Contact us</a>.</p>
    </LegalPage>
  )
}
