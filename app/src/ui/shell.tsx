'use client'
import { locale, t } from '../core/lang'
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, Ellipsis, FileText, Home, Library, ListChecks, type LucideIcon, MessagesSquare, PencilLine, Plus, Search, Settings, Spline, Sun, Trash2, Waypoints } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { type KeyboardEvent, type ReactNode, createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { FOLDERS, type Item, nameProblem, plain } from '../core/doc'
import { matchNames } from '../core/graph'
import { dirLabel, dirName, dirOf } from '../core/tree'
import { TEMPLATES, fill } from '../core/templates'
import { type Hit, api, href } from './api'
import { DirField, DirLink, Tree, useGo } from './dirs'
import { Logo } from './ink'
import { useMod } from './look'
import { Grip, SideButton, toggleSide, usePeek } from './side'
import { VaultProvider, dayPath, isDay, isSource, isTalk, label, today, useVault } from './vault'
import { Fresh, loadVersion } from './version'

type Place = [to: string, text: () => string, icon: LucideIcon]
const NAV: Place[] = [
  ['/acasa', () => t('Acasă', 'Home'), Home],
  ['/azi', () => t('Azi', 'Today'), Sun],
  ['/notite', () => t('Notițe', 'Notes'), BookOpen],
  ['/planse', () => t('Planșe', 'Boards'), Spline],
  ['/de-facut', () => t('De făcut', 'To do'), ListChecks],
  ['/harta', () => t('Harta', 'Map'), Waypoints],
  ['/surse', () => t('Surse', 'Sources'), Library],
]
const TALKS: Place = ['/conversatii', () => t('Conversații', 'Chats'), MessagesSquare]
const REST: Place[] = [['/zile', () => t('Calendar', 'Calendar'), CalendarDays], ['/gunoi', () => t('Gunoi', 'Trash'), Trash2], ['/setari', () => t('Setări', 'Settings'), Settings]]
/** Ce încape jos, pe telefon. Restul e la „Mai mult”. */
const PHONE = new Set(['/acasa', '/azi', '/notite'])
type Layer = 'find' | 'capture' | 'new' | 'new-board' | 'more' | null
const LayerCtx = createContext<(l: Layer) => void>(() => {})
export const useLayer = () => useContext(LayerCtx)

export function Shell({ children }: { children: ReactNode }) {
  return (
    <VaultProvider>
      <Frame>{children}</Frame>
    </VaultProvider>
  )
}

function Frame({ children }: { children: ReactNode }) {
  const { items, dirs, dir, root, down } = useVault()
  const path = decodeURIComponent(usePathname())
  const [layer, setLayer] = useState<Layer>(null)
  const [seen, setSeen] = useState<string[]>([])
  const side = useRef<HTMLElement>(null)
  const { off, peek, call } = usePeek(side)

  // Fereastra nativă are aceleași taste și în meniu. O apăsare care ajunge pe ambele drumuri contează o singură dată.
  const last = useRef({ what: '', from: '', at: 0 })
  const twice = (what: string, from: 'keys' | 'menu') => {
    const was = last.current
    last.current = { what, from, at: performance.now() }
    return was.what === what && was.from !== from && last.current.at - was.at < 150
  }

  useEffect(() => {
    const on = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey) return
      // După loc, nu după semn: pe tastatura românească, tasta de lângă Enter scrie „â”.
      const want = e.code === 'Backslash' ? 'side' : { k: 'find' as const, j: 'capture' as const }[e.key.toLowerCase()]
      if (!want) return
      e.preventDefault()
      e.stopPropagation()
      if (twice(want, 'keys')) return
      if (want === 'side') return toggleSide()
      setLayer((l) => (l === want ? null : want))
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [])

  // Meniul ferestrei native (`cli/desktop.ts`) cere de aici o căsuță sau o pagină.
  const router = useRouter()
  useEffect(() => {
    const on = (e: Event) => {
      const what: unknown = (e as CustomEvent).detail
      if (what === 'find' || what === 'capture' || what === 'new') { if (!twice(what, 'menu')) setLayer(what) }
      else if (what === 'side') { if (!twice(what, 'menu')) toggleSide() }
      else if (typeof what === 'string' && /^\/(?!\/)/.test(what)) {
        setLayer(null)
        // Pe aceeași pagină, Next schimbă ce e după # fără să anunțe pe nimeni.
        const [page, mark] = what.split('#')
        if (!mark || location.pathname !== page) router.push(what)
        else { location.hash = ''; location.hash = mark }
      }
    }
    window.addEventListener('thinkfold', on)
    return () => window.removeEventListener('thinkfold', on)
  }, [router])

  // O versiune nouă sau ce a adus ultima: serverul știe deja și nu întreabă pe nimeni, dacă omul nu a cerut asta în Setări.
  useEffect(() => {
    const look = () => { if (!document.hidden) void loadVersion() }
    look()
    const again = setInterval(look, 6 * 60 * 60_000)
    return () => clearInterval(again)
  }, [])

  const slug = path.match(/^\/(?:notite|planse)\/(.+)$/)?.[1]
  const here = slug?.normalize('NFC')
  useEffect(() => {
    let old: string[] = []
    try { old = JSON.parse(localStorage.getItem('tf:recent') ?? '[]') } catch {}
    const next = here ? [here, ...old.filter((p) => p !== here)].slice(0, 12) : old
    if (here) localStorage.setItem('tf:recent', JSON.stringify(next))
    setSeen(next)
  }, [here])
  const recent = seen.flatMap((p) => items.find((i) => i.path === p) ?? []).slice(0, 6)
  const section = !here ? path : here === dayPath(today()) ? '/azi' : isDay(here) || here.startsWith(FOLDERS.calendar + '/') ? '/zile' : isTalk(here) ? '/conversatii' : isSource(here) ? '/surse' : path
  const nav = items.some((i) => i.talk) ? [...NAV, TALKS] : NAV
  const at = (to: string) => (to === '/notite' && dir && path === '/notite' ? undefined : section === to || section.startsWith(to + '/') ? ('page' as const) : undefined)
  const link = ([to, text, Icon]: Place, extra = '') => {
    const all = { className: 'item' + extra, 'aria-current': at(to), children: <><Icon size={20} strokeWidth={1.8} aria-hidden="true" /><span>{text()}</span></> }
    return to === '/notite' ? <DirLink key={to} dir="" {...all} /> : <Link key={to} href={to} {...all} />
  }

  return (
    <LayerCtx value={setLayer}>
      <div className="app" data-peek={peek ? '' : undefined}>
        {/* Buton, nu legătură: un # în adresă ar însemna alt dosar. */}
        <button className="skip" onClick={() => document.querySelector<HTMLElement>('.main')!.focus()}>{t('Sari la conținut', 'Skip to content')}</button>
        <SideButton off={off} />
        <aside className="side" id="bara" ref={side}>
          <Link href="/acasa" className="home" aria-label={t('Thinkfold, acasă', 'Thinkfold, home')}><Logo size={31} /></Link>
          <button className="btn new" onClick={() => setLayer('new')}><Plus size={19} aria-hidden="true" />{t('Nou', 'New')}</button>
          <nav aria-label={t('Secțiuni', 'Sections')}>
            {nav.map((n) => link(n, PHONE.has(n[0]) ? '' : ' wide-only'))}
            <button className="item plus" onClick={() => setLayer('new')}><Plus size={24} aria-hidden="true" /><span>{t('Nou', 'New')}</span></button>
            <button className="item phone-only" aria-haspopup="dialog" onClick={() => setLayer('more')}><Ellipsis size={20} strokeWidth={1.8} aria-hidden="true" /><span>{t('Mai mult', 'More')}</span></button>
          </nav>
          <Tree />
          {recent.length > 0 && (
            <details className="recent" open={!dirs.length}>
              <summary className="hint">{t('Deschise recent', 'Recently opened')}</summary>
              {recent.map((i) => {
                const Icon = i.kind === 'note' ? FileText : Spline
                return <Link key={i.path} href={href(i)} className="item" aria-current={i.path === here ? 'true' : undefined}><Icon size={17} strokeWidth={1.7} aria-hidden="true" /><span>{label(i)}</span></Link>
              })}
            </details>
          )}
          <nav className="rest" aria-label={t('Altele', 'Other')}>{REST.map((n) => link(n))}</nav>
          <Fresh />
          <p className="hint where" title={root}>{down ? t('Serverul nu răspunde', 'The server isn’t responding') : root}</p>
        </aside>
        {off ? <div className="edge" {...call} /> : null}
        {!off || peek ? <Grip /> : null}
        <main className="main" tabIndex={-1}>
          {/* Fără mesaj, o listă goală ar arăta ca notițe pierdute. */}
          {down && <p className="gone" role="alert">{t('Serverul Thinkfold nu răspunde. Verifică dacă e pornit.', 'The Thinkfold server is not responding. Check that it is running.')}</p>}
          {children}
        </main>
      </div>
      {layer === 'find' && <Finder close={() => setLayer(null)} />}
      {layer === 'more' && (
        <Dialog close={() => setLayer(null)} label={t('Toate secțiunile', 'All sections')}>
          <nav className="places" aria-label={t('Toate secțiunile', 'All sections')} onClick={() => setLayer(null)}>
            {[...nav, ...REST].map((n) => link(n))}
          </nav>
        </Dialog>
      )}
      {layer === 'capture' && <Capture close={() => setLayer(null)} />}
      {(layer === 'new' || layer === 'new-board') && <Create kind={layer === 'new' ? 'note' : 'board'} close={() => setLayer(null)} />}
    </LayerCtx>
  )
}

/** Bara de sus: înapoi, unde ești, căutare. */
export function Bar({ children, actions }: { children?: ReactNode; actions?: ReactNode }) {
  const router = useRouter()
  const layer = useLayer()
  const mod = useMod()
  return (
    <header className="bar">
      <button className="icon" aria-label={t('Înapoi', 'Back')} onClick={() => router.back()}><ArrowLeft size={19} /></button>
      <button className="icon" aria-label={t('Înainte', 'Forward')} onClick={() => router.forward()}><ArrowRight size={19} /></button>
      <div className="crumbs">{children}</div>
      <button className="find" onClick={() => layer('find')}><Search size={18} aria-hidden="true" /><span>{t('Caută în Thinkfold', 'Search Thinkfold')}</span><kbd>{mod}K</kbd></button>
      <button className="icon" aria-label={t('Notează repede ({mod}J)', 'Quick note ({mod}J)', { mod })} title={t('Notează repede ({mod}J)', 'Quick note ({mod}J)', { mod })} onClick={() => layer('capture')}><PencilLine size={19} /></button>
      {actions}
    </header>
  )
}

function Create({ close, kind }: { close(): void; kind: Item['kind'] }) {
  const { create, items, fail, dir: now } = useVault()
  const [dir, setDir] = useState(now)
  const [name, setName] = useState('')
  const [from, setFrom] = useState('')
  const bad = name.trim() ? nameProblem(name) : null
  /** Notițele cu eticheta #șablon sunt șabloanele omului. */
  const mine = items.filter((i) => i.kind === 'note' && i.tags.some((tag) => ['sablon', 'template'].includes(plain(tag))))
  const go = async (kind: Item['kind']) => {
    if (!name.trim() || bad) return
    close()
    if (kind === 'board' || !from) return create(kind, name, undefined, dir)
    try {
      const text = from.startsWith('/') ? TEMPLATES[Number(from.slice(1))].text : (await api.read(from)).text
      await create('note', name, fill(text, name.trim(), new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' })), dir)
    } catch (e) { fail(e) }
  }
  return (
    <Dialog close={close} label={t('Creează', 'Create')}>
      <input autoFocus value={name} placeholder={t('Cum se numește?', 'What is it called?')} aria-label={t('Nume', 'Name')} aria-invalid={!!bad} onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) void go(kind) }} />
      {kind === 'note' && (
        <div className="options" role="radiogroup" aria-label={t('Pornește de la', 'Start from')}>
          {[['', t('Goală', 'Blank')], ...TEMPLATES.map((tpl, i) => ['/' + i, tpl.name]), ...mine.map((i) => [i.path, i.name])].map(([id, text]) => (
            <label key={id}><input type="radio" name="from" checked={from === id} onChange={() => setFrom(id)} /><span>{text}</span></label>
          ))}
        </div>
      )}
      <DirField value={dir} set={setDir} />
      <footer>
        <span className={bad ? 'hint bad' : 'hint'}>{bad ?? (kind === 'note' ? t('Enter creează o notiță', 'Enter: new note') : t('Enter creează o planșă', 'Enter: new board'))}</span>
        <button className={kind === 'board' ? 'btn' : 'btn soft'} disabled={!name.trim() || !!bad} onClick={() => go('board')}><Spline size={18} aria-hidden="true" />{t('Planșă', 'Board')}</button>
        <button className={kind === 'note' ? 'btn' : 'btn soft'} disabled={!name.trim() || !!bad} onClick={() => go('note')}><FileText size={18} aria-hidden="true" />{t('Notiță', 'Note')}</button>
      </footer>
    </Dialog>
  )
}

