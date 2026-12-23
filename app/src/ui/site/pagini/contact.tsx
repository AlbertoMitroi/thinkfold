import { Link, id, t } from '../lang'
import { REPO } from '../../public'
import { Drawing } from '../art'
import { Intro, Site } from '../chrome'
import { Ld, organization, trail, webpage } from '../ld'

const Out = ({ to, children }: { to: string; children: string }) => <a href={REPO + to} target="_blank" rel="noreferrer">{children}</a>

export default function Contact() {
  return (
    <Site here="/contact" close={false}>
      <Ld of={[organization(), webpage('/contact', 'ContactPage'), trail('/contact')]} />
      <Intro title={t('Scrie-ne _un rând_', 'Drop us _a line_')} seed={5} art={<Drawing of="contact" />} text={t('Despre Thinkfold vorbim pe GitHub, la vedere: acolo raportezi probleme și propui idei. Doar vulnerabilitățile se trimit în privat.', 'We talk about Thinkfold on GitHub, in the open: report problems and suggest ideas there. Only vulnerabilities are sent in private.')} />
      <div className="paper">
        <div className="tale prose p-doors">
          <section>
          <h2 id={t('problema', 'problem')}>{t('Ai găsit o problemă?', 'Found a problem?')}</h2>
          <p>{t(<><Out to="/issues">Caută întâi dacă a mai raportat-o cineva</Out>. Dacă nu, <Out to="/issues/new">deschide un raport</Out> și spune:</>, <><Out to="/issues">First check whether someone already reported it</Out>. If not, <Out to="/issues/new">open an issue</Out> and tell us:</>)}</p>
          <ul>
            <li>{t('ce ai făcut, ce te așteptai să se întâmple și ce s-a întâmplat;', 'what you did, what you expected and what happened;')}</li>
            <li>{t(<>pe ce sistem ești și ce arată <code>node --version</code>;</>, <>which system you use and the output of <code>node --version</code>;</>)}</li>
            <li>{t(<>ce scrie <code>thinkfold doctor</code>.</>, <>what <code>thinkfold doctor</code> says.</>)}</li>
          </ul>
          <p>{t('Un raport e public. Citește-l înainte să-l trimiți și scoate din el textul notițelor, numele de foldere personale, parolele și cheile.', 'An issue is public. Read it before you send it, and remove note text, personal folder names, passwords and keys.')}</p>
          <p className="next-step"><a href={REPO + '/issues/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Deschide un raport', 'Open an issue')}</a></p>
          </section>
          <section>
          <h2 id={t('idee', 'idea')}>{t('Ai o idee?', 'Have an idea?')}</h2>
          <p>{t(<>Tot acolo, <Out to="/issues/new">într-un raport nou</Out>. Spune ce ai vrut să faci și unde te-ai împotmolit, nu doar ce buton lipsește. Ce știm deja că nu există e la <Link href="/despre#ce-nu-exista-azi">Despre</Link>.</>, <>Same place, <Out to="/issues/new">in a new issue</Out>. Say what you were trying to do and where you got stuck, not just which button is missing. What we already know is missing is on the <Link href="/despre#ce-nu-exista-azi">About</Link> page.</>)}</p>
          <p className="next-step"><a href={REPO + '/issues/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Propune o idee', 'Suggest an idea')}</a></p>
          </section>
          <section>
          <h2 id={id('vulnerabilitate')}>{t('Ai găsit o vulnerabilitate?', 'Found a vulnerability?')}</h2>
          <p>{t(<>Nu deschide un raport public. <Out to="/security/advisories/new">Trimite-o în privat, prin GitHub</Out>, cu pașii prin care se vede și ce ar putea face cineva cu ea. O vedem doar noi până când e reparată. Ai nevoie de un cont GitHub.</>, <>Do not open a public issue. <Out to="/security/advisories/new">Send it in private, through GitHub</Out>, with the steps that show it and what someone could do with it. Only we see it until it is fixed. You need a GitHub account.</>)}</p>
          <p className="next-step"><a href={REPO + '/security/advisories/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Trimite în privat', 'Send in private')}</a></p>
          </section>
          <section>
          <h2 id={t('cod', 'code')}>{t('Vrei să ajuți?', 'Want to help?')}</h2>
          <p>{t(<>Un text mai clar, o traducere sau o reparație mică sunt la fel de bune ca o funcție nouă. Pentru ceva mare, întreabă întâi într-un raport, ca să nu lucrezi degeaba. Cum e licențiat ce trimiți scrie la <Link href="/licenta#ce-se-intampla-cu-o-contributie">Licență</Link>.</>, <>A clearer text, a translation or a small fix is as good as a new feature. For something big, ask in an issue first, so your work is not wasted. How what you send is licensed is on the <Link href="/licenta#ce-se-intampla-cu-o-contributie">License</Link> page.</>)}</p>
          <p className="next-step"><a href={REPO} className="btn ink" target="_blank" rel="noreferrer">{t('Vezi codul', 'See the code')}</a></p>
          </section>
          <p>{t(<>Răspunsurile la cele mai dese întrebări sunt deja la <Link href="/intrebari">Întrebări</Link> și în <Link href="/ajutor">Ajutor</Link>.</>, <>Answers to the most common questions are already in <Link href="/intrebari">Questions</Link> and <Link href="/ajutor">Help</Link>.</>)}</p>
        </div>
      </div>
    </Site>
  )
}
