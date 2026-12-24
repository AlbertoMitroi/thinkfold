'use client'
import { Download, RefreshCw, Sparkles, X } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { locale, t } from '../core/lang'
import { releases } from '../core/news'
import type { Step } from '../server/update'
import { call } from './api'
import { useFragment } from './look'
import { Dialog } from './shell'
import { useVault } from './vault'

/** Ce știe calculatorul despre versiuni. Pe telefon și în demo nu răspunde nimeni, deci rămâne `null`, iar butoanele nu apar. */
export interface Version { version: string; can: boolean; why?: string; auto: boolean; latest?: { version: string; news: string[] }; step?: Step; error?: string; wrong?: string[]; fresh: boolean }
const AT = '/api/actualizare'
let now: Version | null = null
const listeners = new Set<() => void>()
const put = (v: Version) => { now = v; listeners.forEach((l) => l()); return v }
const send = async (body: object) => put(await call<Version>(AT, { method: 'POST', body: JSON.stringify(body) }))
export const loadVersion = () => call<Version>(AT).then(put, () => null)
const useVersion = () => useSyncExternalStore((l) => { listeners.add(l); return () => { listeners.delete(l) } }, () => now, () => null)

/** În josul barei: o versiune nouă, sau ce a adus ultima. Rămâne până o vede omul. */
export function Fresh() {
  const v = useVersion()
  if (v?.latest) return <Link href="/setari#versiune" className="fresh"><Download size={17} aria-hidden="true" /><span>{t('Versiunea {version} e gata', 'Version {version} is ready', { version: v.latest.version })}</span></Link>
  if (!v?.fresh) return null
  const seen = () => void send({ seen: true }).catch(() => {})
  return (
    <div className="fresh">
      <Link href="/setari#noutati" onClick={seen}><Sparkles size={17} aria-hidden="true" /><span>{t('Ce e nou în {version}', 'What’s new in {version}', { version: v.version })}</span></Link>
      <button className="icon" aria-label={t('Închide', 'Close')} onClick={seen}><X size={16} /></button>
    </div>
  )
}

export function VersionPart() {
  const v = useVersion()
  const { fail } = useVault()
  const all = releases()
  const wanted = useFragment()
  const here = useRef<HTMLElement>(null)
  const [busy, setBusy] = useState(false)
  const [asked, setAsked] = useState(false)
  const [going, setGoing] = useState(false)
  useEffect(() => { void loadVersion() }, [])
  // Din meniul ferestrei native: „Caută o versiune nouă” ajunge aici și caută pe loc.
  const look = async () => { setBusy(true); try { await send({ check: true }); setAsked(true) } catch (e) { fail(e) } setBusy(false) }
  const can = !!v?.can
  useEffect(() => { if (wanted === 'actualizare' && can) void look() }, [wanted, can]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (['versiune', 'actualizare', 'noutati'].includes(wanted)) here.current?.scrollIntoView({ block: 'center' }) }, [wanted])
  const go = async () => {
    setBusy(true)
    // Ce scrii acum ajunge întâi pe disc: serverul lipsește câteva secunde.
    window.dispatchEvent(new Event('tf:flush'))
    await new Promise((r) => setTimeout(r, 500))
    try { await send({ go: true }); setGoing(true) } catch (e) { fail(e) }
    setBusy(false)
  }
  const day = (d: string) => new Date(d + 'T12:00').toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <section id="versiune" ref={here}>
      <div>
        <h2>{t('Versiunea {version}', 'Version {version}', { version: v?.version ?? all[0].version })}</h2>
        {v && !v.can && <p className="hint">{coded(v.why ?? '')}</p>}
        {v?.can && (v.latest
          ? <><p><b>{t('Versiunea {version} e gata', 'Version {version} is ready', { version: v.latest.version })}</b></p><ul className="news">{v.latest.news.map((x) => <li key={x}>{coded(x)}</li>)}</ul></>
          : <p className="hint" role="status">{asked ? t('Ai cea mai nouă versiune.', 'You have the newest version.') : v.auto ? t('Thinkfold întreabă npm o dată pe zi. Nu trimite nimic despre tine.', 'Thinkfold asks npm once a day. It sends nothing about you.') : t('Thinkfold caută o versiune nouă doar când apeși butonul.', 'Thinkfold looks for a new version only when you press the button.')}</p>)}
        {v?.wrong?.map((w) => <p key={w} className="notice"><span>{coded(w)}</span></p>)}
        {v?.can && <label className="tick"><input type="checkbox" checked={v.auto} onChange={(e) => void send({ auto: e.target.checked }).catch(fail)} />{t('Caută singur, o dată pe zi', 'Look by itself, once a day')}</label>}
        <details className="log" id="noutati" key={String(wanted === 'noutati')} open={wanted === 'noutati'}>
          <summary>{t('Ce e nou', 'What’s new')}</summary>
          {all.map((r) => <div key={r.version}><h3>{r.version} <small>{day(r.day)}</small></h3><ul className="news">{r.items.map((x) => <li key={x}>{coded(x)}</li>)}</ul></div>)}
        </details>
      </div>
      {v?.can && (
        <div className="acts">
          {v.latest || v.wrong
            ? <button className="btn" disabled={busy} onClick={() => void go()}><Download size={18} aria-hidden="true" />{busy ? t('O clipă...', 'One moment...') : v.latest ? t('Actualizează acum', 'Update now') : t('Mai încearcă', 'Try again')}</button>
            : <button className="btn soft" disabled={busy} onClick={() => void look()}><RefreshCw size={18} aria-hidden="true" />{busy ? t('Se caută...', 'Looking...') : t('Caută o versiune nouă', 'Check for updates')}</button>}
        </div>
      )}
      {going && <Going from={v!.version} close={() => setGoing(false)} />}
    </section>
  )
}

