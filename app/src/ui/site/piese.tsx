import { Fragment, type ReactNode } from 'react'
import { Command } from './copy'
import { t } from './lang'
import { Rich } from './rich'
import './produs.css'

/** Piesele paginilor de produs. Toate clasele încep cu `p-`, ca să nu se ciocnească de cele ale aplicației (`.keys`, `.shell`, `.places`). */

/** O secțiune cu titlul în stânga și conținutul în dreapta. Cu `wide`, titlul stă sus, iar conținutul pe toată lățimea. */
export function Sec({ id, title, lead, aside, wide, children }: { id: string; title: ReactNode; lead?: ReactNode; aside?: ReactNode; wide?: boolean; children: ReactNode }) {
  return (
    <section className={wide ? 'p-sec p-wide' : 'p-sec'} aria-labelledby={id}>
      <header>
        <h2 className="mark" id={id}>{title}</h2>
        {lead && <p className="p-lead">{lead}</p>}
        {aside}
      </header>
      <div className="p-body">{children}</div>
    </section>
  )
}

/** Calea unui fișier se rupe doar după o bară, nu în mijlocul unui cuvânt. */
export const Path = ({ of }: { of: string }) => <code>{of.split(/(?<=[\\/])/).map((s, i) => <Fragment key={i}>{s}<wbr /></Fragment>)}</code>

/** Un tabel care pe telefon devine fișe: prima coloană e titlul fișei, iar celelalte își poartă numele. */
export function Table({ head, rows, label }: { head: string[]; rows: ReactNode[][]; label?: string }) {
  return (
    <table className="p-table" aria-label={label}>
      <thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
      <tbody>{rows.map(([first, ...rest], i) => <tr key={i}><th scope="row">{first}</th>{rest.map((c, j) => <td key={j} data-label={head[j + 1]}>{c}</td>)}</tr>)}</tbody>
    </table>
  )
}

/** Comenzi de terminal, fiecare cu butonul de copiere și cu ce face. */
export const Terminal = ({ list }: { list: [string, string][] }) => (
  <ul className="p-cmds">{list.map(([c, does]) => <li key={c}><Command text={c} /><p><Rich>{does}</Rich></p></li>)}</ul>
)

/** Ce vezi pe ecran: o fereastră cu textul ei. */
export function Screen({ title, children, plain }: { title: string; children: ReactNode; plain?: boolean }) {
  return (
    <figure className={plain ? 'p-screen p-plain' : 'p-screen'}>
      <figcaption><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />{title}</figcaption>
      {plain ? <div>{children}</div> : <pre tabIndex={0} aria-label={title}>{children}</pre>}
    </figure>
  )
}

/** Fișe de hârtie, una lângă alta, câte încap. */
export function Cards({ list, min = 260, level = 3 }: { list: { name: ReactNode; text: ReactNode; tint?: 'blue' | 'green' | 'yellow' | 'violet' | 'red'; art?: ReactNode }[]; min?: number; level?: 2 | 3 | 4 }) {
  const H = `h${level}` as 'h3'
  return (
    <ul className="p-cards" style={{ '--min': `${min}px` } as React.CSSProperties}>
      {list.map((c, i) => <li key={i} className={c.tint && `p-${c.tint}`}>{c.art}<H>{c.name}</H><div>{c.text}</div></li>)}
    </ul>
  )
}

/** Două liste față în față: ce da și ce nu. */
export function YesNo({ yes, no }: { yes: [string, string[]]; no: [string, string[]] }) {
  return (
    <div className="p-yesno">
      {([['ticks', yes], ['crosses', no]] as const).map(([mark, [title, list]]) => (
        <div key={mark}><h3 className="mark">{title}</h3><ul className={mark}>{list.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul></div>
      ))}
    </div>
  )
}

/** Legăturile spre bucățile unei pagini lungi. */
export const Jump = ({ to }: { to: [string, string][] }) => <nav className="p-jump" aria-label={t('Pe pagina asta', 'On this page')}><ul>{to.map(([id, name]) => <li key={id}><a href={`#${id}`}>{name}</a></li>)}</ul></nav>
