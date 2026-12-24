import { Link, id, lang, t } from '../lang'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art'
import { Intro, Site } from '../chrome'
import { Shot } from '../shot'
import { FEATURES } from '../knows'
import { Ld, organization, trail, webpage } from '../ld'
import { LICENSE, REPO } from '../../public'
import './despre.css'
import { rich } from '../../marks'

const RULES = (): [string, string][] => t<[string, string][]>([
  ['Notițele tale vin primele', 'Deschizi o notiță și nu se schimbă nimic în ea. Dacă două locuri scriu deodată, te întrebăm. Nu alegem noi ce se pierde.'],
  ['Totul stă la tine', 'Fișiere obișnuite, într-un folder obișnuit. Dacă Thinkfold dispare mâine, notițele rămân și se deschid cu alte programe.'],
  ['Codul e la vedere', 'Nu trebuie să ne crezi pe cuvânt. Poți citi ce face, îl poți schimba și îl poți duce mai departe fără noi.'],
  ['În meniu apare doar ce există', 'Fără butoane care duc la „în curând”. Când ceva e gata, îl găsești. Până atunci, scrie aici că nu există.'],
  ['Tu gândești', 'Asistentul caută, leagă și scrie ce îi ceri. Ce păstrezi, ce crezi și ce ștergi definitiv hotărăști tu.'],
], [
  ['Your notes come first', 'Opening a note changes nothing in it. If two places write at once, we ask you. We do not choose what gets lost.'],
  ['Everything stays with you', 'Plain files in a plain folder. If Thinkfold disappears tomorrow, the notes stay and open in other programs.'],
  ['The code is in the open', 'You do not have to take our word for it. You can read what it does, change it and carry it on without us.'],
  ['The menu shows only what exists', 'No buttons that lead to “coming later”. When something is ready, you will find it. Until then, this page says it does not exist.'],
  ['You do the thinking', 'The assistant searches, links and writes what you ask. What you keep, what you believe and what you delete for good is your call.'],
])
const ABSENT = () => t<[string, string][]>([
  ['Partajare și lucru în echipă', 'Thinkfold e pentru un singur om. Nu poți trimite cuiva o legătură către o notiță.'],
  ['Sincronizare între calculatoare', 'Notițele stau pe un singur calculator. De pe telefon le deschizi tot pe cele de acolo.'],
  ['Aplicație separată pentru telefon', 'Merge în browserul telefonului, cât timp calculatorul e pornit.'],
  ['Criptarea fișierelor pe disc', 'Fișierele sunt obișnuite, ca să le deschizi cu orice. Criptarea discului o face sistemul tău.'],
  ['Un AI al nostru', 'Folosești asistentul pe care îl ai. Fără el, căutarea e după cuvinte, nu după înțeles.'],
  ['Extensii', 'Nu există un catalog. Poți schimba codul sau scrie scripturi cu comenzile din terminal.'],
], [
  ['Sharing and teamwork', 'Thinkfold is for one person. You cannot send someone a link to a note.'],
  ['Sync between computers', 'Notes live on one computer. From the phone you still open the ones there.'],
  ['A separate phone app', 'It works in the phone’s browser, while the computer is on.'],
  ['Encryption of files on disk', 'The files are plain, so you can open them with anything. Disk encryption is your system’s job.'],
  ['An AI of our own', 'You use the assistant you already have. Without it, search goes by words, not by meaning.'],
  ['Plugins', 'There is no catalog. You can change the code or write scripts with the terminal commands.'],
])
const MISSING = (): [string, string][] => [...ABSENT(), [t('Limbi scrise de la dreapta la stânga', 'Right-to-left languages'), t('Interfața nu e în arabă, în ebraică sau în persană.', 'The interface isn’t in Arabic, Hebrew or Persian.')]]

