import type { ReactNode } from 'react'
import { Globe } from 'lucide-react'
import { Logo, Rays, Torn, Under } from '../ink'
import { LANGS, type Lang, pick } from '../../core/lang'
import { ems } from '../fit'
import { LICENSE, REPO } from '../public'
import { CopyPrompt } from './copy'
import { Link, id, lang, t, to } from './lang'
import { Menu } from './menu'
import { type Key, MENU, find, hreflang, twin } from './pages'
import { Code, Demo, Stars, Start } from './start'
import './site.css'
import { rich } from '../marks'

const NAV: Key[] = ['/functii', '/asistenti', '/telefon', '/comparatie', '/blog', '/ajutor']

/** Aceeași pagină în altă limbă, fiecare limbă cu numele ei. `site.js` ține minte alegerea, ca regula după țară din `vercel.json` să n-o schimbe. */
const others = (here: string) => MENU.map((l) => <a key={l} href={twin(here, l)} hrefLang={hreflang(l)} lang={LANGS[l].tag} data-lang={l} aria-current={l === lang() ? 'true' : undefined}>{LANGS[l].name}</a>)
/** Un `<details>`, deci merge și fără JavaScript, cu două limbi sau cu cincisprezece. */
const Switch = ({ here }: { here: string }) => (
  <details className="langs">
    <summary aria-label={`${t('Limba', 'Language')}: ${LANGS[lang()].name}`}><Globe size={18} aria-hidden="true" /><span>{lang().toUpperCase()}</span></summary>
    <nav aria-label={t('Limba', 'Language')}>{others(here)}</nav>
  </details>
)

/** Cât de late sunt etichetele antetului în limba asta, față de română și engleză, pe care a fost desenat. */
function tight() {
  const width = (l: Lang) => ems(NAV.map((key) => find(key, l).name).join('')) + ems(pick(l)('Instalează', 'Install'))
  const over = width(lang()) / Math.max(width('ro'), width('en'))
  return over > 1.55 ? ' tight long' : over > 1.12 ? ' tight' : ''
}

export function SiteHeader({ here }: { here: string }) {
  const links = NAV.map((key) => { const name = find(key, lang()).name; return <Link key={key} href={key} aria-current={here === key ? 'page' : here.startsWith(key + '/') ? 'true' : undefined}><Under color="var(--sun)" on={here === key}>{name}</Under></Link> })
  const menu = t('Meniu', 'Menu')
  return (
    <>
      <a className="skip" href={'#' + id('continut')}>{t('Sari la conținut', 'Skip to content')}</a>
      <header className={'top' + tight()}>
        <Link href="/" className="brand" aria-label="Thinkfold" aria-current={here === '/' ? 'page' : undefined}><Logo size={38} line={here === '/'} /></Link>
        <nav aria-label={t('Principal', 'Main')}>{links}</nav>
        <div className="doors"><Switch here={here} /><Stars /><Start arrow={false} /><Menu label={menu}>{links}<Demo className="also" /><Code className="also" /></Menu></div>
      </header>
    </>
  )
}

export const COLUMNS: [ro: string, en: string, Key[]][] = [
  ['Produs', 'Product', ['/functii', '/documente', '/instalare', '/asistenti', '/telefon', '/firme']],
  ['Învață', 'Learn', ['/ajutor', '/intrebari', '/comparatie', '/blog', '/second-brain']],
  ['Proiect', 'Project', ['/despre', '/licenta', '/securitate', '/confidentialitate', '/contact']],
]

