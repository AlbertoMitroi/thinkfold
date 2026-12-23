import type { Fields } from '../core/calendar'
import type { Doc, Item, Kind, Todo } from '../core/doc'
import { type Lang, t } from '../core/lang'
import type { Binned, Brought } from '../core/vault'
import type { Engine } from '../server/engines'
import type { Brief } from '../server/wiki'

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly data: Record<string, unknown> = {}) {
    super(message)
  }
}

export const enc = (path: string) => path.split('/').map(encodeURIComponent).join('/')
export const href = (it: Pick<Item, 'kind' | 'path'>) => `/${it.kind === 'note' ? 'notite' : 'planse'}/${enc(it.path)}`

export async function call<T>(url: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, init)
  } catch {
    throw new ApiError(0, t('Serverul Thinkfold nu răspunde. Verifică dacă e pornit.', 'The Thinkfold server isn’t responding. Check that it is running.'))
  }
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiError(res.status, data.error ?? t('Ceva nu a mers. Mai încearcă o dată.', 'Something went wrong. Try again.'), data)
  return data
}
const json = (method: string, body: unknown, keepalive = false): RequestInit => ({
  method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' }, keepalive,
})

export interface Hit { path: string; name: string; kind: Kind; snippet: string }

export const api = {
  speak: (lang: Lang) => call<{ lang: Lang }>('/api/limba', json('PUT', { lang })),
  vault: () => call<{ root: string; items: Item[]; dirs: string[] }>('/api/vault'),
  read: (path: string) => call<Doc>('/api/doc/' + enc(path)),
  write: (path: string, text: string, base: string | null, last = false) =>
    call<{ hash: string }>('/api/doc/' + enc(path), json('PUT', { text, base }, last && text.length < 20_000)),
  create: (kind: Kind, name: string, text?: string, inside = '') => call<{ path: string }>('/api/doc/' + kind, json('POST', { name, text, inside })),
  /** Mută o notiță sau o planșă în alt dosar. Fără dosar, stă liberă. */
  place: (path: string, inside: string) => call<{ path: string }>('/api/place', json('POST', { path, inside })),
  addDir: (name: string, inside: string) => call<{ path: string }>('/api/dir', json('POST', { name, inside })),
  renameDir: (path: string, name: string) => call<{ path: string }>('/api/dir', json('PUT', { path, name })),
  placeDir: (path: string, inside: string) => call<{ path: string }>('/api/dir', json('PUT', { path, inside })),
  dropDir: (path: string) => call<{ trashed: string[]; gone: boolean }>('/api/dir', json('DELETE', { path })),
  trash: (path: string) => call<{ trashed: string }>('/api/doc/' + enc(path), { method: 'DELETE' }),
  rename: (path: string, name: string) => call<{ path: string; changed: number; left?: string[] }>('/api/rename', json('POST', { path, name })),
  search: (query: string) => call<Hit[]>('/api/search', json('POST', { query })),
  check: (path: string, todo: Todo, done: boolean) => call<{ done: boolean }>('/api/check', json('POST', { path, ...todo, done })),
  pin: (path: string, on: boolean) => call<{ pinned: boolean }>('/api/pin', json('POST', { path, on })),
  bin: () => call<Binned[]>('/api/bin'),
  restore: (path: string) => call<{ path: string }>('/api/bin', json('POST', { path })),
  /** Fără cale, golește tot gunoiul. */
  purge: (path?: string) => call<{ gone: number }>('/api/bin', json('DELETE', { path })),
  bring: (files: File[]) => {
    const body = new FormData()
    // Numele poartă și folderul, când a fost ales unul întreg.
    for (const f of files) body.append('file', f, f.webkitRelativePath || f.name)
    return call<Brought>('/api/import', { method: 'POST', body })
  },
  /** Tot ce ai, ca arhivă. */
  save: async (): Promise<Blob> => {
    const res = await fetch('/api/export').catch(() => null)
    if (!res?.ok) throw new ApiError(res?.status ?? 0, t('Nu am putut face arhiva. Mai încearcă o dată.', 'Couldn’t create the archive. Try again.'))
    return res.blob()
  },
  capture: (day: string, text: string) => call<{ path: string }>('/api/capture', json('POST', { day, text })),
  addEntry: (name: string, fields: Fields) => call<{ path: string }>('/api/calendar', json('POST', { name, fields })),
  editEntry: (path: string, fields: Fields) => call<{ path: string }>('/api/calendar', json('PUT', { path, fields })),
  tick: (path: string, day: string, paid: boolean) => call<{ paid: boolean }>('/api/calendar', json('PATCH', { path, day, paid })),
  upload: (file: File) => {
    const body = new FormData()
    body.set('file', file)
    return call<{ path: string }>('/api/upload', { method: 'POST', body })
  },
  /** Adresa de unde browserul poate încărca o imagine din notițe. */
  image: (path: string) => '/api/file/' + enc(path),
  /** Anunță schimbările făcute oriunde. O filă ascunsă nu ține legătura deschisă: browserul dă doar șase pe server, deci a șaptea filă n-ar mai încărca nimic. */
  watch: (tell: () => void, down: () => void) => {
    let es: EventSource | undefined
    // La fiecare legătură nouă serverul trimite un mesaj, deci o filă la care te întorci se pune singură la zi.
    const turn = () => {
      if (document.hidden) { es?.close(); es = undefined } else if (!es) {
        es = new EventSource('/api/events')
        es.onmessage = tell
        es.onerror = () => down()
      }
    }
    turn()
    document.addEventListener('visibilitychange', turn)
    return () => { document.removeEventListener('visibilitychange', turn); es?.close() }
  },
}
/** Conversațiile ținute pe calculator de Claude Code și Codex. */
export const talks = {
  look: () => call<{ here: string[]; always: string[] }>('/api/conversatii'),
  bring: (from: string[], keep?: boolean) => call<{ new: number; updated: number; secrets: number }>('/api/conversatii', { method: 'POST', body: JSON.stringify({ from, keep }) }),
  keep: (from: string[]) => call<{ always: string[] }>('/api/conversatii', { method: 'PUT', body: JSON.stringify({ from }) }),
}
export interface WikiState { now: Brief | null; runs: Brief[]; engines?: Engine[]; byRule?: boolean; here?: boolean }
/** Documentele și wiki-ul făcut din ele. */
export const wiki = {
  add: (files: File[]) => {
    const body = new FormData()
    for (const f of files) body.append('file', f, f.name)
    return call<{ added: string[]; same: number; bad: { name: string; why: string }[] }>('/api/surse', { method: 'POST', body })
  },
  /** Cu `all`, caută și asistenții de pe calculator. */
  look: (all?: boolean) => call<WikiState>('/api/wiki' + (all ? '?tot' : '')),
  start: (ask: { sources: string[]; engine: string; model?: string; notes?: string }) => call<{ now: Brief }>('/api/wiki', json('POST', ask)),
  stop: () => call<WikiState>('/api/wiki', { method: 'DELETE' }),
  undo: (id: string) => call<{ back: number; kept: string[]; runs: Brief[] }>('/api/wiki', json('PUT', { id })),
  original: (path: string) => '/api/original/' + enc(path),
}