export default function About() {
  return (
    <Site here="/despre">
      <Ld of={[organization(), webpage('/despre', 'AboutPage'), trail('/despre')]} />
      <Intro title={t('De ce există _Thinkfold_', 'Why _Thinkfold_ exists')} seed={9} art={<Drawing of="despre" />} text={t('Pentru că un gând bun merită mai mult decât un fișier uitat. Thinkfold e un loc în care scrii, desenezi și legi idei, pe calculatorul tău, fără să înveți întâi un sistem.', 'Because a good thought deserves more than a forgotten file. Thinkfold is a place to write, draw and link ideas, on your own computer, without learning a system first.')} />
      <div className="paper">
        <section className="tale facts">
          <ul>
            <li><b>{t('Gratuit', 'Free')}</b><span>{t('Cu toate funcțiile, fără cont.', 'Every feature, no account.')}</span></li>
            <li><b>{t('Open source', 'Open source')}</b><span>{rich(t('Licența <1/>.', '<1/> license.'), [() => <Link href="/licenta">{LICENSE}</Link>])}</span></li>
            <li><b>{t('La tine', 'Yours')}</b><span>{t('Fișiere pe calculatorul tău.', 'Files on your own computer.')}</span></li>
          </ul>
          <Shot zoom of="azi" alt={t('Pagina de azi din Thinkfold, cu rândurile notate peste zi.', 'Today’s page in Thinkfold, with lines jotted down during the day.')} note={t('Pagina de azi, în aplicația de acum, cu notițe de exemplu.', 'Today’s page, in the current app, with sample notes.')} />
        </section>
        <Torn seed={8} />
        <section className="tale">
          <h2 className="mark" id={id('principii', 'principles')}>{rich(t('După ce <1>reguli</1> îl construim', 'The <1>rules</1> we build it by'), [(c) => <Under color="var(--marker)" seed={4}>{c}</Under>])}</h2>
          <ol className="rules">{RULES().map(([name, text]) => <li key={name}><h3>{name}</h3><p>{text}</p></li>)}</ol>
        </section>
        <Torn seed={11} />
        <section className="tale lists">
          <div>
            <h2 className="mark" id={id('ce-exista-azi', 'today')}>{rich(t('Ce există <1>azi</1>', 'What exists <1>today</1>'), [(c) => <Under color="var(--leaf)" seed={6}>{c}</Under>])}</h2>
            <ul className="ticks">{FEATURES(lang()).map((f) => <li key={f}>{f}.</li>)}</ul>
          </div>
          <div>
            <h2 className="mark" id={id('ce-nu-exista-azi')}>{rich(t('Ce <1>nu</1> există azi', 'What does <1>not</1> exist yet'), [(c) => <Under color="var(--red)" seed={8}>{c}</Under>])}</h2>
            <ul className="crosses">{MISSING().map(([name, why]) => <li key={name}><b>{name}.</b> {why}</li>)}</ul>
          </div>
        </section>
        <Torn seed={17} />
        <section className="tale brief">
          <h2 className="mark">{rich(t('De unde vine <1>ideea</1>', 'Where the idea <1>comes from</1>'), [(c) => <Under color="var(--sun)" seed={5}>{c}</Under>])}</h2>
          <p className="lead">{rich(t('Nu e nouă. Oamenii își țin gândurile în afara capului de secole: caiete cu citate, cutii cu fișe, birouri imaginate înainte să existe calculatorul personal. Am strâns povestea, cu sursa fiecărui reper, în <1>istoria celui de-al doilea creier</1>.', 'It is not new. People have kept their thoughts outside their heads for centuries: notebooks of quotes, boxes of index cards, desks imagined before the personal computer existed. We gathered the story, with a source for every milestone, in <1>the history of the second brain</1>.'), [(c) => <Link href="/second-brain">{c}</Link>])}</p>
          <p className="lead">{rich(t('Thinkfold e un proiect open source. <1>Codul e pe GitHub</1>, împreună cu istoria fiecărei schimbări. Ce ai voie să faci cu el scrie la <2>Licență</2>, iar unde ne scrii, la <3>Contact</3>.', 'Thinkfold is an open source project. <1>The code is on GitHub</1>, along with the history of every change. What you may do with it is on the <2>License</2> page, and where to write to us is on <3>Contact</3> page.'), [(c) => <a href={REPO} target="_blank" rel="noreferrer">{c}</a>, (c) => <Link href="/licenta">{c}</Link>, (c) => <Link href="/contact">{c}</Link>])}</p>
        </section>
      </div>
    </Site>
  )
}