export function Dialog({ close, label: name, children }: { close(): void; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  // Luat la prima desenare: `autoFocus` mută focusul în fereastră înainte ca browserul să țină minte de unde a venit.
  const [from] = useState(() => (typeof document === 'undefined' ? null : (document.activeElement as HTMLElement | null)))
  useEffect(() => {
    const d = ref.current!
    if (!d.open) d.showModal()
    return () => {
      d.close()
      // Butonul dintr-un meniu închis nu mai poate primi focusul: îl ia butonul meniului.
      const menu = from?.closest('details')
      const to = menu && !menu.open ? menu.querySelector('summary') : from
      // O clipă mai târziu: altfel Enter-ul care a închis fereastra ar „apăsa” butonul și ar redeschide-o.
      setTimeout(() => { if (to?.isConnected && document.activeElement === document.body) to.focus() })
    }
  }, [from])
  return (
    <dialog ref={ref} className="layer" aria-label={name} onCancel={(e) => { e.preventDefault(); close() }} onMouseDown={(e) => e.target === ref.current && close()}>
      {children}
    </dialog>
  )
}

interface Row { id: string; title: string; note?: string; tag: string; run(): void }

/** Caută și deschide. Cu `pick`, doar alege un element și îl întoarce. */
export function Finder({ close, pick }: { close(): void; pick?(it: Item): void }) {
  const { items, dirs, create } = useVault()
  const goDir = useGo()
  const router = useRouter()
  const [q, setQ] = useState('')
  const query = q.trim()
  const [hits, setHits] = useState<{ q: string; list: Hit[] }>({ q: '', list: [] })
  const [at, setAt] = useState(0)
  const list = useRef<HTMLUListElement>(null)
  /** Enter apăsat înainte să vină rezultatele: așteaptă-le, nu crea o notiță nouă din grabă. */
  const hurry = useRef(false)

  useEffect(() => {
    if (query.length < 2 || pick) return
    let live = true
    const t = setTimeout(() => api.search(query).then((r) => live && setHits({ q: query, list: r }), () => live && setHits({ q: query, list: [] })), 120)
    return () => { live = false; clearTimeout(t) }
  }, [query, pick])

  const rows = useMemo(() => {
    const named = matchNames(items, query, pick ? 12 : 7)
    const go = (it: Pick<Item, 'kind' | 'path'>) => () => { close(); router.push(href(it)) }
    const kind = (it: Pick<Item, 'kind' | 'path'>) => (it.kind === 'board' ? t('planșă', 'board') : isTalk(it.path) ? t('conversație', 'chat') : isSource(it.path) ? t('sursă', 'source') : isDay(it.path) ? t('zi', 'day') : dirOf(it.path) ? dirName(dirOf(it.path)) : t('notiță', 'note'))
    const out: Row[] = named.map((it) => ({ id: it.path, title: label(it), tag: kind(it), run: pick ? () => { close(); pick(it) } : go(it) }))
    if (pick) return out
    if (query) for (const d of dirs.filter((d) => plain(dirName(d)).includes(plain(query))).slice(0, 3)) out.push({ id: d + '/', title: dirLabel(d), tag: t('dosar', 'folder'), run: () => { close(); goDir(d) } })
    if (hits.q === query)
      for (const h of hits.list) if (!named.some((n) => n.path === h.path)) out.push({ id: h.path, title: label(h), note: h.snippet, tag: kind(h), run: go(h) })
    if (query && !nameProblem(query) && !items.some((i) => i.name.toLowerCase() === query.toLowerCase())) {
      out.push({ id: '+n', title: query, tag: t('notiță nouă', 'new note'), run: () => { close(); void create('note', query) } })
      out.push({ id: '+b', title: query, tag: t('planșă nouă', 'new board'), run: () => { close(); void create('board', query) } })
    }
    return out
  }, [items, dirs, query, hits, pick, close, create, goDir, router])
  const now = Math.min(at, rows.length - 1)
  useEffect(() => { list.current?.children[now]?.scrollIntoView({ block: 'nearest' }) }, [now])

  const waiting = !pick && query.length >= 2 && hits.q !== query
  useEffect(() => {
    if (waiting || !hurry.current) return
    hurry.current = false
    rows[0]?.run()
  }, [waiting, rows])

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setAt((now + (e.key === 'ArrowDown' ? 1 : -1) + rows.length) % Math.max(1, rows.length))
    } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
      e.preventDefault()
      if (waiting && (!rows[now] || rows[now].id.startsWith('+'))) hurry.current = true
      else rows[now]?.run()
    }
  }
  return (
    <Dialog close={close} label={pick ? t('Alege o notiță', 'Choose a note') : t('Caută', 'Search')}>
      <input autoFocus value={q} placeholder={pick ? t('Ce pui pe planșă?', 'What goes on the board?') : t('Caută sau scrie un nume nou', 'Search or type a new name')} aria-label={t('Caută', 'Search')} role="combobox" aria-expanded="true" aria-controls="gasite"
        aria-activedescendant={rows[now] && 'g' + now} onChange={(e) => { setQ(e.target.value); setAt(0); hurry.current = false }} onKeyDown={keys} />
      <ul id="gasite" role="listbox" ref={list}>
        {rows.map((r, i) => (
          <li key={r.id} id={'g' + i} role="option" aria-selected={i === now} onMouseMove={() => i !== at && setAt(i)} onClick={r.run}>
            <span><b>{r.title}</b>{r.note && <small>{r.note}</small>}</span>
            <em>{r.tag}</em>
          </li>
        ))}
        {!rows.length && <li className="none">{t('Nimic încă. Scrie un nume ca să creezi o notiță.', 'Nothing yet. Type a name to create a note.')}</li>}
      </ul>
    </Dialog>
  )
}

