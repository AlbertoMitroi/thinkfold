import type { Metadata } from 'next'
import Link from 'next/link'
import { pick } from '../core/lang'
import { pageLang, titled } from '../server/page-lang'
import { BOOT } from '../ui/boot'
import { Logo, Rays, Under } from '../ui/ink'
import { Root, site } from '../ui/root'
import { rich } from '../ui/marks'

export async function generateMetadata(): Promise<Metadata> {
  return { ...site, ...(await titled('Pagina nu există', 'Page not found')()) }
}

/** Orice adresă greșită, din aplicație sau din paginile publice. */
export default async function Lost() {
  const lang = await pageLang()
  const say = pick(lang)
  return (
    <Root lang={lang} boot={BOOT}>
      <main className="door">
        <Link href="/" aria-label={say('Thinkfold, pagina de start', 'Thinkfold, start page')}><Logo size={38} /></Link>
        <h1 className="mark">{rich(say('<1>Aici</1> nu e nimic', '<1>Nothing</1> here'), [(c) => <Under color="var(--sun)">{c}</Under>])}<Rays size={34} turn={38} /></h1>
        <p>{say('Adresa e greșită sau pagina s-a mutat. Notițele tale sunt la locul lor.', 'The address is wrong or the page has moved. Your notes are where you left them.')}</p>
        <p className="doors"><Link className="btn" href="/acasa">{say('Deschide Thinkfold', 'Open Thinkfold')}</Link><Link className="enter" href="/">{say('Pagina de start', 'Start page')}</Link></p>
      </main>
    </Root>
  )
}
