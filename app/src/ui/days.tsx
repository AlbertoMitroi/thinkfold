'use client'
import { Download, Plus, TriangleAlert } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { addDays, between, ics, lateOnes, money, totals } from '../core/calendar'
import { locale, t } from '../core/lang'
import { href } from './api'
import { Due, useEntryForm } from './calendar/entries'
import { Pad, type PadRef, monthName, nextMonth } from './calendar/pad'
import { NotePage } from './doc-page'
import { download } from './files'
import { Row } from './lists'
import { useFragment } from './look'
import { Bar } from './shell'
import { dayPath, isDay, today, useVault } from './vault'

const DAY = /^\d{4}-\d{2}-\d{2}$/

/** Calendarul. Cu o zi după #, chiar pagina zilei, și dacă încă nu are fișier. */
export function DaysPage() {
  const open = useFragment()
  return DAY.test(open) ? <NotePage key={open} path={dayPath(open)} /> : <Calendar />
}

/** La întoarcere rămâi pe luna la care te uitai. */
let seen: string | undefined

function Calendar() {
  const { items, ready } = useVault()
  const { add, edit, form } = useEntryForm()
  const now = today()
  const current = now.slice(0, 7)
  const [month, setMonth] = useState(() => seen ?? current)
  const pad = useRef<PadRef>(null)
  useEffect(() => { seen = month }, [month])

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const by = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
      if (!by || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || (e.target as HTMLElement).closest('input, textarea, select, dialog, [contenteditable=true]')) return
      e.preventDefault()
      pad.current?.step(by)
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [])

  const entries = items.filter((i) => i.cal)
  const late = lateOnes(items, now)
  const soon = between(items, now, addDays(now, 45), now).filter((o) => o.state !== 'paid').slice(0, 6)
  const end = (m: string) => addDays(`${nextMonth(m, 1)}-01`, -1)
  const sums = (from: string, to: string) => totals(items, from, to).map(([c, s]) => money(s, c, locale())).join(' + ')
  const year = month.slice(0, 4)
  const [ofMonth, ofYear] = [sums(`${month}-01`, end(month)), sums(`${year}-01-01`, `${year}-12-31`)]
  const broken = entries.filter((i) => i.cal!.bad.length)
  const written = items.filter((i) => isDay(i.path) && i.name.startsWith(month)).sort((a, b) => b.name.localeCompare(a.name))
  return (
    <>
      <Bar><b>{t('Calendar', 'Calendar')}</b></Bar>
      <div className="page wide">
        <div className="cal">
          <div className="cal-tools">
            <button className="btn soft" onClick={() => pad.current?.go(current)}>{t('Azi', 'Today')}</button>
            <button className="btn" onClick={() => add(month === current ? now : `${month}-01`)}><Plus size={18} aria-hidden="true" />{t('Adaugă', 'Add')}</button>
          </div>
          <Pad ref={pad} month={month} onMonth={setMonth} items={items} add={add} />

          {late.length > 0 && <section><h2>{t('Au rămas nebifate', 'Not checked off yet')}</h2><Due list={late} edit={edit} /></section>}
          {soon.length > 0 && <section><h2>{t('Urmează', 'Coming up')}</h2><Due list={soon} edit={edit} /></section>}
          {(ofMonth || ofYear) && (
            <dl className="totals">
              <div><dt>{monthName(month)}</dt><dd>{ofMonth || '0'}</dd></div>
              <div><dt>{t('Tot anul {year}', 'All of {year}', { year })}</dt><dd>{ofYear || '0'}</dd></div>
            </dl>
          )}
          {broken.length > 0 && (
            <section className="broken">
              <h2><TriangleAlert size={17} aria-hidden="true" />{t('De reparat', 'To fix')}</h2>
              <ul>{broken.map((i) => <li key={i.path}><Link href={href(i)}>{i.name}</Link><span className="hint">{t('câmpuri scrise greșit: {bad}', 'badly written fields: {bad}', { bad: i.cal!.bad.join(', ') })}</span></li>)}</ul>
            </section>
          )}
          {ready && !entries.length && <p className="hint center">{t('Pune aici abonamente, plăți, zile de naștere și evenimente.', 'Put subscriptions, payments, birthdays and events here.')}</p>}
          {written.length > 0 && <section><h2>{t('Zile cu notițe', 'Days with notes')}</h2><ul className="rows">{written.map((i) => <Row key={i.path} it={i} />)}</ul></section>}
          {entries.length > 0 && <button className="add-entry" onClick={() => download(new Blob([ics(items)], { type: 'text/calendar' }), 'thinkfold.ics')}><Download size={16} aria-hidden="true" />{t('Exportă pentru alt calendar (.ics)', 'Export to another calendar (.ics)')}</button>}
        </div>
        {form}
      </div>
    </>
  )
}