/** Textul rapid rămâne în browser până ajunge pe disc. */
export function useCapture(done?: () => void) {
  const { say, fail } = useVault()
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => setText(localStorage.getItem('tf:capture') ?? ''), [])
  const change = (next: string) => { setText(next); localStorage.setItem('tf:capture', next) }
  const save = async () => {
    if (!text.trim() || busy) return
    setBusy(true)
    try {
      window.dispatchEvent(new Event('tf:flush'))
      await api.capture(today(), text)
      change('')
      say(t('Adăugat în pagina de azi.', 'Added to today’s page.'))
      done?.()
    } catch (e) { fail(e) }
    setBusy(false)
  }
  return { text, change, save, busy }
}

function Capture({ close }: { close(): void }) {
  const { text, change, save, busy } = useCapture(close)
  return (
    <Dialog close={close} label={t('Notează repede', 'Quick note')}>
      <textarea autoFocus rows={4} value={text} placeholder={t('Ce ai în cap?', 'What’s on your mind?')} aria-label={t('Notiță rapidă', 'Quick note')} onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void save() } }} />
      <footer><span className="hint">{t('Enter salvează, Shift+Enter trece pe rând nou', 'Enter saves, Shift+Enter starts a new line')}</span><button className="btn" disabled={!text.trim() || busy} onClick={save}>{t('Adaugă la azi', 'Add to today')}</button></footer>
    </Dialog>
  )
}
