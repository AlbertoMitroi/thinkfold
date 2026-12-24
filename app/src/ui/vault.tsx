'use client'
import { lang, locale, t } from '../core/lang'
import { usePathname, useRouter } from 'next/navigation'
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { FOLDERS, type Item, type Kind, type Todo, kindOf, nameOf } from '../core/doc'
import { type Resolve, resolver } from '../core/graph'
import { type Dir, dirOf, tree } from '../core/tree'
import { ApiError, api, href, talks } from './api'
import { Door } from './door'
import { useFragment } from './look'

interface Act { label: string; run(): void }
interface Toast { id: number; text: string; bad?: boolean; act?: Act }
interface VaultState {
  items: Item[]
  /** Căile dosarelor, și ale celor goale. */
  dirs: string[]
  tree: Dir
  /** Fișierul deschis acum. */
  here?: string
  /** Dosarul în care ești: cel deschis sau cel al notiței deschise. Aici ajung lucrurile noi. */
  dir: string
  root: string
  ready: boolean
  down: boolean
  /** Crește la fiecare schimbare din folder. */
  tick: number
  resolve: Resolve
  refresh(): Promise<void>
  /** Deschide o legătură; dacă nu există, creează notița sau planșa. */
  open(target: string): Promise<void>
  create(kind: Kind, name: string, text?: string, inside?: string): Promise<void>
  /** Bifează o sarcină în fișierul ei. */
  done(it: Item, todo: Todo): Promise<void>
  /** `act` e un buton în mesaj, de exemplu „Pune la loc”. */
  say(text: string, bad?: boolean, act?: Act): void
  fail(e: unknown): void
}

const Ctx = createContext<VaultState | null>(null)
export const useVault = () => useContext(Ctx)!

export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
export const isDay = (path: string) => path.startsWith(FOLDERS.day + '/') && /^\d{4}-\d{2}-\d{2}\.md$/.test(path.slice(FOLDERS.day.length + 1))
export const isTalk = (path: string) => path.startsWith(FOLDERS.talk + '/')
export const isSource = (path: string) => path.startsWith(FOLDERS.source + '/')
export const dayPath = (day: string) => `${FOLDERS.day}/${day}.md`
/** Pagina unei zile, chiar dacă nu are încă fișier. Ziua stă după #, deci nu ajunge la server. */
export const dayHref = (day: string, items: Item[]) => {
  if (day === today()) return '/azi'
  const it = items.find((i) => i.path === dayPath(day))
  return it ? href(it) : `/zile#${day}`
}
export const shift = (day: string, by: number) => { const [y, m, d] = day.split('-').map(Number); return today(new Date(y, m - 1, d + by)) }
export function label(it: Pick<Item, 'path' | 'name'>) {
  // Data unei conversații stă în numele fișierului doar ca să le țină în ordine.
  if (isTalk(it.path)) return it.name.replace(/^\d{4}-\d{2}-\d{2} /, '')
  if (!isDay(it.path)) return it.name
  const text = dayName(it.name)
  return text[0].toLocaleUpperCase(locale()) + text.slice(1)
}
/** Ziua scrisă cum o scrie limba în mijlocul unei fraze. */
export function dayName(name: string) {
  const [y, m, d] = name.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', ...(y !== new Date().getFullYear() && { year: 'numeric' }) })
}
export function ago(ms: number) {
  const s = (ms - Date.now()) / 1000
  const f = new Intl.RelativeTimeFormat(locale(), { numeric: 'auto' })
  const a = Math.abs(s)
  return a < 60 ? t('chiar acum', 'just now') : a < 3600 ? f.format(Math.round(s / 60), 'minute') : a < 86400 ? f.format(Math.round(s / 3600), 'hour')
    : a < 86400 * 30 ? f.format(Math.round(s / 86400), 'day') : new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' })
}

