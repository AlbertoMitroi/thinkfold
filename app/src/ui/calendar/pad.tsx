'use client'
import { ChevronLeft, ChevronRight, Plus, TriangleAlert, Check } from 'lucide-react'
import { type CSSProperties, type PointerEvent, type Ref, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { type Occurrence, addMonths, between, sheetDays, weekStart } from '../../core/calendar'
import type { Item } from '../../core/doc'
import { locale, t } from '../../core/lang'
import { DayLink } from '../links'
import { dayPath, isDay, label, today } from '../vault'
import { type Parts, type Pt, draw, hold } from './curl'
import { Tile } from './tile'

export const monthName = (month: string, how: 'long' | 'short' = 'long') => new Date(Number(month.slice(0, 4)), Number(month.slice(5)) - 1, 1).toLocaleDateString(locale(), { month: how }).replace(/^./, (c) => c.toLocaleUpperCase(locale()))
export const nextMonth = (month: string, by: number) => addMonths(`${month}-01`, by).slice(0, 7)

const weekdays = (first: number) => Array.from({ length: 7 }, (_, i) =>
  // 1 ianuarie 2024 a fost luni.
  new Date(2024, 0, 1 + ((first + i) % 7)).toLocaleDateString(locale(), { weekday: 'short' }).replace('.', '').replace(/^./, (c) => c.toLocaleUpperCase(locale())))

const said = (o: Occurrence<Item>) => (o.state === 'paid' ? t('{name}, plătit', '{name}, paid', { name: o.it.name }) : o.state === 'late' ? t('{name}, nebifat', '{name}, not checked off', { name: o.it.name }) : o.it.name)

function Cell({ day, month, list, note, add }: { day: string; month: string; list: Occurrence<Item>[]; note: boolean; add?(day: string): void }) {
  const now = today()
  const out = !day.startsWith(month)
  const nr = Number(day.slice(8))
  // Deasupra stă ce cere atenție: întârziat, apoi de bifat, apoi restul.
  const rank = { late: 0, open: 1, none: 2, paid: 3 }
  const [one, two] = [...list].sort((a, b) => rank[a.state] - rank[b.state])
  const more = list.length - 2
  const name = [label({ path: dayPath(day), name: day }), ...list.map(said), note && t('are notițe', 'has notes')].filter(Boolean).join(', ')
  return (
    <div className={['cal-cell', out && 'is-out', note && 'has', day === now && 'is-today'].filter(Boolean).join(' ')}>
      <DayLink day={day} aria-label={name} aria-current={add && day === now ? 'date' : undefined} draggable={false}
        onKeyDown={(e) => { if (add && e.key === '+') { e.preventDefault(); add(day) } }}>
        {one ? (
          <span className={two ? 'stack two' : 'stack'}>
            {two && <Tile name={two.it.name} cal={two.it.cal} />}
            <Tile name={one.it.name} cal={one.it.cal} />
            {more > 0 && <span className="cal-more">+{more}</span>}
            <span className={'pill ' + one.state}>
              {one.state === 'paid' && <Check size={12} strokeWidth={3.2} aria-hidden="true" />}
              {one.state === 'late' && <TriangleAlert size={12} strokeWidth={2.6} aria-hidden="true" />}
              {nr}
            </span>
          </span>
        ) : <span className="num">{nr}</span>}
      </DayLink>
      {add && !list.length && <button className="cal-plus" tabIndex={-1} aria-label={t('Adaugă în calendar, {day}', 'Add to the calendar, {day}', { day })} onClick={() => add(day)}><Plus size={14} aria-hidden="true" /></button>}
    </div>
  )
}

/** O foaie cu o lună. Cea de dedesubt e doar de văzut: fără `go` și fără `add`. */
function Leaf({ month, items, go, add }: { month: string; items: Item[]; go?(by: number): void; add?(day: string): void }) {
  const first = weekStart(locale())
  const days = sheetDays(month, first)
  const list = between(items, days[0], days.at(-1)!, today())
  const notes = new Set(items.filter((i) => isDay(i.path)).map((i) => i.name))
  const Title = go ? 'h1' : 'div'
  return (
    <>
      <header className="cal-title">
        <Title className="cal-month" aria-live={go ? 'polite' : undefined}>{monthName(month)} <span>{month.slice(0, 4)}</span></Title>
        <button className="icon" tabIndex={go ? 0 : -1} aria-label={t('Luna dinainte', 'Previous month')} onClick={() => go?.(-1)}><ChevronLeft size={24} strokeWidth={1.6} /></button>
        <button className="icon" tabIndex={go ? 0 : -1} aria-label={t('Luna următoare', 'Next month')} onClick={() => go?.(1)}><ChevronRight size={24} strokeWidth={1.6} /></button>
      </header>
      <div className="cal-week" aria-hidden="true">{weekdays(first).map((w) => <b key={w}>{w}</b>)}</div>
      <div className={go ? 'cal-grid month' : 'cal-grid'} style={{ '--rows': days.length / 7 } as CSSProperties}>
        {days.map((day) => <Cell key={day} day={day} month={month} list={list.filter((o) => o.day === day)} note={notes.has(day)} add={add} />)}
      </div>
    </>
  )
}

export interface PadRef { go(month: string): void; step(by: number): void }

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const ease = (k: number) => 1 - (1 - k) ** 3
/** Cât iese colțul când stă. */
const EAR = 24

/** Blocul de foi: cea de sus se poate trage de colț și rupe, dedesubt e luna care urmează. */
export function Pad({ month, onMonth, items, add, ref }: { month: string; onMonth(m: string): void; items: Item[]; add(day: string): void; ref: Ref<PadRef> }) {
  const [under, setUnder] = useState<string | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const top = useRef<HTMLDivElement>(null)
  const shade = useRef<HTMLDivElement>(null)
  const curl = useRef<HTMLDivElement>(null)
  const flap = useRef<HTMLDivElement>(null)
  const below = useRef<HTMLDivElement>(null)
  const air = useRef<HTMLDivElement>(null)
  const corner = useRef<HTMLDivElement>(null)
  /** Unde e colțul acum, față de colțul din dreapta jos (0, 0). */
  const pose = useRef<Pt>([0, 0])
  const run = useRef<{ frame: number; end(): void } | null>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean; trail: { at: number; l: number }[] } | null>(null)
  /** Luna spre care mergem. Cinci apăsări repezi sunt cinci luni, și dacă foaia încă n-a apucat să cadă. */
  const goal = useRef(month)

  const size = () => [box.current!.clientWidth, box.current!.clientHeight] as const
  // Plecat de pe pagină în mijlocul unei mișcări: nu mai e nimic de desenat.
  useEffect(() => () => cancelAnimationFrame(run.current?.frame ?? 0), [])
  const paint = useCallback((dx: number, dy: number) => {
    if (!box.current) return
    const [w, h] = size()
    const [x, y] = hold(w, h, w + dx, h + dy)
    pose.current = [x - w, y - h]
    draw({ top: top.current!, shade: shade.current!, curl: curl.current!, flap: flap.current! } satisfies Parts, w, h, x, y)
  }, [])
  const idle = useCallback((big = false) => paint(-EAR * (big ? 1.9 : 1) * 0.86, -EAR * (big ? 1.9 : 1) * 0.6), [paint])

  useLayoutEffect(() => { if (!run.current && !drag.current) { goal.current = month; idle() } }, [month, idle])
  useEffect(() => {
    const watch = new ResizeObserver(() => { if (!run.current && !drag.current) idle() })
    watch.observe(box.current!)
    return () => watch.disconnect()
  }, [idle])

  /** Duce colțul până la `to`, lin. */
  const slide = (to: Pt, ms: number, done: () => void) => {
    const from = pose.current
    const start = performance.now()
    const me = { frame: 0, end: () => { cancelAnimationFrame(me.frame); run.current = null; done() } }
    const step = (now: number) => {
      const k = ease(Math.min(1, (now - start) / ms))
      paint(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k)
      if (now - start < ms) me.frame = requestAnimationFrame(step)
      else me.end()
    }
    run.current = me
    me.frame = requestAnimationFrame(step)
  }

  /** O copie a foii de sus, cu îndoitura ei, care rămâne în aer cât foaia adevărată se schimbă. */
  const copy = () => {
    const ghost = document.createElement('div')
    ghost.className = 'cal-ghost'
    ghost.setAttribute('aria-hidden', 'true')
    ghost.inert = true
    for (const part of [top.current!, curl.current!]) ghost.append(part.cloneNode(true))
    // Copia nu trebuie luată drept foaia adevărată.
    ghost.querySelector('.month')?.classList.remove('month')
    ghost.querySelector('.cal-front')?.classList.remove('cal-front')
    return ghost
  }
  const clear = () => { air.current!.replaceChildren(); below.current!.replaceChildren() }

  /** Foaia se rupe pe perforație și cade; dedesubt era deja luna `to`. */
  const tear = (to: string) => {
    const ghost = copy()
    ghost.classList.add('ripped')
    air.current!.append(ghost)
    pose.current = [0, 0]
    setUnder(null)
    onMonth(to)
    ghost.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(-3%, 7%) rotate(-3deg)', opacity: 1, offset: 0.25 }, { transform: 'translate(-12%, 62%) rotate(-11deg)', opacity: 0 }],
      { duration: 560, easing: 'cubic-bezier(.45, .05, .8, .55)', fill: 'forwards' }).finished.then(() => ghost.remove(), () => {})
  }

  const go = (to: string) => {
    const from = goal.current
    run.current?.end()
    clear()
    if (to === from) return
    goal.current = to
    if (calm()) return onMonth(to)
    if (to > from) {
      setUnder(to)
      const [w, h] = size()
      slide([-w * 0.5, -h * 0.4], 240, () => tear(to))
    } else {
      // Înapoi: foaia dinainte se așază de sus peste cea de acum.
      const old = copy()
      below.current!.append(old)
      onMonth(to)
      top.current!.animate([{ transform: 'translateY(-38%) rotate(3deg)', opacity: 0 }, { transform: 'translateY(-4%) rotate(.6deg)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }],
        { duration: 340, easing: 'cubic-bezier(.2, .7, .3, 1)' }).finished.then(() => old.remove(), () => old.remove())
    }
  }
  const step = (by: number) => go(nextMonth(goal.current, by))
  useImperativeHandle(ref, () => ({ go, step }))

  const down = (e: PointerEvent) => {
    if (e.button > 0) return
    run.current?.end()
    clear()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, moved: false, trail: [] }
  }
  const move = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
      d.moved = true
      setUnder(nextMonth(month, 1))
    }
    const b = box.current!.getBoundingClientRect()
    const x = e.clientX - b.right, y = e.clientY - b.bottom
    d.trail = [...d.trail.filter((p) => e.timeStamp - p.at < 90), { at: e.timeStamp, l: Math.hypot(x, y) }]
    cancelAnimationFrame(run.current?.frame ?? 0)
    run.current = { frame: requestAnimationFrame(() => paint(Math.min(x, -2), Math.min(y, -2))), end: () => { run.current = null } }
  }
  const up = (e: PointerEvent) => {
    const d = drag.current
    if (!d) return
    drag.current = null
    if (!d.moved) {
      // O atingere fără tragere: apasă ce e dedesubt, de exemplu ziua 31.
      const hit = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el !== corner.current)
      return (hit?.closest('a, button') as HTMLElement | null)?.click()
    }
    run.current?.end()
    const [w, h] = size()
    const length = Math.hypot(...pose.current)
    const [old] = d.trail
    const speed = old && e.timeStamp > old.at ? (length - old.l) / (e.timeStamp - old.at) : 0
    if (e.type === 'pointerup' && (length > 0.42 * Math.hypot(w, h) || (speed > 0.7 && length > 70))) {
      const to = goal.current = nextMonth(month, 1)
      return calm() ? (setUnder(null), onMonth(to)) : tear(to)
    }
    slide([-EAR * 0.86, -EAR * 0.6], calm() ? 0 : 280, () => setUnder(null))
  }

  return (
    <div className="cal-pad">
      <div className="cal-stub" aria-hidden="true" />
      <div className="cal-leaves" ref={box}>
        <div className="cal-leaf cal-behind" inert aria-hidden="true"><Leaf month={under ?? nextMonth(month, 1)} items={items} /></div>
        <div className="cal-shade" ref={shade} aria-hidden="true" />
        <div ref={below} />
        <div className="cal-leaf cal-front" ref={top}><Leaf month={month} items={items} go={step} add={add} /></div>
        <div className="cal-curl" ref={curl} aria-hidden="true"><div className="cal-flap" ref={flap} /></div>
        <div ref={air} />
        <div className="cal-corner" ref={corner} aria-hidden="true" title={t('Trage de colț', 'Drag the corner')}
          onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
          onPointerEnter={(e) => { if (e.pointerType === 'mouse' && !drag.current && !run.current) slide([-EAR * 1.6, -EAR * 1.15], calm() ? 0 : 180, () => {}) }}
          onPointerLeave={() => { if (!drag.current && pose.current[0] > -EAR * 2) slide([-EAR * 0.86, -EAR * 0.6], calm() ? 0 : 180, () => {}) }} />
      </div>
    </div>
  )
}
