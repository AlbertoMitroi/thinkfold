'use client'
import { useEffect, useState } from 'react'
import { type Entry, payable } from '../../core/calendar'
import { plain } from '../../core/doc'
import { api } from '../api'

type Logos = typeof import('./logos')
let loaded: Logos | null = null
let loading: Promise<Logos> | null = null
/** Siglele se încarcă doar când e ceva de desenat cu ele. */
export function useLogos() {
  const [logos, set] = useState(loaded)
  useEffect(() => {
    if (!logos) void (loading ??= import('./logos').then((m) => (loaded = m))).then(set)
  }, [logos])
  return logos
}

/** Sigla după nume: „Netflix Premium” și „abonament Apple Music” se găsesc singure. */
export function findLogo(name: string, logos: Logos) {
  const words = plain(name).split(/[^a-z0-9]+/).filter(Boolean)
  for (let size = words.length; size > 0; size--) {
    for (let i = 0; i + size <= words.length; i++) {
      const key = words.slice(i, i + size).join('')
      if (Object.hasOwn(logos.LOGOS, key)) return key
      if (Object.hasOwn(logos.ALIASES, key)) return logos.ALIASES[key]
    }
  }
}

/** Mereu aceeași înclinare pentru același nume. */
const tilt = (name: string) => ([...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 11) - 5

/** Pătrățica unei intrări: imaginea omului, sigla sau hârtie cu prima literă. */
export function Tile({ name, cal }: { name: string; cal?: Partial<Pick<Entry, 'kind' | 'logo'>> }) {
  const logos = useLogos()
  const style = { rotate: `${tilt(name)}deg` }
  if (cal?.logo?.startsWith('Fișiere/')) return <span className="tile" style={style} aria-hidden="true"><img src={api.image(cal.logo)} alt="" draggable={false} /></span> // ro
  // După nume ghicim doar la ce se plătește: ziua lui Claude nu primește sigla.
  const id = logos && (cal?.logo ?? (cal?.kind && payable({ kind: cal.kind }) ? findLogo(name, logos) : undefined))
  const logo = id && Object.hasOwn(logos.LOGOS, id) ? logos.LOGOS[id] : undefined
  if (!logo) return <span className="tile paper" style={style} aria-hidden="true">{[...name.trim()][0]?.toLocaleUpperCase() ?? '?'}</span>
  const [, bg, fg, art] = logo
  // Siglele color intră ca imagine: acolo un SVG nu poate rula nimic și nu cere nimic.
  return <span className="tile" style={{ ...style, background: bg }} aria-hidden="true">{fg ? <svg viewBox="0 0 24 24" fill={fg}><path d={art} /></svg> : <img className="cal-logo" src={`data:image/svg+xml,${encodeURIComponent(art)}`} alt="" draggable={false} />}</span>
}
