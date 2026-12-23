import '@fontsource-variable/onest/index.css'
import '@fontsource-variable/shantell-sans/index.css'
import '@fontsource/caveat-brush/latin.css'
import '@fontsource/caveat-brush/latin-ext.css'
import '../src/app/globals.css'
import '../src/ui/site/continut.css'
import './demo.css'
import './env'
import { X } from 'lucide-react'
import { Component, type ReactNode, StrictMode, useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import Azi from '../src/app/(app)/azi/page'
import Broken from '../src/app/(app)/error'
import { lang, t } from '../src/core/lang'
import { enc } from '../src/ui/api'
import { BinPage } from '../src/ui/bin'
import { DaysPage } from '../src/ui/days'
import { Opened } from '../src/ui/doc-page'
import { BoardsPage, HomePage, NotesPage } from '../src/ui/lists'
import { MapPage } from '../src/ui/map'
import { SettingsPage } from '../src/ui/settings'
import { Shell } from '../src/ui/shell'
import { SourcesPage } from '../src/ui/sources'
import { TalksPage } from '../src/ui/talk'
import { TodosPage } from '../src/ui/todos'
import { Memory } from './disk'
import { BASE, go, usePathname } from './next/navigation'
import { start } from './seed'
import { kept, onUnkept, reset, serve } from './server'

const PAGES: Record<string, [() => ReactNode, string, string]> = {
  '/acasa': [HomePage, 'Acasă', 'Home'], '/azi': [Azi, '', ''], '/notite': [NotesPage, 'Notițe', 'Notes'], '/planse': [BoardsPage, 'Planșe', 'Boards'],
  '/de-facut': [TodosPage, 'De făcut', 'To do'], '/harta': [MapPage, 'Harta', 'Map'], '/surse': [SourcesPage, 'Surse', 'Sources'], '/conversatii': [TalksPage, 'Conversații', 'Chats'],
  '/zile': [DaysPage, 'Zile', 'Days'], '/gunoi': [BinPage, 'Gunoi', 'Trash'], '/setari': [SettingsPage, 'Setări', 'Settings'],
}
const disk = new Memory('demo')
// Notița de început poate lipsi: ștearsă, redenumită sau notițele sunt din cealaltă limbă.
const home = () => (disk.peek(start()) === undefined ? '/acasa' : '/notite/' + enc(start()))

function Page() {
  const path = usePathname()
  const page = PAGES[path]
  const file = path.match(/^\/(notite|planse)\/./)?.[1]
  useEffect(() => {
    if (!page && !file) go(home(), true)
    else if (page?.[1]) document.title = `${t(page[1], page[2])} · Thinkfold`
  }, [page, file])
  if (file) return <Opened kind={file === 'planse' ? 'board' : 'note'} />
  const Now = page?.[0]
  return Now ? <Now /> : null
}

/** Ce face `error.tsx` în aplicație. */
class Catch extends Component<{ children: ReactNode; at: string }, { at: string | null }> {
  state = { at: null as string | null }
  static getDerivedStateFromError() { return { at: location.pathname } }
  componentDidUpdate(old: { at: string }) { if (old.at !== this.props.at && this.state.at) this.setState({ at: null }) }
  render() { return this.state.at ? <Broken reset={() => this.setState({ at: null })} /> : this.props.children }
}

/** Pagina site-ului de pe care ai venit, dacă e una de la noi. Altfel, prima pagină, în limba demo-ului. */
const from = document.referrer.startsWith(location.origin + '/') && !/^\/(ro\/)?demo(\/|$)/.test(new URL(document.referrer).pathname) ? document.referrer : ''
// Fără cookie, regula după țară din `vercel.json` ar putea da altă limbă decât cea din demo.
const keepLang = () => { document.cookie = `limba=${lang()}; path=/; max-age=31536000; samesite=lax` }

function Band() {
  const saved = useSyncExternalStore(onUnkept, () => kept)
  return (
    <aside className="band" aria-label="Demo">
      <p><b>Demo:</b> {saved ? t('totul dispare când închizi pagina.', 'everything disappears when you close the page.') : t('s-a adunat prea mult ca să păstrăm. La reîncărcare, totul revine la început.', 'too much to keep now. Reloading starts over.')}</p>
      <button onClick={() => { reset(); location.assign(BASE) }}>{t('Ia-o de la capăt', 'Start over')}</button>
      <a href={t('/ro/instalare', '/install')} target="_top">{t('Instalează', 'Install')}</a>
      <a className="exit" href={from || t('/ro', '/')} target="_top" onClick={keepLang}><X size={16} aria-hidden="true" />{t('Ieși din demo', 'Exit demo')}</a>
    </aside>
  )
}

function Demo() {
  const path = usePathname()
  return (
    <>
      <Band />
      <Shell><Catch at={path}><Page /></Catch></Shell>
    </>
  )
}

void serve(disk).then(() => {
  createRoot(document.getElementById('root')!).render(<StrictMode><Demo /></StrictMode>)
})
