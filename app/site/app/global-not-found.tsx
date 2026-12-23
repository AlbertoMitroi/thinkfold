import { ArrowRight } from 'lucide-react'
import type { Metadata } from 'next'
import { find } from '../../src/ui/site/pages'
import { Logo, Plane, Under } from '../../src/ui/ink'
import { Root, view } from '../../src/ui/root'
import './global-not-found.css'

export const metadata: Metadata = { title: 'Page not found · Thinkfold' }
export const viewport = view

/** O singură pagină pentru orice adresă greșită, deci vorbește în ambele limbi. */
export default function NotFound() {
  return (
    <Root lang="en">
      <div className="landing lost">
        <header className="top"><a href="/" aria-label="Thinkfold"><Logo size={38} line={false} /></a></header>
        <main className="hero">
          <div className="away" aria-hidden="true"><svg viewBox="0 0 420 150"><path d="M6 140C60 60 130 60 150 104S96 150 104 104S230 20 330 44" /></svg><Plane width={150} weight={8} /></div>
          <h1 className="mark">This page <Under color="var(--sun)" seed={6}>isn’t here.</Under></h1>
          <p>Check the address for a typo. The page may also have moved.</p>
          <a href="/" className="btn ink">Go to the home page <ArrowRight size={19} aria-hidden="true" /></a>
          <nav aria-label="Popular pages">{(['/instalare', '/functii', '/ajutor', '/intrebari', '/blog'] as const).map((key) => <a key={key} href={find(key, 'en').path}>{find(key, 'en').name}</a>)}</nav>
          <p lang="ro">Pagina asta nu e aici. Verifică dacă ai scris bine adresa. Se poate și să o fi mutat noi. <a href="/ro">Mergi la prima pagină</a></p>
        </main>
      </div>
    </Root>
  )
}
