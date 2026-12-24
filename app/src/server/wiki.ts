import { randomBytes } from 'node:crypto'
import { promises as fs, mkdirSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { today } from '../core/doc'
import { t } from '../core/lang'
import { ROOM, isPaper, split, wikiDir } from '../core/sources'
import { inDir } from '../core/tree'
import { type Vault, VaultError } from '../core/vault'
import { type Seen, pagesOf, promptFor, putPage, related } from '../core/wiki'
import { at, save } from './config'
import { engine } from './engines'
import { note } from './journal'
import { readPaper } from './papers'

/** Aduce documente printre surse. Unul care nu se poate citi nu le oprește pe celelalte. */
export async function addSources(vault: Vault, files: { name: string; data: Uint8Array }[]) {
  const out = { added: [] as string[], same: 0, bad: [] as { name: string; why: string }[] }
  for (const f of files) try {
    const p = await readPaper(f.name, f.data)
    const r = await vault.addSource(f.name, p.text, { pages: p.pages, original: p.plain ? undefined : f.data, day: today() })
    if (r.same) out.same++; else out.added.push(r.path)
  } catch (e) {
    // Orice s-ar întâmpla cu un fișier, celelalte merg mai departe.
    if (!(e instanceof VaultError)) console.error(e)
    const why = e instanceof VaultError ? e.message : (e as NodeJS.ErrnoException).code === 'ENAMETOOLONG' ? t('Numele fișierului e prea lung.', 'The file name is too long.') : t('Documentul nu s-a putut citi.', 'The document couldn’t be read.')
    out.bad.push({ name: f.name.replace(/^.*[\\/]/, ''), why })
  }
  return out
}

export interface Touched { path: string; name: string; before: string | null; hash: string; /** A scris și omul în ea, între două bucăți. */ mine?: boolean; /** Ce s-a ales la anulare. */ back?: boolean }
/** O trecere a asistentului peste documente. Se ține pe disc, ca să se poată anula și mâine. */
export interface Run { id: string; /** Procesul care lucrează: aplicația sau comanda din terminal. */ pid?: number; at: string; engine: string; name: string; to: string; model?: string; sources: string[]; step: number; of: number; now: string; state: 'merge' | 'gata' | 'oprit' | 'greșeală'; error?: string; touched: Touched[]; undone?: boolean }
export type Brief = Omit<Run, 'touched' | 'pid'> & { made: string[]; changed: string[] }
const KEEP = 20
const dir = () => at('wiki')
const file = (id: string) => path.join('wiki', `${id}.json`)

// Un singur job pe proces: două treceri deodată ar scrie peste aceleași pagini.
const g = globalThis as typeof globalThis & { __thinkfoldWiki?: { run: Run; stop: AbortController; done: Promise<Run> }; __thinkfoldWikiLock?: boolean }
export const brief = ({ touched, pid: _, ...r }: Run): Brief => ({ ...r, made: touched.filter((t) => t.before === null && !t.back).map((t) => t.path), changed: touched.filter((t) => t.before !== null && !t.back).map((t) => t.path) })
const keep = (r: Run) => { mkdirSync(dir(), { recursive: true, mode: 0o700 }); save(file(r.id), JSON.stringify(r)) }

function load(id: string): Run {
  if (!/^[\w-]+$/.test(id)) throw new VaultError(400, t('Nu găsesc rularea asta.', 'Couldn’t find that run.'))
  try { return JSON.parse(readFileSync(at(file(id)), 'utf8')) as Run } catch { throw new VaultError(404, t('Rularea asta nu mai e în istoric.', 'That run is no longer in the history.')) }
}
const alive = (pid?: number) => { try { return !!pid && process.kill(pid, 0) } catch { return false } }
/** Ultimele treceri, cea mai nouă prima. Una întreruptă de o repornire apare ca oprită. */
export function runs(max = 5): Brief[] {
  let all: string[] = []
  try { all = readdirSync(dir()).filter((f) => f.endsWith('.json')).sort().reverse() } catch {}
  for (const f of all.slice(KEEP)) rmSync(path.join(dir(), f), { force: true })
  const live = g.__thinkfoldWiki?.run
  return all.slice(0, max).flatMap((f) => { try { const r = load(f.slice(0, -5)); return [brief(live?.id === r.id ? live : r.state === 'merge' && !(r.pid !== process.pid && alive(r.pid)) ? { ...r, state: 'oprit' } : r)] } catch { return [] } })
}
export const current = () => { const j = g.__thinkfoldWiki; return j?.run.state === 'merge' ? brief(j.run) : null }

const STALE = 2 * 60_000
const working = () => new VaultError(409, t('Se lucrează deja la wiki. Așteaptă să termine sau oprește.', 'The wiki is already being worked on. Wait for it to finish, or stop it.'))
/**
 * O singură trecere sau anulare odată, și între aplicație și terminal. Întoarce cum se desface.
 * După o oprire bruscă, fișierul rămas e al unui proces care nu mai e, sau nu mai e atins de nimeni, deci se ia.
 */
function lock() {
  if (g.__thinkfoldWikiLock) throw working()
  mkdirSync(dir(), { recursive: true, mode: 0o700 })
  const held = path.join(dir(), 'lock')
  for (let i = 0; ; i++) {
    try { writeFileSync(held, String(process.pid), { flag: 'wx', mode: 0o600 }); break } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
      if (i > 2) throw working()
      let pid = 0, age = 0
      try { pid = Number(readFileSync(held, 'utf8')); age = Date.now() - statSync(held).mtimeMs } catch { continue }
      // Fără pid: chiar acum îl scrie cineva.
      if (age < STALE && (pid ? pid !== process.pid && alive(pid) : age < 5000)) throw working()
      rmSync(held, { force: true })
    }
  }
  g.__thinkfoldWikiLock = true
  const beat = setInterval(() => { try { utimesSync(held, new Date(), new Date()) } catch {} }, 10_000)
  beat.unref()
  return () => { clearInterval(beat); g.__thinkfoldWikiLock = false; try { if (readFileSync(held, 'utf8') === String(process.pid)) rmSync(held) } catch {} }
}