export function SiteFooter({ here }: { here: string }) {
  return (
    <footer className="foot">
      <Torn seed={31} />
      <div className="night">
        <svg className="stars" viewBox="0 0 400 120" aria-hidden="true"><path d="M352 18C330 24 326 58 350 68C330 76 304 58 310 36C314 20 334 12 352 18Z" /><path d="M36 30l5 9 10 1-7 7 2 10-10-5-9 5 2-10-8-7 11-1ZM206 14l4 7 8 1-6 6 2 8-8-4-7 4 1-8-6-6 9-1ZM256 74l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1ZM112 76l3 6 7 1-5 4 1 7-6-3-6 3 1-7-5-4 7-1Z" /></svg>
        <div className="foot-in">
          <div className="foot-about">
            <Logo size={34} />
            <p>{t('Al doilea creier, gratuit și open source, pe calculatorul tău. Fără cont și fără cloud.', 'A second brain, free and open source, on your own computer. No account and no cloud.')}</p>
            <p className="foot-doors"><Link href="/instalare">{t('Instalează', 'Install')}</Link><Demo className="" /><a href={REPO} target="_blank" rel="noreferrer">GitHub</a></p>
          </div>
          {COLUMNS.map(([ro, en, keys]) => (
            <nav key={ro} aria-label={t(ro, en)}>
              <h2>{t(ro, en)}</h2>
              <ul>
                {keys.map((key) => <li key={key}><Link href={key}>{find(key, lang()).name}</Link></li>)}
                {en === 'Project' && <li><a href={REPO + '/issues'} target="_blank" rel="noreferrer">{t('Raportează o problemă', 'Report a problem')}</a></li>}
              </ul>
            </nav>
          ))}
        </div>
        <div className="foot-end">
          <p>{rich(t('© 2026 Thinkfold <1>Licența {LICENSE}</1>', '© 2026 Thinkfold <1>{LICENSE} license</1>'), [(c) => <Link href="/licenta">{c}</Link>], { LICENSE })}</p>
          <p><a href={to('/blog') + '/rss.xml'}>RSS</a></p>
          <nav className="foot-lang" aria-label={t('Limba', 'Language')}><Globe size={18} aria-hidden="true" />{others(here)}</nav>
        </div>
      </div>
    </footer>
  )
}

/** Rama tuturor paginilor, în afară de istorie și de prima pagină. */
export function Site({ here, children, close = true }: { here: string; children: ReactNode; close?: boolean }) {
  return (
    <div className="landing inner">
      <SiteHeader here={here} />
      <main id={id('continut')}>{children}{close && <Closing />}</main>
      <SiteFooter here={here} />
    </div>
  )
}

/** Un titlu scris dintr-o bucată, cu partea subliniată între `_`: `Începe cu _un document._` Așa se traduce ca o frază, în orice ordine. */
export const Marked = ({ text, color = 'var(--sun)', seed }: { text: string; color?: string; seed?: number }) =>
  text.split('_').map((part, i) => (i % 2 ? <Under key={i} color={color} seed={seed}>{part}</Under> : part))

/** Capul unei pagini: titlu, răspunsul pe scurt și un desen. */
export function Intro({ title, text, art, children, seed = 3 }: { title: string; text: ReactNode; art?: ReactNode; children?: ReactNode; seed?: number }) {
  return (
    <>
      <section className={art ? 'hero with-art' : 'hero'}>
        <div>
          <h1 className="mark"><Marked text={title} seed={seed} /></h1>
          <p>{text}</p>
          {children}
        </div>
        {art && <div className="hero-art">{art}</div>}
      </section>
      <Torn seed={seed} />
    </>
  )
}

export function Closing({ title = t('Fă loc _gândurilor._', 'Make room _for thoughts._'), children }: { title?: string; children?: ReactNode }) {
  return (
    <>
      <div className="paper-end"><Torn seed={21} flip /></div>
      <section className="last">
        <h2 className="mark"><Marked text={title} color="var(--marker)" /><Rays size={44} turn={34} /></h2>
        {children ?? <><p>{t('Un mesaj către asistentul tău AI, și e instalat. Prima notiță o scrii tu.', 'One message to your AI assistant, and it is installed. The first note is yours to write.')}</p><div className="doors"><CopyPrompt /><Start className="btn sheet" /><Demo className="btn sheet" /></div></>}
      </section>
    </>
  )
}
