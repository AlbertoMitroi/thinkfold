'use client'
import { t } from '../../core/lang'
import { Rays } from '../../ui/ink'

/** O pagină s-a stricat. Notițele sunt pe disc, iar ce era nesalvat stă în browser. */
export default function Broken({ reset }: { reset(): void }) {
  return (
    <div className="empty" role="alert">
      <Rays size={40} />
      <h1 className="mark">{t('Pagina nu s-a putut afișa', 'This page couldn’t load')}</h1>
      <p>{t('Notițele tale sunt la locul lor. Încearcă încă o dată.', 'Your notes are safe. Try once more.')}</p>
      <button className="btn" onClick={reset}>{t('Încearcă din nou', 'Try again')}</button>
    </div>
  )
}
