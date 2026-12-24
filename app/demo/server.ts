// Serverul aplicației, în pagină: aceleași adrese ca în `src/app/api`, peste un folder ținut în memorie.
// Interfața nu știe nimic: cererile spre `/api` se opresc aici, iar ce nu trece prin `fetch` e înlocuit mai jos.
import { today } from '../src/core/doc'
import { type Given } from '../src/core/import'
import { originals } from '../src/core/names'
import { t } from '../src/core/lang'
import { isPaper } from '../src/core/sources'
import { type Vault, VaultError } from '../src/core/vault'
import { api, wiki } from '../src/ui/api'
import { type Memory, type Snapshot, open } from './disk'
import { seed } from './seed'
import { addSources, journal, runs, startWiki, state, stopWiki, undoWiki } from './wiki'

const KEY = 'demo:vault', FULL = 'demo:memorie', RESET = 'demo:nou'
const root = () => t('Demo: doar în pagina asta', 'Demo: only in this page')

const listeners = new Set<() => void>()
let later: ReturnType<typeof setTimeout> | undefined
/** Ce face urmărirea folderului în aplicație. */
const tell = () => { clearTimeout(later); later = setTimeout(() => listeners.forEach((l) => l()), 120) }

/** `false` când notițele nu mai încap în browser și stau doar în memorie. */
export let kept = true
const unkept = new Set<() => void>()
export const onUnkept = (f: () => void) => { unkept.add(f); return () => { unkept.delete(f) } }

export function reset() {
  // Curățăm la pornirea următoare: la plecare, pagina încă mai salvează ciorne.
  sessionStorage.setItem(RESET, '1')
}

async function start(disk: Memory) {
  if (sessionStorage.getItem(RESET) || sessionStorage.getItem(FULL)) sessionStorage.clear()
  try {
    const old = sessionStorage.getItem(KEY)
    if (old) return disk.restore(JSON.parse(old) as Snapshot)
  } catch { sessionStorage.clear() }
  seed(disk)
}

export async function serve(disk: Memory) {
  await start(disk)
  const vault = open(disk)

  let wait: ReturnType<typeof setTimeout> | undefined
  const save = () => {
    clearTimeout(wait)
    wait = undefined
    if (!kept || sessionStorage.getItem(RESET)) return
    try { sessionStorage.setItem(KEY, JSON.stringify(disk.snapshot())) } catch {
      // O copie veche ar aduce înapoi, la reîncărcare, ce ai șters între timp.
      kept = false
      sessionStorage.removeItem(KEY)
      try { sessionStorage.setItem(FULL, '1') } catch {}
      unkept.forEach((f) => f())
    }
  }
  disk.changed = () => { wait ??= setTimeout(save, 200); tell() }
  // Doar ce ai schimbat se ține: altfel, în cealaltă limbă, ai primi înapoi exemplele din prima.
  addEventListener('pagehide', () => { if (wait) save() })

  // Limba demo-ului stă în adresă, ca pe site. Cookie-ul e cel pus de site la alegerea limbii.
  api.speak = (to) => {
    document.cookie = `limba=${to}; path=/; max-age=31536000; samesite=lax`
    location.assign((to === 'en' ? '' : `/${to}`) + '/demo/setari')
    return new Promise(() => {})
  }

  // La plecare, ultima salvare nu mai apucă să se scrie (un server adevărat o primește). Ciorna ei a rămas, deci o scriem acum.
  for (const key of Object.keys(sessionStorage).filter((k) => k.startsWith('tf:draft:'))) try {
    const d = JSON.parse(sessionStorage.getItem(key)!) as { text: string; base: string | null }
    await vault.write(key.slice('tf:draft:'.length), d.text, d.base)
    sessionStorage.removeItem(key)
  } catch {} // Fișierul s-a schimbat între timp: întreabă aplicația, când îl deschizi.

  const real = window.fetch.bind(window)
  window.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input)
    return url.startsWith('/api/') ? answer(vault, disk, url, init) : real(input, init)
  }

  // Ce nu trece prin `fetch`: imaginile, originalele și urmărirea folderului.
  const urls = new Map<unknown, string>()
  const blob = (data: string | Uint8Array | undefined, type: string) => {
    if (data === undefined) return ''
    const old = urls.get(data)
    if (old) return old
    const url = URL.createObjectURL(new Blob([data as BlobPart], { type }))
    urls.set(data, url)
    return url
  }
  api.image = (path) => blob(disk.peek(path), path.endsWith('.png') ? 'image/png' : path.endsWith('.gif') ? 'image/gif' : path.endsWith('.webp') ? 'image/webp' : path.endsWith('.avif') ? 'image/avif' : 'image/jpeg')
  api.watch = (on) => { listeners.add(on); return () => { listeners.delete(on) } }
  const names = new Map<string, string>()
  wiki.original = (path) => {
    const at = originals() + path.replace(/^.*\/|\.md$/g, '')
    const data = disk.peek(at)
    const url = blob(data, 'application/octet-stream')
    const name = at.slice(originals().length)
    // Originalele din exemple sunt doar text, deci nu le dăm drept PDF sau Word.
    names.set(url, typeof data === 'string' ? name + '.txt' : name)
    return url
  }
  addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.('a[href^="blob:"]') as HTMLAnchorElement | null
    if (a && names.has(a.href)) a.download = names.get(a.href)!
  }, true)
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
const str = (v: unknown, what: string) => { if (typeof v !== 'string') throw new VaultError(400, t('Lipsește: {what}.', 'Missing: {what}.', { what })); return v }
const files = async (form: FormData): Promise<Given[]> => Promise.all(form.getAll('file').filter((f) => f instanceof File).map(async (f) => ({ path: f.name, data: new Uint8Array(await f.arrayBuffer()) })))

