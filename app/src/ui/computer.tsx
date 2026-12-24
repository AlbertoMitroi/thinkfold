'use client'
import { lang, pick, t } from '../core/lang'
import { Check, Copy, Smartphone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { call } from './api'
import { useFragment } from './look'
import { ago, useVault } from './vault'
import { rich } from './marks'

const send = <T,>(url: string, body: unknown) => call<T>(url, { method: 'POST', body: JSON.stringify(body) })

export function Line({ text }: { text: string }) {
  const [ok, setOk] = useState(false)
  return <div className="line"><code>{text}</code><button className="icon" aria-label={t('Copiază', 'Copy')} onClick={() => void navigator.clipboard.writeText(text).then(() => { setOk(true); setTimeout(() => setOk(false), 1500) })}>{ok ? <Check size={18} /> : <Copy size={18} />}</button></div>
}

interface Tools { mode: 'full' | 'read' | 'off'; tools: { id: string; name: string; on: boolean; stale?: boolean }[]; command: string[]; after?: string }
/** Leagă asistenții de folderul de notițe. Doar pe calculator: schimbă setările lor. */
export function Assistants() {
  const { say, fail } = useVault()
  const [at, setAt] = useState<Tools | null>(null)
  const [busy, setBusy] = useState('')
  useEffect(() => { call<Tools>('/api/mcp').then(setAt, () => {}) }, [])
  if (!at) return null
  const set = async (id: string, name: string, on: boolean) => {
    setBusy(id)
    try { const r = await send<Tools>('/api/mcp', { id, on }); setAt(r); say(on ? r.after ?? t('{name} e conectat. Repornește-l ca să vadă Thinkfold.', '{name} is connected. Restart it so it sees Thinkfold.', { name }) : t('Am deconectat {name}.', '{name} is disconnected.', { name })) } catch (e) { fail(e) }
    setBusy('')
  }
  return (
    <section>
      <div>
        <h2>{t('Asistenți AI', 'AI assistants')}</h2>
        {at.mode === 'off' ? <p className="hint">{t('Firma ta nu permite conectarea asistenților.', 'Your company doesn’t allow connecting assistants.')}</p> : (
          <>
            <p className="hint">{at.mode === 'read' ? t('Asistenții bifați pot căuta și citi în notițele tale.', 'Checked assistants can search and read your notes.') : t('Asistenții bifați pot căuta, citi și scrie în notițele tale.', 'Checked assistants can search, read, and write in your notes.')} {t('Textul pe care îl deschid ajunge la firma asistentului.', 'Any text they open goes to the company behind them.')}</p>
            {at.tools.map((a) => <label key={a.id} className="tick"><input type="checkbox" checked={a.on && !a.stale} disabled={!!busy} onChange={(e) => void set(a.id, a.name, e.target.checked)} />{busy === a.id ? t('{name}, o clipă...', '{name}, one moment...', { name: a.name }) : a.stale ? t('{name}, conectează-l din nou: Thinkfold s-a mutat', '{name}, connect it again: Thinkfold has moved', { name: a.name }) : a.name}</label>)}
            <details className="more"><summary>{t('Alt asistent', 'Another assistant')}</summary><p className="hint">{t('Orice program care acceptă MCP poate porni serverul cu această comandă:', 'Any app that supports MCP can start the server with this command:')}</p><Line text={at.command.map((a) => (/\s/.test(a) ? `"${a}"` : a)).join(' ')} /></details>
          </>
        )}
      </div>
    </section>
  )
}

interface Phone { installed: boolean; running: boolean; https: boolean; allowed: boolean; on: boolean; open?: boolean; url?: string; login?: string; qr: string | null; short: string | null }
/** Accesul de pe telefon, prin rețeaua Tailscale a omului. */
export function Phone() {
  const { say, fail } = useVault()
  const [at, setAt] = useState<Phone | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { call<Phone>('/api/telefon').then(setAt, () => {}) }, [])
  // Meniul ferestrei native duce direct aici, iar secțiunea apare abia după ce a răspuns serverul.
  const wanted = useFragment() === 'telefon'
  const here = useRef<HTMLElement>(null)
  const there = !!at
  useEffect(() => { if (wanted && there) here.current?.scrollIntoView({ block: 'center' }) }, [wanted, there])
  // Codul de pe ecran ține cel mult zece minute.
  useEffect(() => {
    if (!at?.on) return
    const t = setInterval(() => { if (!document.hidden) call<Phone>('/api/telefon').then(setAt, () => {}) }, 4 * 60_000)
    return () => clearInterval(t)
  }, [at?.on])
  if (!at) return null
  const go = async (body: object, done: string) => { setBusy(true); try { setAt(await send<Phone>('/api/telefon', body)); say(done) } catch (e) { fail(e) } setBusy(false) }
  const why = !at.allowed ? t('Firma ta a oprit accesul de pe telefon.', 'Your company has turned off phone access.')
    : !at.installed ? <>{rich(pick(lang())('Ai nevoie de <1>Tailscale</1> pe calculator și pe telefon, cu același cont. E o rețea privată, criptată, doar între dispozitivele tale.', 'You need <1>Tailscale</1> on your computer and phone, with the same account. It’s a private, encrypted network between your own devices.'), [(c) => <a className="link" href="https://tailscale.com/download" target="_blank" rel="noreferrer">{c}</a>])}</>
    : !at.running ? t('Tailscale e instalat, dar oprit. Pornește-l și intră în cont.', 'Tailscale is installed but off. Turn it on and sign in.')
    : at.on ? t('Scanează cu telefonul, cu Tailscale pornit. Apoi, din meniul browserului, alege „Adaugă pe ecranul principal”.', 'Scan with your phone, with Tailscale on. Then pick “Add to Home Screen” in the browser menu.')
    : t('Deschizi aceleași notițe de pe telefon, de oriunde, prin rețeaua ta Tailscale. Legătura e criptată și nimic nu e deschis spre internet. Calculatorul trebuie să fie pornit.', 'Open the same notes on your phone, from anywhere, over your Tailscale network. The connection is encrypted and nothing is open to the internet. Your computer has to be on.')
  return (
    <section id="telefon" ref={here}>
      <div>
        <h2>{t('Pe telefon', 'On your phone')}</h2>
        {at.open && <p className="notice" role="alert">{t('Oricine de pe internet poate ajunge la adresă, prin Funnel. Oprește Funnel în Tailscale.', 'Anyone on the internet can reach this address through Funnel. Turn Funnel off in Tailscale.')}</p>}
        <p className="hint">{why}</p>
        {at.on && at.qr && (
          <div className="pair">
            <div className="qr" role="img" aria-label={t('Cod QR pentru telefon', 'QR code for your phone')} dangerouslySetInnerHTML={{ __html: at.qr }} />
            <div><p className="hint">{t('Fără cameră, deschide', 'No camera? Open')}</p><p><b>{at.url?.replace('https://', '')}</b></p><p className="hint">{t('și scrie codul', 'and type the code')}</p><p className="code">{at.short}</p></div>
          </div>
        )}
      </div>
      <div className="acts">
        {at.on ? (
          <>
            <button className="btn soft" disabled={busy} onClick={() => void go({ lock: true }, t('Toate telefoanele sunt deconectate.', 'All phones are signed out.'))}>{t('Deconectează telefoanele', 'Sign out phones')}</button>
            <button className="btn soft" disabled={busy} onClick={() => void go({ on: false }, t('Telefonul nu mai are acces.', 'Your phone no longer has access.'))}>{t('Oprește accesul', 'Turn off access')}</button>
          </>
        ) : at.allowed && at.running && <button className="btn soft" disabled={busy} onClick={() => void go({ on: true }, t('Accesul e pornit. Scanează codul cu telefonul.', 'Access is on. Scan the code with your phone.'))}><Smartphone size={18} aria-hidden="true" />{busy ? t('Se pornește...', 'Starting...') : t('Pornește accesul', 'Turn on access')}</button>}
      </div>
    </section>
  )
}

/** Ce au schimbat asistenții, cel mai nou primul. */
export function Journal() {
  const [all, setAll] = useState<{ at: string; who: string; did: string; about: string }[]>([])
  const [more, setMore] = useState(false)
  useEffect(() => { call<typeof all>('/api/jurnal').then(setAll, () => {}) }, [])
  if (!all.length) return null
  return (
    <section>
      <div>
        <h2>{t('Ce au schimbat asistenții', 'What assistants changed')}</h2>
        <ul className="journal">{all.slice(0, more ? 60 : 6).map((e, i) => <li key={i}><span>{e.did}{e.about && <>: <b>{e.about.replace(/^.*\/|\.(md|excalidraw)$/g, '')}</b></>}</span><small>{e.who}, {ago(Date.parse(e.at))}</small></li>)}</ul>
        {all.length > 6 && !more && <button className="link" onClick={() => setMore(true)}>{t('Arată mai multe', 'Show more')}</button>}
      </div>
    </section>
  )
}
