import { existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { zipSync } from 'fflate'
import { type Fields, addDays, between, dueDay, everyLabel, ics, kindLabel, lateOnes, money, type Occurrence, readKind, totals } from '../src/core/calendar'
import { FOLDERS, type Item, isDay, readable, today, written } from '../src/core/doc'
import { FORMATS, type Load, bundle, exportNote, isFormat, sizeOf } from '../src/core/export'
import { around } from '../src/core/graph'
import type { Given } from '../src/core/import'
import { lang, locale, lower, many, t } from '../src/core/lang'
import { byName, dirLabel, dirName, find as inTree, flat, inDir, tree } from '../src/core/tree'
import { ACCEPT, callsFor, isPaper, pagesFrom, wikiDir } from '../src/core/sources'
import { policy, vaultRoot } from '../src/server/config'
import { byRule, engine, engines } from '../src/server/engines'
import { byDocument, findDir, findNote } from '../src/server/find'
import { HERE, type Here, bringTalks } from '../src/server/talks'
import { Vault, VaultError } from '../src/server/vault'
import { addSources, runs, startWiki, undoWiki } from '../src/server/wiki'
import { type Args, Usage, agrees } from './args'

/** Ce răspunde o comandă: date pentru `--json` și text pentru om. */
export interface Out { data: unknown; text: string }
const vault = new Vault(vaultRoot())
const line = (i: Item) => `${i.path}${i.tags.length ? '  ' + i.tags.map((t) => '#' + t).join(' ') : ''}`
const slim = (i: Item) => ({ name: i.name, path: i.path, kind: i.kind, changed: new Date(i.mtime).toISOString(), tags: i.tags, links: i.links })
const max = (a: Args, or: number) => { const n = Number(a.get('max') ?? or); if (!Number.isInteger(n) || n < 1) throw new Usage(t('--max cere un număr întreg.', '--max needs a whole number.')); return n }
const usage = () => t('Scrie așa:', 'Usage:')
const need = (v: string | undefined, how: string) => { if (!v?.trim()) throw new Usage(`${usage()} thinkfold ${how}`); return v }

const find = (ref: string) => findNote(vault, ref)
/** Textul scris după comandă sau venit prin țeavă: `cat idei.md | thinkfold new "Idei"`. */
async function words(list: string[]) {
  if (list.length) return list.join(' ')
  if (process.stdin.isTTY) return ''
  let s = ''
  for await (const c of process.stdin.setEncoding('utf8')) s += c
  return s
}

/** Fișierele date pe nume, cu tot ce e în folderele lor. */
async function gather(list: string[]) {
  const given: Given[] = []
  const take = async (full: string, name: string) => {
    if (!statSync(full).isDirectory()) return void given.push({ path: name, data: new Uint8Array(readFileSync(full)) })
    for (const e of await fs.readdir(full, { withFileTypes: true })) if (!e.name.startsWith('.') && e.name !== 'node_modules' && !e.isSymbolicLink()) await take(path.join(full, e.name), `${name}/${e.name}`)
  }
  for (const f of list) { if (!existsSync(f)) throw new VaultError(404, t('Nu găsesc {f}.', 'I can’t find {f}.', { f })); await take(path.resolve(f), path.basename(path.resolve(f))) }
  return given
}
const sources = async () => { const items = await vault.list(); const home = wikiDir(await vault.dirs(), items); return items.filter((i) => i.source).map((i) => ({ i, pages: pagesFrom(items, home, i) })) }
const yes = async (q: string) => { const rl = createInterface({ input: process.stdin, output: process.stderr }); const a = await rl.question(`${q} [${t('d/N', 'y/N')}] `); rl.close(); return agrees(a) }

const state = (s: string) => (s === 'greșeală' ? t('greșeală', 'error') : s === 'oprit' ? t('oprit', 'stopped') : s === 'merge' ? t('merge', 'running') : t('gata', 'done'))

/** Imaginile de pe disc. Planșele se desenează doar în browser. */
const pictures = (word: boolean): Load => async (r) => {
  if (r.kind !== 'image') return null
  for (const p of [r.target, `${FOLDERS.file}/${r.target}`]) {
    const got = await vault.image(p).catch(() => null)
    const size = got && sizeOf(got.bytes)
    // Word nu arată sigur WebP, iar fără browser nu îl putem face PNG.
    if (size && !(word && got.type === 'image/webp')) return { data: new Uint8Array(got.bytes), mime: got.type, ...size }
  }
  return null
}

async function document(a: Args, ref: string, kind: string): Promise<Out> {
  if (kind === 'pdf') throw new VaultError(415, t('PDF-ul are nevoie de un browser. Deschide notița în aplicație și alege „Salvează ca PDF”, sau exportă cu --to html și tipărește din browser.', 'A PDF needs a browser. Open the note in the app and choose “Save as PDF”, or export with --to html and print from the browser.'))
  if (!isFormat(kind)) throw new Usage(t('Nu știu formatul „{kind}”. Știu: {Object}.', 'Unknown format “{kind}”. Known: {Object}.', { kind, Object: Object.keys(FORMATS).join(', ') }))
  need(ref, t('export <notiță|dosar> --to {kind}', 'export <note|folder> --to {kind}', { kind }))
  // Un drum cu „/” e întâi un dosar, ca să nu fie luat drept notița cu același nume.
  const asDir = () => findDir(vault, ref).catch(() => '')
  let dir = ref.includes('/') ? await asDir() : ''
  const note = dir ? null : await find(ref).catch(async (e) => { dir = await asDir(); if (!dir) throw e; return null })
  if (note?.it.kind === 'board') throw new VaultError(415, t('Desenul unei planșe se exportă din aplicație.', 'A board drawing is exported from the app.'))
  const load = pictures(kind === 'docx')
  let made: { data: Uint8Array; missing: string[] }, name: string
  if (note) {
    const out = await exportNote(kind, { name: note.it.name, text: (await vault.read(note.it.path)).text, lang: lang() }, load)
    made = out
    name = out.name
  } else {
    const inside = (await vault.list()).filter((i) => inDir(i.path, dir))
    made = await bundle({ format: kind, dir, load, lang: lang(), files: await Promise.all(inside.map(async (i) => ({ path: i.path, text: (await vault.read(i.path)).text }))) })
    name = dirName(dir) + '.zip'
  }
  const to = path.resolve(a.get('out') ?? name)
  if (existsSync(to)) {
    if (!a.on('force')) throw new VaultError(409, t('{to} există deja. Alege alt nume cu --out sau pune --force.', '{to} already exists. Pick another name with --out or add --force.', { to }))
    // Nici cu --force nu scriem peste ceva din folderul de notițe.
    if (realpathSync(to).startsWith(realpathSync(vault.root) + path.sep)) throw new VaultError(409, t('Nu scriu peste un fișier din folderul de notițe.', 'I won’t overwrite a file inside the notes folder.'))
  }
  writeFileSync(to, made.data, { mode: 0o600, flag: a.on('force') ? 'w' : 'wx' })
  if (made.missing.length) process.exitCode = 3
  const lost = made.missing.length ? '\n' + t('Nu au intrat (imagini care lipsesc sau planșe, care se desenează doar în aplicație): {missing}', 'Left out (missing images, or boards, which are drawn only in the app): {missing}', { missing: made.missing.join(', ') }) : ''
  return { data: { path: to, missing: made.missing }, text: t('Scris: {to}{lost}', 'Written: {to}{lost}', { to, lost }) }
}

const date = (v: string | undefined, flag: string) => { if (v !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw new Usage(t('{flag} cere o dată de forma 2026-01-31.', '{flag} needs a date like 2026-01-31.', { flag })); return v }
const entryLine = (o: Occurrence<Item>) => {
  const e = o.it.cal!
  const mark = o.state === 'paid' ? '✓' : o.state === 'late' ? '!' : o.state === 'open' ? '·' : ' '
  return `${mark} ${o.day}  ${o.it.name}  (${[lower(kindLabel(e.kind)), everyLabel(e.every), e.sum ? money(e.sum, e.currency ?? '', locale()) : ''].filter(Boolean).join(', ')})`
}
const slimEntry = (o: Occurrence<Item>) => ({ ...o.it.cal!, first: o.it.cal!.day, day: o.day, name: o.it.name, path: o.it.path, state: o.state })

/** `calendar`, `calendar add`, `calendar done`, `calendar export`. */
async function calendar(a: Args, w: string[]): Promise<Out> {
  const [what, ...rest] = w
  const items = await vault.list()
  const now = today()
  if (what === 'add') {
    const name = need(rest.join(' '), t('calendar add <nume> --day 2026-01-15', 'calendar add <name> --day 2026-01-15'))
    const kind = a.get('kind') ?? (a.get('sum') ? 'subscription' : 'event')
    const fields: Fields = { kind, day: date(a.get('day'), '--day') ?? now, every: a.get('every') ?? (readKind(kind) === 'subscription' ? 'monthly' : readKind(kind) === 'birthday' ? 'yearly' : undefined), sum: a.get('sum'), currency: a.get('currency'), until: date(a.get('until'), '--until'), tag: a.get('tag') }
    const { path: p } = await vault.addEntry(name, fields)
    return { data: { path: p }, text: t('Adăugat în calendar: {p}', 'Added to the calendar: {p}', { p }) }
  }
  if (what === 'done') {
    const { it } = await find(need(rest.join(' '), t('calendar done <nume> [--day 2026-01-15]', 'calendar done <name> [--day 2026-01-15]')))
    if (!it.cal) throw new VaultError(400, t('Nu e o intrare din calendar.', 'Not a calendar entry.'))
    const day = date(a.get('day'), '--day') ?? dueDay(it.cal, now)
    if (!day) throw new VaultError(400, t('Nu are nimic de bifat.', 'There’s nothing to check off.'))
    await vault.tick(it.path, day, !a.on('undo'))
    return { data: { path: it.path, day, paid: !a.on('undo') }, text: a.on('undo') ? t('Debifat: {name}, {day}', 'Unchecked: {name}, {day}', { name: it.name, day }) : t('Bifat: {name}, {day}', 'Checked off: {name}, {day}', { name: it.name, day }) }
  }
  if (what === 'export') {
    const to = path.resolve(rest[0] ?? 'thinkfold.ics')
    if (existsSync(to) && !a.on('force')) throw new VaultError(409, t('{to} există deja. Alege alt nume sau pune --force.', '{to} already exists. Choose another name or pass --force.', { to }))
    writeFileSync(to, ics(items), { mode: 0o600, flag: a.on('force') ? 'w' : 'wx' })
    const count = items.filter((i) => i.cal?.day).length
    return { data: { path: to, entries: count }, text: many(count, 'O intrare în {to}', '{n} intrări în {to}', 'One entry in {to}', '{n} entries in {to}', { to }) }
  }
  if (what) throw new Usage(t('Scrie așa: thinkfold calendar [add|done|export]', 'Usage: thinkfold calendar [add|done|export]'))
  const from = date(a.get('from'), '--from') ?? now
  const to = date(a.get('to'), '--to') ?? addDays(from, 30)
  const list = between(items, from, to, now)
  const late = a.get('from') ? [] : lateOnes(items, now)
  const sums = totals(items, from, to).map(([c, s]) => money(s, c, locale())).join(' + ')
  const broken = items.filter((i) => i.cal?.bad.length).map((i) => `${i.path}: ${i.cal!.bad.join(', ')}`)
  return {
    data: { from, to, late: late.map(slimEntry), entries: list.map(slimEntry), totals: Object.fromEntries(totals(items, from, to)), broken },
    text: [
      late.length > 0 && `${t('Nebifate:', 'Not checked off:')}\n${late.map(entryLine).join('\n')}\n`,
      list.map(entryLine).join('\n') || t('Nimic în perioada asta. Adaugă: thinkfold calendar add <nume> --day <zi>', 'Nothing in this period. Add one: thinkfold calendar add <name> --day <date>'),
      sums && `\n${t('Total', 'Total')}: ${sums}`,
      broken.length > 0 && `\n${t('De reparat:', 'To fix:')}\n${broken.join('\n')}`,
    ].filter(Boolean).join('\n'),
  }
}

type Run = (a: Args, w: string[]) => Promise<Out>
export const NOTES: Record<string, Run> = {
  calendar,
  async search(a, w) {
    const hits = await vault.search(need(w.join(' '), t('search <cuvinte>', 'search <words>')), max(a, 20))
    return { data: hits.map(({ path, name, kind, snippet }) => ({ path, name, kind, snippet })), text: hits.map((h) => `${h.path}\n  ${h.snippet}`).join('\n') || t('Nu am găsit nimic.', 'Nothing found.') }
  },
  async read(_, w) {
    const { it } = await find(need(w.join(' '), t('read <notiță>', 'read <note>')))
    const doc = await vault.read(it.path)
    const text = readable(it.path, doc.text)
    return { data: { ...slim(it), text, version: doc.hash }, text: text.trimEnd() }
  },
  async recent(a) {
    const list = (await vault.list()).filter((i) => written(i)).slice(0, max(a, 20))
    return { data: list.map(slim), text: list.map(line).join('\n') || t('Încă nimic.', 'Nothing yet.') }
  },
  async links(_, w) {
    const { it, items } = await find(need(w.join(' '), t('links <notiță>', 'links <note>')))
    const { nodes } = around(items, it.path, 200)
    return { data: nodes.map(slim), text: nodes.map(line).join('\n') || t('Nicio legătură încă.', 'No links yet.') }
  },
  async tags() {
    const n = new Map<string, number>()
    for (const i of await vault.list()) if (written(i)) for (const t of i.tags) n.set(t, (n.get(t) ?? 0) + 1)
    const all = [...n].sort((x, y) => y[1] - x[1])
    return { data: Object.fromEntries(all), text: all.map(([tag, c]) => `#${tag}  ${c}`).join('\n') || t('Nicio etichetă încă.', 'No tags yet.') }
  },
  async todo(_, w) {
    if (w.length) { const { path: p } = await vault.capture(today(), `[ ] ${w.join(' ')}`); return { data: { path: p }, text: t('De făcut, în {p}.', 'Added as a to do in {p}.', { p }) } }
    const all = (await vault.list()).flatMap((i) => i.todos.map((x) => ({ text: x.text, path: i.path })))
    return { data: all, text: all.map((x) => `[ ] ${x.text}  (${x.path})`).join('\n') || t('Nimic de făcut.', 'Nothing to do.') }
  },
  async done(_, w) {
    const want = need(w.join(' '), t('done <textul sarcinii>', 'done <task text>')).trim()
    const all = (await vault.list()).flatMap((i) => i.todos.map((task) => ({ task, path: i.path })))
    const exact = all.filter((x) => x.task.text === want)
    const hits = exact.length ? exact : all.filter((x) => x.task.text.toLowerCase().includes(want.toLowerCase()))
    const list = hits.slice(0, 5).map((h) => `„${h.task.text}” (${h.path})`).join('; ')
    if (hits.length !== 1) throw new VaultError(hits.length ? 409 : 404, hits.length ? many(hits.length, 'Se potrivește una: {list}. Scrie mai mult din text.', 'Se potrivesc {n}: {list}. Scrie mai mult din text.', 'One task matches: {list}. Type more of the text.', '{n} tasks match: {list}. Type more of the text.', { list }) : t('Nicio sarcină nebifată cu textul ăsta.', 'No open task with this text.'))
    await vault.check(hits[0].path, hits[0].task, true)
    return { data: { path: hits[0].path, text: hits[0].task.text }, text: t('Bifată: {text}', 'Done: {text}', { text: hits[0].task.text }) }
  },
  async add(a, w) {
    const day = a.get('day') ?? today()
    if (!isDay(day)) throw new Usage(t('--day cere o dată de forma 2026-01-31.', '--day needs a date like 2026-01-31.'))
    const { path: p } = await vault.capture(day, need(await words(w), 'add <text>'))
    return { data: { path: p }, text: t('Adăugat în {p}.', 'Added to {p}.', { p }) }
  },
  async new(a, w) {
    const name = need(w[0], t('new <nume> [text]', 'new <name> [text]'))
    const inside = await findDir(vault, a.get('folder'))
    const { path: p } = await vault.create(name, 'note', (await words(w.slice(1))).trimEnd() + '\n', inside)
    return { data: { path: p }, text: t('Creată: {p}', 'Created: {p}', { p }) }
  },
  async append(_, w) {
    const { it } = await find(need(w[0], t('append <notiță> <text>', 'append <note> <text>')))
    const { path: p } = await vault.append(it.path, need(await words(w.slice(1)), t('append <notiță> <text>', 'append <note> <text>')))
    return { data: { path: p }, text: t('Adăugat la {p}.', 'Added to {p}.', { p }) }
  },
  async folders(_, w) {
    const root = tree(await vault.list(), await vault.dirs())
    if (w.length) {
      const d = inTree(root, await findDir(vault, w.join(' ')))!
      return { data: { path: d.path, folders: d.dirs.map((c) => c.path), items: d.items.map(slim) }, text: [...d.dirs.map((c) => `${c.name}/`), ...[...d.items].sort(byName).map(line)].join('\n') || t('Dosarul e gol.', 'The folder is empty.') }
    }
    const all = flat(root)
    return { data: all.map(({ dir }) => ({ path: dir.path, name: dirLabel(dir.path), notes: dir.notes, boards: dir.boards })), text: all.map(({ dir, deep }) => `${'  '.repeat(deep)}${dir.name}  ${dir.notes + dir.boards}`).join('\n') || t('Niciun dosar încă.', 'No folders yet.') }
  },
  async mkdir(a, w) {
    const { path: p } = await vault.addDir(need(w.join(' '), t('mkdir <nume> [--folder <dosar>]', 'mkdir <name> [--folder <folder>]')), await findDir(vault, a.get('folder')))
    return { data: { path: p }, text: t('Făcut: {p}', 'Created: {p}', { p: dirLabel(p) }) }
  },
  async move(_, w) {
    if (w.length !== 2) throw new Usage(t('Scrie așa: thinkfold move <notiță> <dosar>. Pentru „fără dosar”, pune "".', 'Usage: thinkfold move <note> <folder>. For “no folder”, pass "".'))
    const { path: p } = await vault.place((await find(w[0])).it.path, await findDir(vault, w[1]))
    return { data: { path: p }, text: t('Acum e la {p}.', 'It’s now at {p}.', { p }) }
  },
  async rename(_, w) {
    if (w.length !== 2) throw new Usage(t('Scrie așa: thinkfold rename <notiță> <nume nou>, cu ghilimele dacă au spații.', 'Usage: thinkfold rename <note> <new name>, in quotes if they have spaces.'))
    const out = await vault.rename((await find(w[0])).it.path, w[1])
    if (out.left) process.exitCode = 3
    const lost = out.left ? t('\nNu am putut scrie în: {left}. Legăturile de acolo au rămas vechi.', '\nCould not write to: {left}. Links there are still the old ones.', { left: out.left.join('; ') }) : ''
    return { data: out, text: `${t('Acum e {path}.', 'It’s now {path}.', { path: out.path })} ${many(out.changed, 'Legături reparate într-un fișier.', 'Legături reparate în {n} fișiere.', 'Links fixed in one file.', 'Links fixed in {n} files.')}` + lost }
  },
  async trash(_, w) {
    if (!w.length) { const all = await vault.bin(); return { data: all, text: all.map((b) => b.path).join('\n') || t('Gunoiul e gol.', 'The trash is empty.') } }
    const { trashed } = await vault.trash((await find(w.join(' '))).it.path)
    return { data: { path: trashed }, text: t('La gunoi: {trashed}\nÎl aduci înapoi cu: thinkfold restore "{trashed}"', 'Moved to the trash: {trashed}\nBring it back with: thinkfold restore "{trashed}"', { trashed }) }
  },
  async restore(_, w) {
    const { path: p } = await vault.restore(need(w.join(' '), t('restore <calea din gunoi>', 'restore <path in the trash>')))
    return { data: { path: p }, text: t('E la loc: {p}', 'Restored: {p}', { p }) }
  },
  /** `export <notiță|dosar> --to <format>`: un document. Altfel, arhiva cu tot. */
  async export(a, w) {
    const kind = a.get('to')
    if (kind && (isFormat(kind) || kind === 'pdf' || w.length)) return document(a, w.join(' '), kind)
    const to = path.resolve(w[0] ?? a.get('to') ?? `thinkfold-${today()}.zip`)
    if (existsSync(to) && !a.on('force')) throw new VaultError(409, t('{to} există deja. Alege alt nume sau pune --force.', '{to} already exists. Choose another name or pass --force.', { to }))
    const files = await vault.everything()
    writeFileSync(to, zipSync(Object.fromEntries(files.map((f) => [f.path, [f.data, { mtime: new Date(f.mtime) }]]))), { mode: 0o600 })
    return { data: { path: to, files: files.length }, text: many(files.length, 'Un fișier în {to}', '{n} fișiere în {to}', 'One file in {to}', '{n} files in {to}', { to }) }
  },
  async import(_, w) {
    if (!w.length) throw new Usage(t('Scrie așa: thinkfold import <fișier, arhivă sau folder>', 'Usage: thinkfold import <file, archive or folder>'))
    const all = await gather(w)
    // Un PDF sau un Word nu e o notiță: textul lui merge la surse, ca în aplicație.
    const s = await addSources(vault, all.filter((f) => isPaper(f.path)).map((f) => ({ name: f.path, data: f.data })))
    const r = await vault.bring(all.filter((f) => !isPaper(f.path)))
    return { data: { ...r, sources: s.added.length, bad: s.bad }, text: [t('Aduse: notițe {notes}, planșe {boards}, imagini {images}, conversații {talks}, documente la surse {sources}. Erau deja: {same}. Sărite: {skipped}. Parole și chei scoase: {secrets}.', 'Imported: notes {notes}, boards {boards}, images {images}, chats {talks}, documents in sources {sources}. Already there: {same}. Skipped: {skipped}. Passwords and keys removed: {secrets}.', { notes: r.notes, boards: r.boards, images: r.images, talks: r.talks, sources: s.added.length, same: r.same + s.same, skipped: r.skipped + s.bad.length, secrets: r.secrets }), ...s.bad.map((b) => `${b.name}: ${b.why}`)].join('\n') }
  },
  async sources(a, w) {
    if (w[0] === 'add') {
      if (w.length < 2) throw new Usage(t('Scrie așa: thinkfold sources add <document sau folder>', 'Usage: thinkfold sources add <document or folder>'))
      const given = (await gather(w.slice(1))).filter((f) => ACCEPT.some((e) => f.path.toLowerCase().endsWith(e)))
      if (!given.length) throw new VaultError(415, t('Citesc doar {ACCEPT}.', 'I can only read {ACCEPT}.', { ACCEPT: ACCEPT.join(', ') }))
      const r = await addSources(vault, given.map((f) => ({ name: f.path, data: f.data })))
      if (r.bad.length) process.exitCode = 3
      return { data: r, text: [t('Citite: {added}. Erau deja: {same}.', 'Read: {added}. Already here: {same}.', { added: r.added.length, same: r.same }), ...r.added, ...r.bad.map((b) => t('Nu a mers {name}: {why}', 'Failed for {name}: {why}', { name: b.name, why: b.why })), r.added.length > 0 && t('Fă pagini din ele: thinkfold wiki --new', 'Make pages from them: thinkfold wiki --new')].filter(Boolean).join('\n') }
    }
    if (w.length) throw new Usage(t('Scrie așa: thinkfold sources, sau thinkfold sources add <document>', 'Usage: thinkfold sources, or thinkfold sources add <document>'))
    const all = await sources()
    return { data: all.map(({ i, pages }) => ({ ...slim(i), ...i.source, pages: i.source!.pages, wiki: pages.map((p) => p.path) })), text: all.map(({ i, pages }) => `${pages.length ? '✓' : '·'} ${i.name}  ${many(i.source!.words, 'un cuvânt', 'cuvinte', 'one word', 'words')}, ${pages.length ? t('{pages} în wiki', '{pages} in the wiki', { pages: pages.length }) : t('nou', 'new')}`).join('\n') || t('Niciun document încă. Adu unul: thinkfold sources add <document>', 'No documents yet. Add one: thinkfold sources add <document>') }
  },
  /** Trimite documentele unui asistent, deci întreabă întâi. */
  async wiki(a, w) {
    if (w[0] === 'undo') {
      const id = w[1] ?? runs(20).find((r) => !r.undone && r.made.length + r.changed.length)?.id
      if (!id) throw new VaultError(404, t('Nu am ce anula.', 'There is nothing to undo.'))
      const r = await undoWiki(vault, id)
      return { data: r, text: [t('Anulat: {sources}. Pagini puse la loc: {back}.', 'Undone: {sources}. Pages restored: {back}.', { sources: r.run.sources.join(', '), back: r.back }), ...r.kept.map((p) => t('Lăsată cum e, ai schimbat-o tu: {p}', 'Left as it is, you changed it: {p}', { p }))].join('\n') }
    }
    if (!w.length && !a.on('new')) {
      const all = runs(10)
      return { data: all, text: all.map((r) => `${r.at.slice(0, 16).replace('T', ' ')}  ${r.name}  ${r.undone ? t('anulat', 'undone') : state(r.state)}  ${r.sources.join(', ')}: ` + t('Pagini noi: {made}. Aduse la zi: {changed}.', 'New pages: {made}. Updated: {changed}.', { made: r.made.length, changed: r.changed.length })).join('\n') || t('Încă nimic. Fă pagini din documentele noi: thinkfold wiki --new', 'Nothing yet. Make pages from the new documents: thinkfold wiki --new') }
    }
    const list = a.on('new') ? (await sources()).filter((s) => !s.pages.length).map((s) => s.i) : await Promise.all(w.map(async (x) => {
      // Aici se cer documente: „wiki contract” e sursa, chiar dacă omul are și o notiță „contract”.
      const papers = byDocument(await vault.list(), x)
      return papers.length === 1 ? papers[0] : (await find(x)).it
    }))
    if (!list.length) return { data: { done: false }, text: t('Toate documentele au deja pagini în wiki.', 'All documents already have wiki pages.') }
    const here = await engines()
    const want = a.get('with') ?? (here.length === 1 ? here[0].id : undefined)
    if (!want) throw new Usage(here.length ? t('Alege cine le citește: {here}.', 'Choose who reads them: {here}.', { here: here.map((e) => `--with ${e.id}`).join(', ') }) : byRule() ? t('Firma ta hotărăște cine poate citi documentele, iar niciunul dintre asistenții permiși nu e pe calculatorul ăsta.', 'Your company decides who may read the documents, and none of the allowed assistants is on this computer.') : t('Nu am găsit Claude Code, Codex sau Ollama. Un asistent conectat prin MCP poate face același lucru: spune-i „Fă pagini de wiki din sursele noi”.', 'I found no Claude Code, Codex or Ollama. An assistant connected over MCP can do the same: tell it “Make wiki pages from the new sources”.'))
    const who = here.find((e) => e.id === want) ?? (await engine(want))
    const model = a.get('model') ?? who.models?.[0]
    const calls = (await Promise.all(list.map(async (i) => callsFor((await vault.read(i.path)).text.length, who.room)))).reduce((x, y) => x + y, 0)
    const docs = list.length === 1 ? `„${list[0].name}”` : many(list.length, 'un document', 'documente', 'one document', 'documents')
    const asks = many(calls, 'o cerere', 'cereri', 'one request', 'requests')
    const reader = model ? `${who.name} (${model})` : who.name
    const plan = t('{docs}, {asks} către {reader}.', '{docs}, {asks} to {reader}.', { docs, asks, reader }) + ' ' + (who.to ? t('Textul ajunge la {to}, prin contul tău, și consumă din abonament.', 'The text goes to {to}, through your account, and uses your subscription.', { to: who.to }) : t('Textul rămâne pe calculator.', 'The text stays on your computer.'))
    if (!a.on('yes')) {
      // Ca la `setup`: fără un om la tastatură și fără --yes, un script trebuie să afle că nu s-a făcut nimic.
      if (!process.stdin.isTTY) process.exitCode = 2
      if (!process.stdin.isTTY) return { data: { done: false, plan, sources: list.map((i) => i.path), calls }, text: `${plan}\n${t('Nu am pornit nimic. Dacă omul e de acord, adaugă --yes.', 'Nothing was started. If the person agrees, add --yes.')}` }
      process.stderr.write(plan + '\n')
      if (!(await yes(t('Pornesc?', 'Start?')))) return { data: { done: false }, text: t('Nu am pornit nimic.', 'Nothing was started.') }
    }
    const { done } = await startWiki(vault, { sources: list.map((i) => i.path), engine: who.id, model, notes: a.get('note') }, a.on('json') || !process.stderr.isTTY ? undefined : (r) => { if (r.step < r.of) process.stderr.write(t('{step} din {of}: {now}\n', '{step} of {of}: {now}\n', { step: r.step + 1, of: r.of, now: r.now })) })
    const r = await done
    if (r.state === 'greșeală') process.exitCode = 1
    const made = r.touched.filter((t) => t.before === null), changed = r.touched.filter((t) => t.before !== null)
    return { data: { id: r.id, state: r.state, error: r.error, made: made.map((t) => t.path), changed: changed.map((t) => t.path) }, text: [r.error, t('Pagini noi: {made}. Aduse la zi: {changed}.', 'New pages: {made}. Updated: {changed}.', { made: made.length, changed: changed.length }), ...r.touched.map((p) => p.path), r.touched.length > 0 && t('Ca să anulezi: thinkfold wiki undo', 'To undo: thinkfold wiki undo')].filter(Boolean).join('\n') }
  },
  /** Fără --write doar numără. */
  async talks(a) {
    if (policy().conversations === false) throw new VaultError(403, t('Firma ta a oprit importul de conversații.', 'Your company has turned off conversation import.'))
    const from = (a.get('from')?.split(',') ?? [...HERE]).map((s) => s.trim())
    const bad = from.find((s) => !(HERE as readonly string[]).includes(s))
    if (bad) throw new Usage(t('Nu știu sursa „{bad}”. Știu: {HERE}.', 'I don’t know the source “{bad}”. I know: {HERE}.', { bad, HERE: HERE.join(', ') }))
    const write = a.on('write')
    const got = await bringTalks(vault, from as Here[], { write, tell: a.on('json') || !process.stderr.isTTY ? undefined : (n, of) => process.stderr.write(`\r${t('{num} din {of}', '{num} of {of}', { num: n, of })}${n === of ? '\n' : ''}`) })
    const projects = Object.entries(got.projects).sort((x, y) => y[1] - x[1]).map(([p, n]) => `${String(n).padStart(5)}  ${p}`)
    return {
      data: { ...got, wrote: write },
      text: [write ? t('Noi: {new}. Aduse la zi: {updated}. Neschimbate: {same}. Schimbate de tine și lăsate așa: {kept}.', 'New: {new}. Updated: {updated}. Unchanged: {same}. Changed by you and left alone: {kept}.', { new: got.new, updated: got.updated, same: got.same, kept: got.kept }) : many(got.found, 'Ar veni o conversație, {size} MB de text.', 'Ar veni {n} conversații, {size} MB de text.', '{n} chat would come in, {size} MB of text.', '{n} chats would come in, {size} MB of text.', { size: (got.chars / 1e6).toFixed(1) }), ...projects,
        t('Parole și chei scoase: {secrets}.', 'Passwords and keys removed: {secrets}.', { secrets: got.secrets }), !write && t('Nu am scris nimic. Pune --write ca să le aduci.', 'Nothing was written. Add --write to import them.')].filter(Boolean).join('\n'),
    }
  },
}
