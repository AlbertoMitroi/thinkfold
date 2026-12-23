'use client'
import { ImagePlus } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { type FormEvent, useRef, useState } from 'react'
import { type CalKind, type Every, type Fields, KINDS, kindLabel, payable, writeEvery } from '../../core/calendar'
import { nameProblem } from '../../core/doc'
import { locale, t } from '../../core/lang'
import { api, href } from '../api'
import { Dialog } from '../shell'
import { today, useVault } from '../vault'
import { Tile, findLogo, useLogos } from './tile'

type Repeat = 'o-data' | 'saptamanal' | 'lunar' | 'trimestrial' | 'anual' | 'zile' | 'luni' // ro
const repeats = (): [Repeat, string][] => [
  ['o-data', t('O dată', 'Once')], ['saptamanal', t('Săptămânal', 'Weekly')], ['lunar', t('Lunar', 'Monthly')], ['trimestrial', t('La trei luni', 'Every three months')],
  ['anual', t('Anual', 'Yearly')], ['zile', t('La câteva zile', 'Every few days')], ['luni', t('La câteva luni', 'Every few months')], // ro
]
const split = (every: Every | undefined): [Repeat, number] => {
  const word = writeEvery(every)
  if (!word) return ['o-data', 2]
  return word.includes(' ') ? [every![1] === 'd' ? 'zile' : 'luni', every![0]] : [word as Repeat, 2] // ro
}
const USUAL: Record<CalKind, Repeat> = { abonament: 'lunar', plata: 'lunar', nastere: 'anual', eveniment: 'o-data' }
const currencyNow = () => localStorage.getItem('tf:moneda') ?? (locale().startsWith('ro') ? 'RON' : 'EUR')