export function VaultProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [data, setData] = useState<{ root: string; items: Item[]; dirs: string[] } | null>(null)
  const [down, setDown] = useState(false)
  const [locked, setLocked] = useState(false)
  const [tick, setTick] = useState(0)
  const [toasts, setToasts] = useState<Toast[]>([])
  const ids = useRef(0)

  const say = useCallback((text: string, bad = false, act?: Act) => {
    const id = ++ids.current
    setToasts((t) => [...t.filter((x) => x.text !== text), { id, text, bad, act }].slice(-3))
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), bad || act ? 7000 : 3500)
  }, [])
  const fail = useCallback((e: unknown) => say(e instanceof Error ? e.message : t('Ceva nu a mers. Mai încearcă o dată.', 'Something went wrong. Try again.'), true), [say])

  const refresh = useCallback(async () => {
    try {
      setData(await api.vault())
      setDown(false)
      setLocked(false)
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) return setLocked(true)
      if (e instanceof ApiError && e.status) fail(e)
      setDown(true)
    }
  }, [fail])

  useEffect(() => {
    const stop = api.watch(() => { void refresh(); setTick((t) => t + 1) }, () => setDown(true))
    void refresh()
    return stop
  }, [refresh, say])

  // Conversațiile alese în Setări vin singure: la deschidere, apoi din când în când. Ecranul se schimbă prin `watch`.
  useEffect(() => {
    const sync = () => { if (!document.hidden) void talks.look().then(({ always }) => (always.length ? talks.bring(always) : null)).catch(() => {}) }
    const first = setTimeout(sync, 1500)
    const again = setInterval(sync, 10 * 60_000)
    return () => { clearTimeout(first); clearInterval(again) }
  }, [])

  const items = useMemo(() => data?.items ?? [], [data])
  const resolve = useMemo(() => resolver(items), [items])
  const dirs = useMemo(() => data?.dirs ?? [], [data])
  const root = useMemo(() => tree(items, dirs), [items, dirs])
  const page = decodeURIComponent(usePathname())
  const mark = useFragment()
  const slug = page.match(/^\/(?:notite|planse)\/(.+)$/)?.[1]
  const here = slug?.normalize('NFC')
  const at = here ? dirOf(here) : page === '/notite' && mark.startsWith('/') ? mark.slice(1) : ''
  const dir = dirs.includes(at) ? at : ''

  const create = useCallback(async (kind: Kind, name: string, text?: string, inside = dir) => {
    try {
      const { path } = await api.create(kind, name, text, inside)
      await refresh()
      router.push(href({ kind, path }))
    } catch (e) {
      const path = e instanceof ApiError && e.status === 409 ? (e.data.path as string | undefined) : undefined
      if (!path) return fail(e)
      router.push(href({ kind, path }))
      say(t('Exista deja, așa că am deschis-o pe cea veche.', 'It already existed, so I opened that one.'))
    }
  }, [dir, fail, refresh, router, say])

  const open = useCallback(async (target: string) => {
    const it = resolve(target)
    if (it) router.push(href(it))
    else await create(kindOf(target) ?? 'note', nameOf(target.split('#')[0].trim()))
  }, [create, resolve, router])

  const done = useCallback(async (it: Item, todo: Todo) => {
    const set = async (to: boolean) => {
      try { await api.check(it.path, todo, to) } catch (e) { fail(e) }
      await refresh()
    }
    window.dispatchEvent(new Event('tf:flush'))
    await set(true)
    const text = todo.text.length > 40 ? todo.text.slice(0, 40).trimEnd() + '…' : todo.text
    say(t('Gata: {text}', 'Done: {text}', { text }), false, { label: t('Anulează', 'Undo'), run: () => void set(false) })
  }, [fail, refresh, say])

  const value = useMemo<VaultState>(
    () => ({ items, dirs, tree: root, here, dir, root: data?.root ?? '', ready: !!data, down, tick, resolve, refresh, open, create, done, say, fail }),
    [items, dirs, root, here, dir, data, down, tick, resolve, refresh, open, create, done, say, fail],
  )
  if (locked) return <Door again={refresh} />
  return (
    <Ctx value={value}>
      {children}
      <div className="toasts" role="status">
        {toasts.map((m) => <p key={m.id} className={m.bad ? 'toast bad' : 'toast'}>{m.text}{m.act && <button onClick={() => { m.act!.run(); setToasts((all) => all.filter((x) => x.id !== m.id)) }}>{m.act.label}</button>}</p>)}
      </div>
    </Ctx>
  )
}