async function answer(vault: Vault, disk: Memory, url: string, init?: RequestInit): Promise<Response> {
  const at = new URL(url, location.origin)
  const [, , name, ...rest] = at.pathname.split('/')
  const path = rest.map(decodeURIComponent).join('/')
  const method = init?.method ?? 'GET'
  const form = init?.body instanceof FormData ? init.body : new FormData()
  try {
    const b = typeof init?.body === 'string' ? JSON.parse(init.body) : {}
    const out = await route(`${method} ${name}`)
    return out instanceof Response ? out : json(out)

    async function route(what: string): Promise<unknown> {
      switch (what) {
        case 'GET vault': return { root: root(), items: await vault.list(), dirs: await vault.dirs() }
        case 'GET doc': return vault.read(path)
        case 'PUT doc': return vault.write(path, str(b.text, 'text'), b.base === null ? null : str(b.base, 'base'))
        case 'POST doc':
          if (path !== 'note' && path !== 'board') throw new VaultError(400, t('Tip necunoscut.', 'Unknown type.'))
          return vault.create(str(b.name, 'name'), path, b.text, b.inside ?? '')
        case 'DELETE doc': return vault.trash(path)
        case 'POST place': return vault.place(str(b.path, 'path'), str(b.inside, 'inside'))
        case 'POST dir': return vault.addDir(str(b.name, 'name'), str(b.inside, 'inside'))
        case 'PUT dir': return b.name === undefined ? vault.placeDir(str(b.path, 'path'), str(b.inside, 'inside')) : vault.renameDir(str(b.path, 'path'), str(b.name, 'name'))
        case 'DELETE dir': return vault.dropDir(str(b.path, 'path'))
        case 'POST rename': return vault.rename(str(b.path, 'path'), str(b.name, 'name'))
        case 'POST search': return vault.search(str(b.query, 'query'))
        case 'POST check': return vault.check(str(b.path, 'path'), { at: Number(b.at) || 0, text: str(b.text, 'text') }, b.done === true)
        case 'POST pin': return vault.pin(str(b.path, 'path'), b.on === true)
        case 'GET bin': return vault.bin()
        case 'POST bin': return vault.restore(str(b.path, 'path'))
        case 'DELETE bin': return vault.purge(b.path)
        case 'POST capture': return vault.capture(str(b.day, 'day'), str(b.text, 'text'))
        case 'POST calendar': return vault.addEntry(str(b.name, 'name'), b.fields ?? {})
        case 'PUT calendar': return vault.editEntry(str(b.path, 'path'), b.fields ?? {})
        case 'PATCH calendar': return vault.tick(str(b.path, 'path'), str(b.day, 'day'), b.paid === true)
        case 'POST upload': {
          const [f] = await files(form)
          if (!f) throw new VaultError(400, t('Lipsește fișierul.', 'The file is missing.'))
          return vault.upload(f.path, f.data)
        }
        case 'POST import': {
          const given = await files(form)
          const papers = given.filter((f) => isPaper(f.path))
          const s = await addSources(vault, papers.map((f) => ({ name: f.path, data: f.data })))
          const got = await vault.bring(given.filter((f) => !isPaper(f.path)))
          return { ...got, sources: s.added.length, same: got.same + s.same, skipped: got.skipped + s.bad.length }
        }
        case 'POST surse': return addSources(vault, (await files(form)).map((f) => ({ name: f.path, data: f.data })))
        case 'GET export': {
          const { zipSync } = await import('fflate')
          const all = await disk.everything()
          return new Response(new Uint8Array(zipSync(Object.fromEntries(all.map((f) => [f.path, [f.data, { mtime: new Date(f.mtime) }]])))), { headers: { 'Content-Type': 'application/zip' } })
        }
        case 'GET wiki': return { ...state(), ...(at.searchParams.has('tot') && { engines: [engine()] }) }
        case 'POST wiki': return { now: await startWiki(vault, b.sources, today()) }
        case 'DELETE wiki': stopWiki(); return state()
        case 'PUT wiki': { const r = await undoWiki(vault, str(b.id, 'id')); return { ...r, runs: runs() } }
        case 'GET jurnal': return journal()
        case 'GET conversatii': return { here: [], always: [] }
        default: throw new VaultError(404, t('Asta merge doar în aplicația instalată.', 'This only works in the installed app.'))
      }
    }
  } catch (e) {
    if (e instanceof VaultError) return json({ error: e.message, ...e.data }, e.status)
    console.error(e)
    return json({ error: t('Ceva nu a mers.', 'Something went wrong.') }, 500)
  }
}

const engine = () => ({
  id: 'demo', name: t('Demo, fără AI', 'Demo, no AI'), to: '', room: 'big' as const,
  note: t('E un demo: paginile sunt pregătite dinainte. Niciun AI nu le scrie și textul nu pleacă din pagina asta.', 'This is a demo: the pages were written in advance. No AI is used, and no text leaves this page.'),
})