/** Adaugă în calendar sau schimbă o intrare (`path`). */
export function EntryForm({ path, day, close }: { path?: string; day?: string; close(): void }) {
  const { items, refresh, say, fail } = useVault()
  const router = useRouter()
  const logos = useLogos()
  const it = path ? items.find((i) => i.path === path) : undefined
  const cal = it?.cal
  const [first] = useState(() => {
    const [every, n] = cal ? split(cal.every) : (['lunar', 2] as const)
    return { name: it?.name ?? '', kind: cal?.kind ?? ('abonament' as CalKind), day: cal?.day ?? day ?? today(), every, n, sum: cal?.sum === undefined ? '' : String(cal.sum), currency: cal?.currency ?? currencyNow(), until: cal?.until ?? '', tag: '', logo: cal?.logo ?? '' }
  })
  const [v, set] = useState(first)
  /** Ce a ales omul singur nu se mai schimbă după fel. */
  const [picked, setPicked] = useState(!!cal)
  const [busy, setBusy] = useState(false)
  const photo = useRef<HTMLInputElement>(null)
  const change = (next: Partial<typeof v>) => set((now) => ({ ...now, ...next }))
  const kind = (next: CalKind) => change({ kind: next, ...(!picked && { every: USUAL[next] }) })
  const bad = v.name.trim() ? nameProblem(v.name) : null
  /** „La câteva zile” sau „luni” cer și un număr. */
  const counted = (every: Repeat) => every === 'zile' || every === 'luni' // ro
  const fields = (of: typeof v): Fields => ({
    kind: of.kind, day: of.day || null, every: counted(of.every) ? `${of.n} ${of.every}` : of.every,
    sum: payable(of) && of.sum.trim() ? of.sum : null, currency: payable(of) && of.sum.trim() ? of.currency.trim() || null : null,
    until: of.until || null, logo: of.logo || null, ...(!it && { tag: of.tag.trim() || null }),
  })

  const done = async (job: () => Promise<unknown>) => {
    setBusy(true)
    try { await job(); await refresh(); close() } catch (e) { fail(e); setBusy(false) }
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (busy || !v.name.trim() || bad) return
    if (v.sum.trim()) localStorage.setItem('tf:moneda', v.currency.trim())
    void done(async () => {
      if (!it) {
        const out = await api.addEntry(v.name, fields(v))
        return say(t('E în calendar.', 'It’s on the calendar.'), false, { label: t('Deschide notița', 'Open the note'), run: () => router.push(href({ kind: 'note', path: out.path })) })
      }
      // Doar ce s-a schimbat: ce e scris de mână, chiar greșit, nu se atinge.
      const [now, was] = [fields(v), fields(first)]
      const diff = Object.fromEntries(Object.entries(now).filter(([k, x]) => x !== was[k as keyof Fields]))
      let at = it.path
      if (Object.keys(diff).length) await api.editEntry(at, diff)
      if (v.name.trim() !== it.name) at = (await api.rename(at, v.name.trim())).path
    })
  }
  const trash = () => done(async () => {
    const out = await api.trash(it!.path)
    say(t('E la gunoi.', 'Moved to the trash.'), false, { label: t('Pune la loc', 'Restore'), run: () => void api.restore(out.trashed).then(refresh, fail) })
  })
  const stopped = !!cal?.until && cal.until <= today()
  const stop = () => done(() => api.editEntry(it!.path, { until: stopped ? null : today() }))

  const guess = logos && payable(v) ? findLogo(v.name, logos) : undefined
  const few = v.every === 'zile' ? t('La câte zile', 'How many days') : t('La câte luni', 'How many months') // ro
  return (
    <Dialog close={close} label={it ? t('Schimbă intrarea', 'Edit entry') : t('Adaugă în calendar', 'Add to the calendar')}>
      <form className="entry-form" onSubmit={submit}>
        <div className="entry-name">
          <Tile name={v.name || '+'} cal={{ kind: v.kind, logo: v.logo || undefined }} />
          <input autoFocus={!it} value={v.name} maxLength={100} aria-label={t('Nume', 'Name')} aria-invalid={!!bad} placeholder={t('Cum îi zice?', 'What is it called?')} onChange={(e) => change({ name: e.target.value })} />
        </div>
        <div className="entry-body">
          {bad && <p className="hint bad" role="alert">{bad}</p>}
          <fieldset className="options"><legend>{t('Felul', 'Kind')}</legend>
            {KINDS.map((k) => <label key={k}><input type="radio" name="kind" checked={v.kind === k} onChange={() => kind(k)} /><span>{kindLabel(k)}</span></label>)}
          </fieldset>
          <div className="entry-row">
            <label>{t('Ziua', 'Day')}<input className="field" type="date" required value={v.day} onChange={(e) => change({ day: e.target.value })} /></label>
            <label>{t('Se repetă', 'Repeats')}<select className="field" value={v.every} onChange={(e) => { setPicked(true); change({ every: e.target.value as Repeat }) }}>{repeats().map(([id, text]) => <option key={id} value={id}>{text}</option>)}</select></label>
            {counted(v.every) && <label className="short">{few}<input className="field" type="number" min={1} max={999} required value={v.n} onChange={(e) => change({ n: Number(e.target.value) })} /></label>}
          </div>
          {payable(v) && (
            <div className="entry-row">
              <label>{t('Suma (dacă vrei)', 'Amount (optional)')}<input className="field" inputMode="decimal" value={v.sum} onChange={(e) => change({ sum: e.target.value })} /></label>
              <label className="short">{t('Moneda', 'Currency')}<input className="field" value={v.currency} maxLength={5} onChange={(e) => change({ currency: e.target.value })} /></label>
            </div>
          )}
          <details>
            <summary>{t('Mai multe', 'More options')}</summary>
            <div className="entry-row">
              <label>{t('Până la', 'Until')}<input className="field" type="date" min={v.day} value={v.until} onChange={(e) => change({ until: e.target.value })} /></label>
              {!it && <label>{t('Etichetă', 'Tag')}<input className="field" value={v.tag} maxLength={40} placeholder={t('casă', 'home')} onChange={(e) => change({ tag: e.target.value })} /></label>}
            </div>
            <fieldset className="entry-logos"><legend>{t('Sigla', 'Logo')}</legend>
              <button type="button" aria-pressed={!v.logo} onClick={() => change({ logo: '' })}>{t('După nume', 'From the name')}</button>
              <button type="button" onClick={() => photo.current?.click()}><ImagePlus size={16} aria-hidden="true" />{t('Imaginea ta', 'Your image')}</button>
              <input ref={photo} type="file" accept="image/png,image/jpeg,image/gif,image/webp,image/avif" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void api.upload(f).then((out) => change({ logo: out.path }), fail) }} />
              <div>
                {logos && Object.entries(logos.LOGOS).map(([id, [title]]) => <button type="button" key={id} aria-pressed={(v.logo || guess) === id} aria-label={title} title={title} onClick={() => change({ logo: id })}><Tile name={title} cal={{ logo: id }} /></button>)}
              </div>
            </fieldset>
          </details>
        </div>
        <footer>
          {it ? (
            <>
              <button type="button" className="btn soft" disabled={busy} onClick={() => void stop()}>{stopped ? t('Pornește din nou', 'Start again') : t('Oprește', 'Stop')}</button>
              <button type="button" className="btn soft" disabled={busy} onClick={() => void trash()}>{t('La gunoi', 'Move to trash')}</button>
              <button type="button" className="entry-open" onClick={() => { close(); router.push(href(it)) }}>{t('Deschide notița', 'Open the note')}</button>
              <span className="grow" />
            </>
          ) : <span className="hint">{t('Se notează doar. Nu plătește nimic.', 'This only keeps a note. It pays nothing.')}</span>}
          <button className="btn" disabled={busy || !v.name.trim() || !!bad}>{it ? t('Salvează', 'Save') : t('Adaugă', 'Add')}</button>
        </footer>
      </form>
    </Dialog>
  )
}
