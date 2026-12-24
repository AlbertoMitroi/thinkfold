'use client'
import { lang, pick, t } from '../core/lang'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { type ComponentProps, useEffect, useMemo, useState } from 'react'
import { type Item, pieces } from '../core/doc'
import { around, backlinks } from '../core/graph'
import { href } from './api'
import { Rays, ink, oval } from './ink'
import { dayHref, isDay, isSource, isTalk, label, useVault } from './vault'
import { rich } from './marks'

/** Culoarea spune ce fel de lucru e: notiță verde, planșă galbenă, zi lila, conversație portocalie. */
export const shade = (it: Pick<Item, 'path' | 'kind'>) => (it.kind === 'board' ? '--board' : isDay(it.path) ? '--day' : isTalk(it.path) ? '--talk' : isSource(it.path) ? '--source' : '--note')
export const tint = (it: Pick<Item, 'path' | 'kind'>) => `var(${shade(it)})`

export function lines(name: string, max: number): string[] {
  // Semnele asiatice sunt de două ori mai late decât literele.
  const size = (s: string) => { let n = 0; for (const c of s) n += /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}\p{sc=Hang}ー]/u.test(c) ? 2 : 1; return n }
  const cut = (s: string) => { if (size(s) <= max + 1) return s; let t = s; while (size(t) > max) t = [...t].slice(0, -1).join(''); return t.trimEnd() + '…' }
  if (size(name) <= max) return [name]
  let first = ''
  for (const p of pieces(name)) { if (size(first + p) > max) break; first += p }
  return size(first) < 3 ? [cut(name)] : [first.trimEnd(), cut(name.slice(first.length).trimStart())]
}

export function Bubble({ x, y, rx, ry, seed, fill, text, size = 15, max = 11 }: { x: number; y: number; rx: number; ry: number; seed: number; fill: string; text: string; size?: number; max?: number }) {
  const l = lines(text, max)
  return (
    <>
      <path d={oval(x, y, rx, ry, seed)} fill={fill} stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <text textAnchor="middle" fontSize={size}>
        {l.map((t, i) => <tspan key={i} x={x} y={y + size * 0.34 + (i - (l.length - 1) / 2) * size * 1.12}>{t}</tspan>)}
      </text>
    </>
  )
}

/** Link spre o zi. Pe `/zile`, un # nou are nevoie de un link simplu, ca browserul să anunțe schimbarea. */
export function DayLink({ day, ...rest }: { day: string } & Omit<ComponentProps<'a'>, 'href'>) {
  const { items } = useVault()
  const to = dayHref(day, items)
  return usePathname() === '/zile' && to.startsWith('/zile#') ? <a href={to.slice(5)} {...rest} /> : <Link href={to} {...rest} />
}

export function NearMap({ path, name }: { path: string; name: string }) {
  const { items } = useVault()
  const { nodes, total } = useMemo(() => around(items, path, 6), [items, path])
  if (!nodes.length) return null
  const at = nodes.map((_, i) => {
    const a = -Math.PI / 2 + (i / nodes.length) * Math.PI * 2 + (nodes.length === 2 ? Math.PI / 6 : nodes.length === 4 ? Math.PI / 4 : 0)
    return [150 + Math.cos(a) * 98, 146 + Math.sin(a) * 112] as [number, number]
  })
  return (
    <>
      <svg className="near" viewBox="0 0 300 292" role="group" aria-label={t('Legăturile notiței {name}', 'Links of {name}', { name })}>
        {at.map((p, i) => <path key={i} d={ink([[150, 146], p], i + 2, 0.9)} fill="none" stroke="var(--ink)" strokeWidth="1.8" />)}
        <g className="me"><Bubble x={150} y={146} rx={58} ry={35} seed={5} fill="var(--me)" text={name} size={18} max={12} /></g>
        {nodes.map((n, i) => (
          <Link key={n.path} href={href(n)} aria-label={label(n)}>
            <title>{label(n)}</title>
            <Bubble x={at[i][0]} y={at[i][1]} rx={48} ry={25} seed={i + 11} fill={tint(n)} text={label(n)} size={14} />
          </Link>
        ))}
      </svg>
      {total > nodes.length && <p className="hint center">{rich(pick(lang())('și încă {total} pe <1>hartă</1>', 'and {total} more on the <1>map</1>'), [(c) => <Link href="/harta">{c}</Link>], { total: total - nodes.length })}</p>}
    </>
  )
}

/** Titlurile din notiță, luate chiar din editor. Click duce la ele. */
function Outline() {
  const [heads, setHeads] = useState<{ text: string; level: number; el: Element }[]>([])
  useEffect(() => {
    const page = document.querySelector('.with-panel .page')
    if (!page) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const look = () => setHeads([...page.querySelectorAll('.ProseMirror > :is(h1, h2, h3)')].filter((h) => h.textContent?.trim()).map((el) => ({ el, text: el.textContent!.trim(), level: Number(el.tagName[1]) })))
    const o = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(look, 250) })
    o.observe(page, { childList: true, subtree: true, characterData: true })
    look()
    return () => { o.disconnect(); clearTimeout(timer) }
  }, [])
  if (heads.length < 2) return null
  return (
    <nav className="outline" aria-label={t('Cuprins', 'Contents')}>
      <h2 className="mark">{t('Cuprins', 'Contents')}</h2>
      {heads.map((h, i) => <button key={i} style={{ paddingLeft: 10 + (h.level - Math.min(...heads.map((x) => x.level))) * 16 }} onClick={() => h.el.scrollIntoView({ block: 'start', behavior: 'smooth' })}>{h.text}</button>)}
    </nav>
  )
}

export function LinksPanel({ path, name }: { path: string; name: string }) {
  const { items, resolve } = useVault()
  const back = useMemo(() => backlinks(items, path, resolve), [items, path, resolve])
  const any = useMemo(() => around(items, path, 1).total > 0, [items, path])
  return (
    <aside className="panel" aria-label={t('Legături și cuprins', 'Links and contents')}>
      <Outline />
      <h2 className="mark">{t('Legături', 'Links')}</h2>
      {any ? <NearMap path={path} name={name} /> : (
        <div className="empty small">
          <Rays size={26} color="var(--marker)" />
          <p>{rich(pick(lang())('Încă nicio legătură. Scrie <1/> în text și alege o notiță.', 'No links yet. Type <1/> in your text and pick a note.'), [() => <code>[[</code>])}</p>
        </div>
      )}
      {back.length > 0 && (
        <section>
          <h3>{t('Apare în', 'Mentioned in')}</h3>
          <ul className="back">
            {back.slice(0, 12).map((b) => (
              <li key={b.path}><Link href={href(b)}><b>{label(b)}</b>{b.excerpt && <small>{b.excerpt}</small>}</Link></li>
            ))}
          </ul>
        </section>
      )}
    </aside>
  )
}

/** Aceleași legături, sub notiță, când fereastra e prea îngustă pentru panou. */
export function LinkChips({ path }: { path: string }) {
  const { items } = useVault()
  const { nodes } = useMemo(() => around(items, path, 10), [items, path])
  if (!nodes.length) return null
  return <nav className="chips" aria-label={t('Legături', 'Links')}>{nodes.map((n) => <Link key={n.path} href={href(n)} style={{ background: tint(n) }}>{label(n)}</Link>)}</nav>
}
