import { Fragment, type ReactNode } from 'react'
import { Link } from './lang'

/** Semnele din textele paginilor: `cod`, **accent** și [legătură](/adresa). */
const SIGNS = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^[\]]+)\]\(([^()\s]+)\)/g

export function Rich({ children }: { children: string }) {
  const out: ReactNode[] = []
  let at = 0
  for (const m of children.matchAll(SIGNS)) {
    out.push(children.slice(at, m.index))
    const [all, code, bold, text, to] = m
    if (code) out.push(<code>{code}</code>)
    else if (bold) out.push(<b><Rich>{bold}</Rich></b>)
    else out.push(/^\/[^.]*$/.test(to) ? <Link href={to}>{text}</Link> : <a href={to} {...(to.startsWith('http') && { target: '_blank', rel: 'noreferrer' })}>{text}</a>)
    at = m.index + all.length
  }
  out.push(children.slice(at))
  return out.map((x, i) => <Fragment key={i}>{x}</Fragment>)
}

/** Același text, fără semne. Pentru datele citite de mașini. */
export const plain = (s: string) => s.replace(SIGNS, (_, code, bold, text): string => code ?? (bold === undefined ? text : plain(bold)))

/** O bucată de pagină scrisă: paragraf, titlu, listă, pași, exemplu sau tabel (primul rând e capul). */
export type Block = string | { h: string; /** Titlul englezesc, când `h` e tradus: din el iese ancora. */ anchor?: string } | { list: string[] } | { steps: string[] } | { sample: string; caption?: string } | { table: string[][] }
export const anchor = (s: string) => plain(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-').replace(/^-|-$/g, '')

export function Blocks({ of }: { of: Block[] }) {
  return of.map((b, i) => {
    if (typeof b === 'string') return <p key={i}><Rich>{b}</Rich></p>
    if ('h' in b) return <h2 key={i} id={anchor(b.anchor ?? b.h)}>{b.h}</h2>
    if ('sample' in b) return <figure key={i} className="sample"><pre>{b.sample}</pre>{b.caption && <figcaption><Rich>{b.caption}</Rich></figcaption>}</figure>
    if ('table' in b) {
      const [head, ...rows] = b.table
      return <table key={i} className="facts"><thead><tr>{head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map(([first, ...rest]) => <tr key={first}><th scope="row"><Rich>{first}</Rich></th>{rest.map((c, k) => <td key={k} data-label={head[k + 1]}><Rich>{c}</Rich></td>)}</tr>)}</tbody></table>
    }
    if ('list' in b) return <ul key={i}>{b.list.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ul>
    return <ol key={i}>{b.steps.map((x) => <li key={x}><Rich>{x}</Rich></li>)}</ol>
  })
}