export interface Ask { sources: string[]; engine: string; model?: string; notes?: string }
/** Pornește trecerea și se întoarce imediat. `done` se împlinește la capăt. */
export async function startWiki(vault: Vault, ask: Ask, tell?: (r: Run) => void): Promise<{ run: Brief; done: Promise<Run> }> {
  if (current()) throw working()
  // Trecerea de dinainte poate fi încă la strâns.
  await g.__thinkfoldWiki?.done
  const free = lock()
  try { return await begin(vault, ask, free, tell) } catch (e) { free(); throw e }
}
async function begin(vault: Vault, ask: Ask, free: () => void, tell?: (r: Run) => void) {
  // Numele modelului ajunge în linia de comandă, iar pe Windows trece prin cmd.exe.
  if (ask.model !== undefined && !/^\w[\w.:/-]{0,99}$/.test(ask.model)) throw new VaultError(400, t('Numele modelului nu e bun.', 'That model name isn’t valid.'))
  const e = await engine(ask.engine)
  // Cu o listă (Ollama), doar modelele din ea: unul din cloud ar duce textul în altă parte.
  if (e.models && !e.models.includes(ask.model ?? '')) throw new VaultError(400, t('Alege un model din listă.', 'Pick a model from the list.'))
  const items = await vault.list()
  const list = ask.sources.map((p) => { const i = items.find((x) => x.path === p); if (!i || i.kind !== 'note') throw new VaultError(404, t('Nu găsesc „{p}”.', 'I can\'t find “{p}”.', { p })); return i })
  if (!list.length) throw new VaultError(400, t('Alege cel puțin un document.', 'Pick at least one document.'))
  const run: Run = { pid: process.pid, id: `${new Date().toISOString().replace(/[^\d]/g, '').slice(0, 17)}-${randomBytes(3).toString('hex')}`, at: new Date().toISOString(), engine: e.id, name: e.name, to: e.to, model: ask.model, sources: list.map((i) => i.name), step: 0, of: 0, now: list[0].name, state: 'merge', touched: [] }
  const stop = new AbortController()
  const { part, pages: most } = ROOM[e.room]
  const work = async () => {
    // Un folder gol și temporar: asistentul nu pornește din notițe și nu are ce citi în jur.
    const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-wiki-'))
    try {
      const jobs = []
      for (const s of list) {
        const { text } = await vault.read(s.path)
        const parts = split(text.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, ''), part)
        jobs.push(...parts.map((p, i) => ({ source: s.name, part: p, at: i + 1, of: parts.length })))
      }
      run.of = jobs.length
      keep(run)
      for (const j of jobs) {
        if (stop.signal.aborted) break
        run.now = j.source
        tell?.(run)
        const items = await vault.list()
        const home = wikiDir(await vault.dirs(), items)
        const wiki = home ? items.filter((i) => i.kind === 'note' && inDir(i.path, home) && !list.includes(i)) : []
        const all: Seen[] = await Promise.all(wiki.map(async (item) => ({ item, ...(await vault.read(item.path)) })))
        const near = related(all, j.part, e.room)
        const answer = await e.ask(promptFor({ ...j, pages: wiki, near, notes: ask.notes ?? '', room: e.room, tag: randomBytes(4).toString('hex') }), { model: ask.model, signal: stop.signal, dir: tmp })
        const pages = pagesOf(answer, e.room).slice(0, most * 2)
        const saw = new Map(near.map((n) => [n.item.path, n.hash]))
        for (const p of pages) {
          const put = await putPage(vault, p, j.source, (x) => saw.get(x), pages.map((x) => x.name))
          if (!put) continue
          const old = run.touched.find((t) => t.path === put.path)
          if (old) { old.mine ||= put.was !== old.hash; old.hash = put.hash } else run.touched.push({ path: put.path, before: put.before, hash: put.hash, name: p.name })
          keep(run)
          try { note({ who: e.name, tool: 'wiki', about: put.path, did: put.before === null ? t('Pagină nouă de wiki, din {source}', 'New wiki page, from {source}', { source: j.source }) : t('Pagină de wiki adusă la zi, din {source}', 'Wiki page updated, from {source}', { source: j.source }) }) } catch (err) { console.error(err) }
        }
        run.step++
        tell?.(run)
      }
      run.state = stop.signal.aborted ? 'oprit' : 'gata'
    } catch (err) {
      run.state = stop.signal.aborted ? 'oprit' : 'greșeală'
      if (!stop.signal.aborted) { run.error = err instanceof VaultError ? err.message : t('Ceva nu a mers.', 'Something went wrong.'); if (!(err instanceof VaultError)) console.error(err) }
    } finally { await fs.rm(tmp, { recursive: true, force: true }).catch(() => {}) }
    // Fără disc nu avem ce anula mai târziu, dar paginile scrise sunt întregi, deci trecerea se încheie oricum.
    try { keep(run) } catch (e) { console.error(e) }
    free()
    return run
  }
  const done = work()
  g.__thinkfoldWiki = { run, stop, done }
  return { run: brief(run), done }
}
export async function stopWiki() {
  const j = g.__thinkfoldWiki
  if (j?.run.state !== 'merge') return
  j.stop.abort()
  await j.done
}

