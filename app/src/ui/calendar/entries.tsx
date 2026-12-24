'use client'
import { Pencil, Plus } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { type Occurrence, addDays, between, everyLabel, kindLabel, lateOnes, money, occurrences, payable, stateOf } from '../../core/calendar'
import type { Item } from '../../core/doc'
import { locale, lower, t } from '../../core/lang'
import { api, href } from '../api'
import { today, useVault } from '../vault'
import { EntryForm } from './form'
import { Tile } from './tile'
import './calendar.css'

/** „14 decembrie”, cu anul doar dacă nu e cel de acum. */
export const shortDay = (day: string) => {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long', ...(y !== new Date().getFullYear() && { year: 'numeric' }) })
}
/** „azi”, „mâine”, „în 5 zile”. */
export const until = (day: string) => {
  const days = Math.round((Date.parse(day) - Date.parse(today())) / 864e5)
  return Math.abs(days) <= 30 ? new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' }).format(days, 'day') : shortDay(day)
}

/** Care formular e deschis: unul nou pentru o zi, sau o intrare. */
export function useEntryForm() {
  const [open, set] = useState<{ path?: string; day?: string } | null>(null)
  return {
    add: (day?: string) => set({ day }),
    edit: (path: string) => set({ path }),
    form: open && <EntryForm {...open} close={() => set(null)} />,
  }
}

/** Bifa de plătit. Se vede pusă din prima, nu abia după ce răspunde serverul. */
function Tick({ o, named }: { o: Occurrence<Item>; named?: boolean }) {
  const { refresh, fail } = useVault()
  const [wish, set] = useState<boolean>()
  const checked = wish ?? o.state === 'paid'
  const change = () => {
    set(!checked)
    void api.tick(o.it.path, o.day, !checked).catch(fail).then(refresh).finally(() => set(undefined))
  }
  return (
    <label className="cal-tick">
      <input type="checkbox" checked={checked} onChange={change} aria-label={t('Plătit: {name}, {day}', 'Paid: {name}, {day}', { name: o.it.name, day: shortDay(o.day) })} />
      <span aria-hidden={named || undefined}>{t('plătit', 'paid')}</span>
    </label>
  )
}

/** Rândurile unor zile din calendar, cu bifa de plătit și creionul. */
export function Due({ list, edit, when = true }: { list: Occurrence<Item>[]; edit(path: string): void; when?: boolean }) {
  return (
    <ul className="due">
      {list.map((o) => {
        const e = o.it.cal!
        const meta = [when && until(o.day), lower(kindLabel(e.kind)), e.every && everyLabel(e.every)].filter(Boolean).join(' · ')
        return (
          <li key={o.it.path + o.day} data-state={o.state}>
            <Tile name={o.it.name} cal={e} />
            <Link href={href(o.it)}><b>{o.it.name}</b><small>{o.state === 'late' && <em>{t('nebifat', 'not checked off')} · </em>}{meta}</small></Link>
            {payable(e) && !!e.sum && <span className="sum">{money(e.sum, e.currency ?? '', locale())}</span>}
            {o.state !== 'none' && <Tick o={o} named />}
            <button className="icon" aria-label={t('Schimbă {name}', 'Edit {name}', { name: o.it.name })} onClick={() => edit(o.it.path)}><Pencil size={17} /></button>
          </li>
        )
      })}
    </ul>
  )
}

/** Pe pagina unei zile: ce cade atunci. Azi arată și ce a rămas nebifat din urmă. */
export function DayEntries({ day }: { day: string }) {
  const { items } = useVault()
  const { add, edit, form } = useEntryForm()
  const now = today()
  const list = between(items, day, day, now)
  const late = day === now ? lateOnes(items, now) : []
  return (
    <section className="day-entries" aria-label={t('În calendar', 'On the calendar')}>
      {late.length > 0 && <><h2>{t('Au rămas nebifate', 'Not checked off yet')}</h2><Due list={late} edit={edit} /></>}
      {list.length > 0 && <Due list={list} edit={edit} when={false} />}
      <button className="add-entry" onClick={() => add(day)}><Plus size={16} aria-hidden="true" />{t('Adaugă în calendar', 'Add to the calendar')}</button>
      {form}
    </section>
  )
}

/** Sub titlul notiței unei intrări: ce e, când vine și butonul de schimbat. */
export function EntryStrip({ it }: { it: Item }) {
  const { edit, form } = useEntryForm()
  const e = it.cal!
  const now = today()
  const late = occurrences(e, addDays(now, -92), addDays(now, -1)).find((d) => stateOf(e, d, now) === 'late')
  const next = late ?? occurrences(e, now, addDays(now, 366 * 5))[0]
  const state = next ? stateOf(e, next, now) : 'none'
  return (
    <section className="entry-strip" aria-label={t('În calendar', 'On the calendar')}>
      <Tile name={it.name} cal={e} />
      <div>
        <b>{[kindLabel(e.kind), e.every && everyLabel(e.every), payable(e) && e.sum && money(e.sum, e.currency ?? '', locale())].filter(Boolean).join(' · ')}</b>
        <small>
          {next ? <Link href="/zile">{late ? t('nebifat din ', 'not checked off since ') : t('următoarea: ', 'next: ')}{shortDay(next)}</Link> : e.day ? t('nu mai urmează nimic', 'nothing more to come') : t('fără zi', 'no day')}
          {e.bad.length > 0 && <em> · {t('de reparat în antet: {bad}', 'to fix in the front matter: {bad}', { bad: e.bad.join(', ') })}</em>}
        </small>
      </div>
      {next && state !== 'none' && <Tick key={next} o={{ it, day: next, state }} />}
      <button className="btn soft" onClick={() => edit(it.path)}>{t('Editează', 'Edit')}</button>
      {form}
    </section>
  )
}
