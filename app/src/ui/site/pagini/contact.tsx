import { rich } from '../../marks'
import type { ReactNode } from 'react'
import { Link, id, t } from '../lang'
import { REPO } from '../../public'
import { Drawing } from '../art'
import { Intro, Site } from '../chrome'
import { Ld, organization, trail, webpage } from '../ld'

const Out = ({ to, children }: { to: string; children: ReactNode }) => <a href={REPO + to} target="_blank" rel="noreferrer">{children}</a>

export default function Contact() {
  return (
    <Site here="/contact" close={false}>
      <Ld of={[organization(), webpage('/contact', 'ContactPage'), trail('/contact')]} />
      <Intro title={t('Scrie-ne _un rând_', 'Drop us _a line_')} seed={5} art={<Drawing of="contact" />} text={t('Despre Thinkfold vorbim pe GitHub, la vedere: acolo raportezi probleme și propui idei. Doar vulnerabilitățile se trimit în privat.', 'We talk about Thinkfold on GitHub, in the open: report problems and suggest ideas there. Only vulnerabilities are sent in private.')} />
      <div className="paper">
        <div className="tale prose p-doors">
          <section>
          <h2 id={id('problema', 'problem')}>{t('Ai găsit o problemă?', 'Found a problem?')}</h2>
          <p>{rich(t('<1>Caută întâi dacă a mai raportat-o cineva</1>. Dacă nu, <2>deschide un raport</2> și spune:', '<1>First check whether someone already reported it</1>. If not, <2>open an issue</2> and tell us:'), [(c) => <Out to="/issues">{c}</Out>, (c) => <Out to="/issues/new">{c}</Out>])}</p>
          <ul>
            <li>{t('ce ai făcut, ce te așteptai să se întâmple și ce s-a întâmplat;', 'what you did, what you expected and what happened;')}</li>
            <li>{rich(t('pe ce sistem ești și ce arată <1/>;', 'which system you use and the output of <1/>;'), [() => <code>node --version</code>])}</li>
            <li>{rich(t('ce scrie <1/>.', 'what <1/> says.'), [() => <code>thinkfold doctor</code>])}</li>
          </ul>
          <p>{t('Un raport e public. Citește-l înainte să-l trimiți și scoate din el textul notițelor, numele de foldere personale, parolele și cheile.', 'An issue is public. Read it before you send it, and remove note text, personal folder names, passwords and keys.')}</p>
          <p className="next-step"><a href={REPO + '/issues/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Deschide un raport', 'Open an issue')}</a></p>
          </section>
          <section>
          <h2 id={id('idee', 'idea')}>{t('Ai o idee?', 'Have an idea?')}</h2>
          <p>{rich(t('Tot acolo, <1>într-un raport nou</1>. Spune ce ai vrut să faci și unde te-ai împotmolit, nu doar ce buton lipsește. Ce știm deja că nu există e la <2>Despre</2>.', 'Same place, <1>in a new issue</1>. Say what you were trying to do and where you got stuck, not just which button is missing. What we already know is missing is on the <2>About</2> page.'), [(c) => <Out to="/issues/new">{c}</Out>, (c) => <Link href="/despre#ce-nu-exista-azi">{c}</Link>])}</p>
          <p className="next-step"><a href={REPO + '/issues/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Propune o idee', 'Suggest an idea')}</a></p>
          </section>
          <section>
          <h2 id={id('vulnerabilitate')}>{t('Ai găsit o vulnerabilitate?', 'Found a vulnerability?')}</h2>
          <p>{rich(t('Nu deschide un raport public. <1>Trimite-o în privat, prin GitHub</1>, cu pașii prin care se vede și ce ar putea face cineva cu ea. O vedem doar noi până când e reparată. Ai nevoie de un cont GitHub.', 'Do not open a public issue. <1>Send it in private, through GitHub</1>, with the steps that show it and what someone could do with it. Only we see it until it is fixed. You need a GitHub account.'), [(c) => <Out to="/security/advisories/new">{c}</Out>])}</p>
          <p className="next-step"><a href={REPO + '/security/advisories/new'} className="btn ink" target="_blank" rel="noreferrer">{t('Trimite în privat', 'Send in private')}</a></p>
          </section>
          <section>
          <h2 id={id('cod', 'code')}>{t('Vrei să ajuți?', 'Want to help?')}</h2>
          <p>{rich(t('Un text mai clar, o traducere sau o reparație mică sunt la fel de bune ca o funcție nouă. Pentru ceva mare, întreabă întâi într-un raport, ca să nu lucrezi degeaba. Cum e licențiat ce trimiți scrie la <1>Licență</1>.', 'A clearer text, a translation or a small fix is as good as a new feature. For something big, ask in an issue first, so your work is not wasted. How what you send is licensed is on the <1>License</1> page.'), [(c) => <Link href="/licenta#ce-se-intampla-cu-o-contributie">{c}</Link>])}</p>
          <p className="next-step"><a href={REPO} className="btn ink" target="_blank" rel="noreferrer">{t('Vezi codul', 'See the code')}</a></p>
          </section>
          <p>{rich(t('Răspunsurile la cele mai dese întrebări sunt deja la <1>Întrebări</1> și în <2>Ajutor</2>.', 'Answers to the most common questions are already in <1>Questions</1> and <2>Help</2>.'), [(c) => <Link href="/intrebari">{c}</Link>, (c) => <Link href="/ajutor">{c}</Link>])}</p>
        </div>
      </div>
    </Site>
  )
}
