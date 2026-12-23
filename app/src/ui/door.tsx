'use client'
import { t } from '../core/lang'
import { type FormEvent, useEffect, useState } from 'react'
import { call } from './api'
import { Logo } from './ink'

/** Aplicația nu recunoaște browserul ăsta. Pe calculator se intră din iconiță, pe telefon cu un cod. */
export function Door({ again }: { again(): Promise<void> }) {
  const [phone, setPhone] = useState<boolean | null>(null)
  const [bad, setBad] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    setPhone(!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
    const on = () => { if (!document.hidden) void again() }
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [again])
  const go = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true); setBad('')
    try {
      await call('/api/intra', { method: 'POST', body: JSON.stringify({ code: new FormData(e.currentTarget).get('cod') }) })
      await again()
    } catch (x) { setBad((x as Error).message) }
    setBusy(false)
  }
  if (phone === null) return <main className="door" />
  return (
    <main className="door">
      <Logo size={44} />
      <form onSubmit={(e) => void go(e)}>
        {phone ? (
          <>
            <h1 className="mark">{t('Conectează telefonul', 'Connect your phone')}</h1>
            <p>{t('Pe calculator, deschide Setări în Thinkfold și caută „Pe telefon”. Scrie aici codul scurt afișat acolo.', 'On your computer, open Settings in Thinkfold and find “On your phone”. Type the short code shown there.')}</p>
            <label>{t('Codul', 'Code')}<input className="field" name="cod" required autoComplete="one-time-code" autoCapitalize="characters" autoCorrect="off" spellCheck={false} maxLength={12} placeholder="ABCD-EFGH" aria-invalid={!!bad} aria-describedby={bad ? 'cod-rau' : undefined} /></label>
            {bad && <p className="hint danger" id="cod-rau" role="alert">{bad}</p>}
            <button className="btn" disabled={busy}>{busy ? t('O clipă...', 'One moment...') : t('Conectează', 'Connect')}</button>
          </>
        ) : (
          <>
            <h1 className="mark">{t('Deschide Thinkfold din iconiță', 'Open Thinkfold from its icon')}</h1>
            <p>{t('Browserul ăsta nu are încă acces. Deschide Thinkfold din iconița lui sau scrie în terminal:', 'This browser doesn’t have access yet. Open Thinkfold from its icon or type in a terminal:')}</p>
            <p><code>thinkfold open</code></p>
            <button type="button" className="btn soft" onClick={() => void again()}>{t('Mai încearcă', 'Try again')}</button>
          </>
        )}
      </form>
    </main>
  )
}