/** Pune paginile cum erau înainte. Ce a schimbat omul de atunci rămâne cum e. */
export async function undoWiki(vault: Vault, id: string): Promise<{ run: Brief; back: number; kept: string[] }> {
  if (current()?.id === id) throw new VaultError(409, t('Încă se lucrează. Oprește întâi.', 'Still working. Stop it first.'))
  await g.__thinkfoldWiki?.done.catch(() => {})
  const free = lock()
  try { return await revert(vault, id) } finally { free() }
}
async function revert(vault: Vault, id: string) {
  const run = load(id)
  if (run.undone) throw new VaultError(409, t('E deja anulată.', 'It has already been undone.'))
  const kept: string[] = []
  let back = 0, failed = 0
  // Pagină cu pagină, ținând minte după fiecare: o eroare la una nu le oprește pe celelalte, iar anularea se poate relua.
  for (const t of [...run.touched].reverse()) if (!t.back) try {
    const now = await vault.read(t.path).catch((e) => { if (e instanceof VaultError && e.status === 404) return null; throw e })
    if (!now) continue
    if (t.mine || now.hash !== t.hash) { kept.push(t.path); continue }
    if (t.before === null) await vault.trash(t.path); else await vault.write(t.path, t.before, now.hash)
    t.back = true
    back++
    keep(run)
  } catch (e) {
    if (e instanceof VaultError && e.status === 409) kept.push(t.path)
    else { failed++; console.error(e) }
  }
  if (failed) throw new VaultError(500, unfinished())
  run.undone = true
  keep(run)
  return { run: brief(run), back, kept }
}
const unfinished = () => t('Unele pagini nu s-au putut pune la loc. Mai încearcă o dată.', 'Some pages couldn’t be restored. Try again.')