/** Comenzile vin între apostrofuri inverse, ca în terminal. Aici se văd ca o comandă. */
const coded = (text: string) => text.split('`').map((x, i) => (i % 2 ? <code key={i}>{x}</code> : x))
const steps = (): [Step, string][] => [['download', t('Se descarcă versiunea nouă', 'Downloading the new version')], ['install', t('Se instalează', 'Installing')], ['settle', t('Se pun toate la loc', 'Putting everything in place')]]
/** Cât se schimbă versiunea. Serverul dispare câteva secunde, deci pagina așteaptă aici, nu într-o notiță deschisă. */
function Going({ from, close }: { from: string; close(): void }) {
  const [step, setStep] = useState<Step>('download')
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    // Aplicația nativă se redeschide singură cu versiunea nouă. O pagină de browser se reîncarcă ea.
    const native = / Electron\//.test(navigator.userAgent)
    const tick = async () => {
      if (!live) return
      try {
        const v = await call<Version>(AT)
        if (v.version !== from && !(native && v.step)) return location.reload()
        if (v.step) setStep(v.step === 'look' ? 'download' : v.step)
        else if (v.error) return setError(v.error)
        else return location.reload()
      } catch { setStep((s) => (s === 'download' ? 'install' : s)) }
      setTimeout(() => void tick(), 900)
    }
    const first = setTimeout(() => void tick(), 900)
    return () => { live = false; clearTimeout(first) }
  }, [from])
  const all = steps()
  const at = all.findIndex(([s]) => s === step)
  return (
    <Dialog close={() => { if (error) close() }} label={t('Se actualizează Thinkfold', 'Updating Thinkfold')}>
      <div className="going">
        <h2>{error ? t('Actualizarea nu a mers', 'The update didn’t work') : t('Se actualizează Thinkfold', 'Updating Thinkfold')}</h2>
        {error ? <p role="alert">{coded(error)}</p> : <ol role="status">{all.map(([s, text], i) => <li key={s} data-at={i < at ? 'done' : i === at ? 'now' : undefined}>{text}</li>)}</ol>}
        <p className="hint">{error ? t('Ai rămas pe versiunea {version}, iar notițele nu au fost atinse.', 'You are still on version {version}, and your notes were not touched.', { version: from }) : t('De obicei durează sub un minut. Thinkfold revine singur, unde ai rămas.', 'It usually takes under a minute. Thinkfold comes back by itself, where you left off.')}</p>
      </div>
      {error && <footer><span /><button className="btn" onClick={close}>{t('Închide', 'Close')}</button></footer>}
    </Dialog>
  )
}
