// Trecerea „Fă wiki-ul”, jucată: pași vizibili și pagini pregătite dinainte. Scrierea și anularea merg pe regulile adevărate.
import { t } from '../src/core/lang'
import { type Vault, VaultError } from '../src/core/vault'
import { putPage } from '../src/core/wiki'
import { splitDoc, today } from '../src/core/doc'
import type { Brief } from '../src/server/wiki'
import { prepared } from './seed'

/** La fel ca `addSources` din server, cu cititorul de documente adus doar când e nevoie. */
export async function addSources(vault: Vault, files: { name: string; data: Uint8Array }[]) {
  const out = { added: [] as string[], same: 0, bad: [] as { name: string; why: string }[] }
  if (!files.length) return out
  const { readPaper } = await import('../src/server/papers')
  for (const f of files) try {
    const p = await readPaper(f.name, f.data)
    const r = await vault.addSource(f.name, p.text, { pages: p.pages, original: p.plain ? undefined : f.data, day: today() })
    if (r.same) out.same++; else out.added.push(r.path)
  } catch (e) {
    if (!(e instanceof VaultError)) throw e
    out.bad.push({ name: f.name, why: e.message })
  }
  return out
}

interface Touched { path: string; before: string | null; hash: string; back?: boolean }
type Run = Omit<Brief, 'made' | 'changed'> & { touched: Touched[] }
const KEY = 'demo:treceri'
const STEP = 1300

let all: Run[] | undefined
let stop = false
const list = () => (all ??= (JSON.parse(sessionStorage.getItem(KEY) ?? '[]') as Run[]).map((r) => (r.state === 'merge' ? { ...r, state: 'oprit' } : r)))
const keep = () => { try { sessionStorage.setItem(KEY, JSON.stringify(all)) } catch {} }
const brief = ({ touched, ...r }: Run): Brief => ({ ...r, made: touched.filter((x) => x.before === null && !x.back).map((x) => x.path), changed: touched.filter((x) => x.before !== null && !x.back).map((x) => x.path) })
const current = () => list().find((r) => r.state === 'merge')

export const runs = () => list().slice(0, 5).map(brief)
export const state = () => { const c = current(); return { now: c ? brief(c) : null, runs: runs() } }
export const stopWiki = () => { const c = current(); if (c) { stop = true; c.state = 'oprit'; keep() } }
export const journal = () => list().flatMap((r) => (r.undone ? [] : r.touched.map((x) => ({ at: r.at, who: r.name, about: x.path, did: x.before === null ? t('Pagină nouă de wiki', 'New wiki page') : t('Pagină de wiki adusă la zi', 'Wiki page updated') }))))

export async function startWiki(vault: Vault, sources: unknown, day: string): Promise<Brief> {
  if (current()) throw new VaultError(409, t('Se lucrează deja la wiki.', 'The wiki is already being built.'))
  const items = await vault.list()
  const chosen = (Array.isArray(sources) ? sources : []).map((p) => items.find((i) => i.path === p)).filter((i) => !!i)
  if (!chosen.length) throw new VaultError(400, t('Alege cel puțin un document.', 'Choose at least one document.'))

  // Pagini pregătite pentru documentele din exemple; pentru ale tale, una de probă din primele rânduri.
  const jobs: { source: string; page: { name: string; text: string } | null; known: string[] }[] = []
  const ready = prepared()
  for (const s of chosen) {
    const made = ready[s.name]
    if (made) { for (const page of made) jobs.push({ source: s.name, page, known: made.map((p) => p.name) }); continue }
    const lines = splitDoc((await vault.read(s.path)).text, s.name).body.replace(/^#+.*$/gm, '').split(/\n+/).filter((l) => l.trim()).slice(0, 4)
    const name = `${t('Despre', 'About')} ${s.name.replace(/\.[a-z0-9]+$/i, '')}`.slice(0, 80)
    const note = t('Pagină de probă din demo. În aplicația instalată, asistentul tău citește tot documentul și face pagini pe subiecte.', 'A sample page from the demo. In the installed app, your assistant reads the whole document and writes a page per subject.')
    jobs.push({ source: s.name, page: null, known: [] }, { source: s.name, page: { name, text: `${note}\n\n${lines.map((l) => '> ' + l.slice(0, 300)).join('\n>\n')}` }, known: [] })
  }

  const run: Run = { id: String(Date.now()), at: new Date().toISOString(), engine: 'demo', name: t('Demo, fără AI', 'Demo, no AI'), to: '', sources: chosen.map((i) => i.name), step: 0, of: jobs.length, now: jobs[0].source, state: 'merge', touched: [] }
  list().unshift(run)
  stop = false
  keep()
  void (async () => {
    for (const j of jobs) {
      run.now = j.source
      await new Promise((ok) => setTimeout(ok, STEP))
      if (stop) return
      // Un document care are deja pagini nu primește aceeași pagină a doua oară.
      const has = j.page && (await vault.list()).find((i) => i.name === j.page!.name && i.links.includes(j.source))
      const put = j.page && !has ? await putPage(vault, j.page, j.source, () => undefined, j.known) : null
      if (put) run.touched.push(put)
      run.step++
      keep()
    }
    run.state = 'gata'
    keep()
  })().catch((e) => { console.error(e); run.state = 'greșeală'; run.error = e instanceof VaultError ? e.message : t('Ceva nu a mers.', 'Something went wrong.'); keep() })
  return brief(run)
}

export async function undoWiki(vault: Vault, id: string) {
  const run = list().find((r) => r.id === id)
  if (!run || run.state === 'merge' || run.undone) throw new VaultError(409, t('Rularea asta nu se poate anula acum.', 'This run can’t be undone right now.'))
  const kept: string[] = []
  let back = 0
  for (const x of [...run.touched].reverse()) {
    const now = await vault.read(x.path).catch(() => null)
    if (!now) continue
    if (now.hash !== x.hash) { kept.push(x.path); continue }
    if (x.before === null) await vault.trash(x.path); else await vault.write(x.path, x.before, now.hash)
    x.back = true
    back++
  }
  run.undone = true
  keep()
  return { back, kept }
}
