import { Link, lang, t } from '../lang'
import { Torn, Under } from '../../ink'
import { Drawing } from '../art'
import { Intro, Site } from '../chrome'
import { CHECKED, CHOOSE, HEAD, OFFICIAL, type OfficialId, ROWS } from '../compare'
import { Ld, organization, trail, webpage } from '../ld'
import { Rich } from '../rich'
import { day } from '../words'
import { rich } from '../../marks'

const ids = Object.keys(OFFICIAL) as OfficialId[]

export default function Compare() {
  const checked = day(CHECKED, lang())
  return (
    <Site here="/comparatie">
      <Ld of={[organization(), webpage('/comparatie'), trail('/comparatie')]} />
      <Intro title={t('Thinkfold, Obsidian sau _Notion?_', 'Thinkfold, Obsidian or _Notion?_')} seed={5} art={<Drawing of="comparatie" />} text={t('Obsidian, dacă vrei extensii și aplicații de telefon. Notion, dacă lucrezi în echipă. Thinkfold, dacă vrei un program open source, cu notițe și planșe la tine pe calculator, gata conectat la asistentul tău AI.', 'Obsidian, if you want plugins and phone apps. Notion, if you work in a team. Thinkfold, if you want an open source program, with notes and boards on your own computer, already connected to your AI assistant.')} />
      <div className="paper">
        <section className="tale">
          <h2 className="mark">{rich(t('Una lângă <1>alta</1>', 'Side by <1>side</1>'), [(c) => <Under color="var(--sun)" seed={4}>{c}</Under>])}</h2>
          <p className="lead">{rich(t('Verificat pe paginile oficiale pe <1/>. Steluța arată unde credem că o aplicație stă cel mai bine. De multe ori nu suntem noi.', 'Checked against the official pages on <1/>. A star marks where we think an app does best. Often it is not us.'), [() => <time dateTime={CHECKED}>{checked}</time>])}</p>
          <table className="versus">
            <thead><tr><td />{HEAD.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
            <tbody>{ROWS(lang()).map((r) => (
              <tr key={r.name}>
                <th scope="row">{r.name}</th>
                {r.cells.map((c, i) => <td key={i} data-label={HEAD[i]} className={c.best ? 'best' : undefined}>{c.best && <svg viewBox="0 0 24 24" role="img" aria-label={t('Cel mai bine aici', 'Best here')}><path d="M12 2l3 6.6 7 .8-5.2 4.8L18.3 21 12 17.5 5.7 21l1.5-6.8L2 9.4l7-.8z" /></svg>}<Rich>{c.text}</Rich>{c.from && <>{'\u00a0'}<a className="ref" href={`#${c.from}`} aria-label={`${t('Sursa', 'Source')}: ${OFFICIAL[c.from].by}, ${OFFICIAL[c.from].title}`}>{ids.indexOf(c.from) + 1}</a></>}</td>)}
              </tr>
            ))}</tbody>
          </table>
        </section>
        <Torn seed={12} />
        <section className="tale">
          <h2 className="mark">{rich(t('Cum <1>alegi?</1>', 'How to <1>choose?</1>'), [(c) => <Under color="var(--marker)" seed={7}>{c}</Under>])}</h2>
          <div className="choose">{CHOOSE(lang()).map(([name, color, why], i) => <div key={name}><h3 className="mark"><Under color={color} seed={i + 3}>{name}</Under></h3><p>{t('dacă:', 'if:')}</p><ul>{why.map((w) => <li key={w}>{w}</li>)}</ul></div>)}</div>
          <p className="aside">{rich(t('Le poți schimba mai târziu. Thinkfold și Obsidian folosesc Markdown, iar Notion îl exportă, deci textele trec dintr-una în alta. Ce se pierde pe drum sunt mai ales tabelele, extensiile și așezarea în pagină. Cum aduci fișierele în Thinkfold scrie în <1>Ajutor</1>.', 'You can switch later. Thinkfold and Obsidian use Markdown, and Notion exports it, so text moves from one to another. What gets lost on the way is mostly tables, plugins and page layout. How to bring files into Thinkfold is in <1>Help</1>.'), [(c) => <Link href="/ajutor#import">{c}</Link>])}</p>
        </section>
        <Torn seed={16} />
        <section className="tale">
          <h2 className="mark"><Under color="var(--leaf)" seed={9}>{t('Surse', 'Sources')}</Under></h2>
          <p className="lead">{rich(t('Pagini oficiale, citite pe {checked}. Aplicațiile se schimbă des: dacă găsești ceva greșit, crede pagina lor, nu pe noi.', 'Official pages, read on {checked}. These apps change often: if you find something wrong, believe their page, not us.'), [], { checked })}</p>
          <ol className="cited numbered">{ids.map((id) => <li key={id} id={id}>{OFFICIAL[id].by}, <a href={OFFICIAL[id].url} target="_blank" rel="noreferrer">{OFFICIAL[id].title}</a></li>)}</ol>
          <p className="small">{t('Obsidian și Notion sunt mărcile proprietarilor lor. Thinkfold nu are nicio legătură cu ei.', 'Obsidian and Notion are trademarks of their owners. Thinkfold is not affiliated with them.')}</p>
        </section>
      </div>
    </Site>
  )
}
