import { Link, lang, t } from '../lang'
import { Under } from '../../ink'
import { Drawing } from '../art'
import { Intro, Site } from '../chrome'
import { ALL, FAQ } from '../faq'
import { Ld, organization, questions, trail } from '../ld'
import { Rich, anchor, plain } from '../rich'

const COLORS = ['var(--sun)', 'var(--leaf)', 'var(--marker)']

export default function Questions() {
  return (
    <Site here="/intrebari">
      <Ld of={[organization(), questions('/intrebari', ALL(lang()).map((x) => ({ q: x.q, a: plain(x.a) }))), trail('/intrebari')]} />
      <Intro title={t('Întrebări _frecvente_', 'Frequently asked _questions_')} seed={7} art={<Drawing of="intrebari" />} text={t('Răspunsuri scurte despre Thinkfold, aplicația gratuită de notițe: instalare, asistenți AI, datele tale și telefon.', 'Short answers about Thinkfold, the free notes app: installing, AI assistants, your data and your phone.')} />
      <div className="paper">
        <div className="tale faq">
          <nav className="faq-nav" aria-label={t('Teme', 'Topics')}>
            {/* Caseta apare doar cu JavaScript: o pornește `site.js`. */}
            <label className="seek" hidden><span>{t('Caută în întrebări', 'Search the questions')}</span><input type="search" autoComplete="off" /></label>
            <ul>{FAQ(lang()).map((g) => <li key={g.title}><a href={`#${anchor(g.title)}`}>{g.title} <small>{g.items.length}</small></a></li>)}</ul>
          </nav>
          <div>
            {FAQ(lang()).map((g, i) => (
              <section key={g.title}>
                <h2 className="mark" id={anchor(g.title)}><Under color={COLORS[i % COLORS.length]} seed={i + 4}>{g.title}</Under></h2>
                {g.items.map((x) => <details key={x.q} id={anchor(x.q)}><summary><h3>{x.q}</h3></summary><p><Rich>{x.a}</Rich></p></details>)}
              </section>
            ))}
            <p className="none" role="status" />
            <p className="aside">{t(<>Nu ai găsit răspunsul? Uită-te în <Link href="/ajutor">Ajutor</Link>, unde fiecare lucru e explicat pas cu pas, sau întreabă-ne <Link href="/contact">pe GitHub</Link>.</>, <>Did not find your answer? Look in <Link href="/ajutor">Help</Link>, where everything is explained step by step, or ask us <Link href="/contact">on GitHub</Link>.</>)}</p>
          </div>
        </div>
      </div>
    </Site>
  )
}
