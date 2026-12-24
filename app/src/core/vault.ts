import { type Fields, entryNote, frontFields, kindLabel, occurrences, payable, readEntry, setFields } from './calendar'
import { t } from './lang'
import { word, words } from './words'
import { type Doc, EXT, FOLDERS, type Item, type Kind, type Todo, around, check, clip, describe, frontOf, isDay, key, kindOf, nameOf, nameProblem, plain, readable, retarget, retitle, setFront, splitDoc, today } from './doc'
import { backlinks, resolver } from './graph'
import { WAS, field, originals } from './names'
import { type Given, Unreadable, fit, plan, relink, unpack } from './import'
import { type Conversation, talkNote } from './talks'
import { dirName, dirOf, inDir, isDir, movable } from './tree'

export class VaultError extends Error {
  constructor(readonly status: number, message: string, readonly data?: object) {
    super(message)
  }
}
/** Fișierul s-a schimbat în altă parte între citire și scriere. Cine primește asta citește din nou. */
export class Stale extends Error {}

/** Locul unde stau fișierele: un folder de pe calculator, acum. Regulile de mai jos nu depind de asta. */
export interface Disk {
  readonly root: string
  ready(): Promise<void>
  /** `stamp` se schimbă la fiecare scriere. Cu `bin`, ce e la gunoi. */
  list(bin?: boolean): Promise<{ path: string; stamp: string; mtime: number }[]>
  read(path: string): Promise<string | null>
  bytes(path: string): Promise<Uint8Array | null>
  has(path: string): Promise<boolean>
  /** `over` e textul peste care scriem. Un loc cu mai mulți scriitori aruncă `Stale` dacă e altul. */
  write(path: string, data: string | Uint8Array, over?: string | null): Promise<void>
  move(from: string, to: string): Promise<void>
  /** Toate folderele, și cele goale. */
  folders(): Promise<string[]>
  addFolder(path: string): Promise<void>
  /** Mută un folder cu tot ce e în el, și ce nu știe Thinkfold să deschidă. */
  moveFolder(from: string, to: string): Promise<void>
  /** Scoate un folder în care nu mai e niciun fișier. Spune dacă a reușit. */
  dropFolder(path: string): Promise<boolean>
  /** Definitiv. Doar pentru ce e deja la gunoi. */
  remove(path: string): Promise<void>
  /** Cât ține `job`, nici alt program Thinkfold (aplicația, terminalul, MCP) nu schimbă folderul. */
  exclusive?<T>(job: () => Promise<T>): Promise<T>
  /** Tot, și imaginile și gunoiul, pentru descărcare. */
  everything(): Promise<{ path: string; mtime: number; data: Uint8Array }[]>
}

export const IMAGES: Record<string, string> = {
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif',
}
/** Ce nu e notiță: regulile pentru asistenți, de la rădăcină, și folderele tehnice. O notiță numită „CLAUDE” e notiță. */
const hidden = (path: string) => path === 'AGENTS.md' || path === 'CLAUDE.md' || path.split('/').some((p) => p.startsWith('.') || p === 'node_modules')
const EMPTY_BOARD = JSON.stringify({ type: 'excalidraw', version: 2, source: 'thinkfold', elements: [], appState: {}, files: {} }, null, 2)

const BIN = '.trash/'
export interface Binned { path: string; name: string; kind: Kind; mtime: number; excerpt: string }
/** Ce s-a întâmplat la import, în numere. */
export interface Brought { /** Documente puse la Surse. */ sources?: number; notes: number; boards: number; images: number; talks: number; same: number; secrets: number; skipped: number; renamed: string[] }
/** Originalul unui document stă lângă textul lui și merge cu el, și la gunoi. */
const twin = (path: string) => path.replace(/^(\.trash\/)?([^/]+)\/([^/]+)\.md$/, (all, bin = '', top, name) => (top === FOLDERS.source ? bin + originals() + name : all))
/** Amprenta textului scris de noi, ca să știm dacă omul a schimbat ceva. */
const PRINT = /^(?:fingerprint|amprenta): (.*)\n/m // ro
const isBoard = (t: string) => { try { return Array.isArray(JSON.parse(t).elements) } catch { return false } }
const base = (path: string) => path.slice(path.lastIndexOf('/') + 1)
export const extOf = (path: string) => base(path).match(/.(\.[^.]*)$/)?.[1].toLowerCase() ?? ''
async function hash(data: string | Uint8Array) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : new Uint8Array(data)
  const sum = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  return [...sum].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 24)
}

/** Unde stă, de obicei, un fișier cu numele ăsta. */
const homeOf = (file: string) => `${kindOf(file) === 'note' && /^\d{4}-\d{2}-\d{2}\.md$/.test(file) ? FOLDERS.day : FOLDERS[kindOf(file)!]}/${file}`

/** Regulile notițelor, aceleași oriunde ar sta. Toate scrierile trec pe aici: verificate și pe rând. */
export class Vault {
  private seen = new Map<string, { stamp: string; item: Item; words?: { text: string; low: string } }>()
  private queue: Promise<unknown> = Promise.resolve()

  constructor(protected disk: Disk) {}
  get root() { return this.disk.root }
  ready() { return this.disk.ready() }

  private locked<T>(job: () => Promise<T>): Promise<T> {
    const alone = () => (this.disk.exclusive ? this.disk.exclusive(job) : job())
    const run = this.queue.then(alone, alone)
    this.queue = run.catch(() => {})
    return run
  }

  /** Gata cu tot ce era de scris. */
  async idle() {
    let last
    do { last = this.queue; await last } while (last !== this.queue)
  }

  private safe(rel: string, allowed: string[]) {
    const path = rel.normalize('NFC')
    if (path.split('/').some((p) => !p || p.startsWith('.') || /[\\\u0000]/.test(p))) throw new VaultError(400, t('Cale nepermisă.', 'Path not allowed.'))
    if (!allowed.includes(extOf(path))) throw new VaultError(400, t('Thinkfold nu lucrează cu acest tip de fișier.', 'Thinkfold can’t use this type of file.'))
    return path
  }
  private doc = (rel: string) => this.safe(rel, Object.values(EXT))
  private dir(rel: string) {
    const path = rel.normalize('NFC')
    if (!isDir(path) || hidden(path) || path.split('/').some((p) => !p || /[\\\u0000]/.test(p))) throw new VaultError(400, t('Nu e un dosar.', 'Not a folder.'))
    return path
  }

  /** Citește, schimbă și scrie la loc. Dacă altcineva a scris între timp, o ia de la capăt. */
  private async edit(path: string, change: (now: string | null) => string | null) {
    for (let i = 0; ; i++) {
      const now = await this.disk.read(path)
      const next = change(now)
      if (next === null || next === now) return false
      try {
        await this.disk.write(path, next, now)
        return true
      } catch (e) {
        if (!(e instanceof Stale) || i > 4) throw e
      }
    }
  }

  async list(): Promise<Item[]> {
    await this.ready()
    const found = (await this.disk.list()).filter((f) => kindOf(f.path) && !hidden(f.path))
    const items = await Promise.all(
      found.map(async ({ path, stamp, mtime }) => {
        const old = this.seen.get(path)
        if (old?.stamp === stamp) return old.item
        const text = await this.disk.read(path).catch(() => null)
        if (text === null) return null
        const item = describe(path.normalize('NFC'), text, mtime)
        this.seen.set(path, { stamp, item })
        return item
      }),
    )
    const live = new Set(found.map((f) => f.path))
    for (const k of this.seen.keys()) if (!live.has(k)) this.seen.delete(k)
    return items.filter((i) => i !== null).sort((a, b) => b.mtime - a.mtime)
  }

  private async peek(path: string): Promise<Doc | null> {
    const text = await this.disk.read(path)
    return text === null ? null : { text, hash: await hash(text) }
  }

  async read(rel: string): Promise<Doc> {
    const doc = await this.peek(this.doc(rel))
    if (!doc) throw new VaultError(404, t('Fișierul nu există.', 'The file doesn’t exist.'))
    return doc
  }

  /** `base` e versiunea de la care a pornit editorul. Dacă acum e alta, nu suprascriem. */
  write(rel: string, text: string, base: string | null): Promise<{ hash: string }> {
    return this.locked(async () => {
      const path = this.doc(rel)
      for (let i = 0; ; i++) {
        const now = await this.peek(path)
        if (now?.text === text) return { hash: now.hash }
        if ((now?.hash ?? null) !== base) throw new VaultError(409, now ? t('Fișierul a fost schimbat în altă parte.', 'The file was changed somewhere else.') : t('Fișierul nu mai există.', 'The file no longer exists.'), { current: now })
        try {
          await this.disk.write(path, text, now?.text ?? null)
          return { hash: await hash(text) }
        } catch (e) {
          if (!(e instanceof Stale) || i > 4) throw e
        }
      }
    })
  }

  /** `inside` e dosarul. Fără el, notița stă liberă. */
  create(name: string, kind: Kind, text?: string, inside = ''): Promise<{ path: string }> {
    return this.locked(async () => {
      const bad = nameProblem(name)
      if (bad) throw new VaultError(400, bad)
      const clean = name.normalize('NFC').trim()
      const rel = `${inside ? this.dir(inside) : FOLDERS[kind]}/${clean}${EXT[kind]}`
      const taken = async () => (await this.list()).find((i) => i.kind === kind && i.name.toLowerCase() === clean.toLowerCase())
      const same = await taken()
      if (same) throw new VaultError(409, t('Există deja ceva cu numele ăsta.', 'Something with this name already exists.'), { path: same.path })
      try {
        await this.disk.write(this.doc(rel), text ?? (kind === 'board' ? EMPTY_BOARD : ''), null)
      } catch (e) {
        if (e instanceof Stale) throw new VaultError(409, t('Există deja ceva cu numele ăsta.', 'Something with this name already exists.'), { path: (await taken())?.path ?? rel })
        throw e
      }
      return { path: rel }
    })
  }

  /** Calea unei intrări din calendar. */
  private entry(rel: string) {
    const path = this.doc(rel)
    if (!path.startsWith(FOLDERS.calendar + '/') || kindOf(path) !== 'note') throw new VaultError(400, t('Nu e o intrare din calendar.', 'Not a calendar entry.'))
    return path
  }
  private front(fields: Fields) {
    try { return frontFields(fields) } catch (e) { throw new VaultError(400, (e as Error).message) }
  }

  /** O intrare nouă în calendar: o notiță în `Calendar/`, cu tot ce știm în antet. */
  addEntry(name: string, fields: Fields): Promise<{ path: string }> {
    return this.locked(async () => {
      const bad = nameProblem(name)
      if (bad) throw new VaultError(400, bad)
      const front: Record<string, unknown> = { kind: 'event', day: null, repeat: null, logo: null, amount: null, currency: null, until: null, tags: null }
      for (const [k, v] of Object.entries(this.front(fields))) if (v !== null) front[k] = v
      const day = front.day as string | null
      if (!day) throw new VaultError(400, t('Alege ziua.', 'Pick the day.'))
      if (front.until && String(front.until) < day) throw new VaultError(400, t('Data de oprire e înaintea primei zile.', 'The end date is before the first day.'))
      // Bifele se urmăresc din luna asta: un abonament pus cu un an în urmă nu vine cu unsprezece restanțe.
      const month = today().slice(0, 7)
      if ((front.kind === 'subscription' || front.kind === 'payment') && day < month) front.since = `${month}-01`
      // Numele sunt unice în tot folderul: „Ana” poate fi deja o notiță, atunci ziua ei primește felul în nume.
      const clean = name.normalize('NFC').trim()
      const taken = new Set((await this.list()).filter((i) => i.kind === 'note').map((i) => i.name.toLowerCase()))
      const kind = kindLabel(front.kind as Parameters<typeof kindLabel>[0]).toLowerCase()
      let to = clean
      for (let i = 1; taken.has(to.toLowerCase()); i++) to = `${clean} (${kind}${i > 1 ? ' ' + i : ''})`
      const path = `${FOLDERS.calendar}/${to}${EXT.note}`
      try { await this.disk.write(this.doc(path), entryNote(front), null) } catch (e) {
        if (e instanceof Stale) throw new VaultError(409, t('Există deja ceva cu numele ăsta.', 'Something with this name already exists.'), { path })
        throw e
      }
      return { path }
    })
  }

  private async rewrite(path: string, change: (now: string) => Record<string, unknown>) {
    if ((await this.disk.read(path)) === null) throw new VaultError(404, t('Fișierul nu există.', 'The file does not exist.'))
    let broken = false
    await this.edit(path, (now) => {
      const next = now === null ? null : setFields(now, change(now))
      broken = now !== null && next === null
      return next
    })
    if (broken) throw new VaultError(409, t('Antetul notiței e scris greșit. Deschide notița și repară-l.', 'The front matter of this note is broken. Open the note and fix it.'))
  }

  /** Schimbă doar câmpurile date; ce e scris de mână în rest rămâne. */
  editEntry(rel: string, fields: Fields): Promise<{ path: string }> {
    return this.locked(async () => {
      const path = this.entry(rel)
      const change = this.front(fields)
      if (change.day === null) throw new VaultError(400, t('Alege ziua.', 'Pick the day.'))
      await this.rewrite(path, () => change)
      return { path }
    })
  }

  /** Bifează sau debifează o plată dintr-o zi anume. */
  tick(rel: string, day: string, paid: boolean): Promise<{ paid: boolean }> {
    return this.locked(async () => {
      const path = this.entry(rel)
      await this.rewrite(path, (now) => {
        const front = frontOf(now)
        const entry = readEntry(front)
        if (!payable(entry)) throw new VaultError(400, t('Se bifează doar abonamentele și plățile.', 'Only subscriptions and payments can be checked off.'))
        if (!occurrences(entry, day, day).length) throw new VaultError(400, t('În ziua asta nu cade nimic.', 'Nothing falls on that day.'))
        // Lista din fișier, nu cea citită: un rând scris greșit de mână nu se pierde.
        const was = field(front, 'paid')
        const old: unknown[] = was === undefined || was === null ? [] : Array.isArray(was) ? was : [was]
        const next = old.filter((d) => d !== day)
        if (paid) next.push(day)
        return { paid: next.length ? next.sort((a, b) => String(a).localeCompare(String(b))) : null }
      })
      return { paid }
    })
  }

  /** Redenumește și repară legăturile din toate celelalte fișiere. `left` sunt cele în care nu s-a putut scrie. */
  rename(rel: string, name: string): Promise<{ path: string; changed: number; left?: string[] }> {
    return this.locked(async () => {
      const bad = nameProblem(name)
      if (bad) throw new VaultError(400, bad)
      const clean = name.normalize('NFC').trim()
      const from = this.doc(rel)
      if (from.startsWith(FOLDERS.source + '/')) throw new VaultError(400, t('O sursă păstrează numele documentului.', 'A source keeps the name of its document.'))
      const kind = kindOf(from)!
      const next = (from.includes('/') ? from.slice(0, from.lastIndexOf('/') + 1) : '') + clean + EXT[kind]
      if (next === from) return { path: from, changed: 0 }
      if ((await this.disk.read(from)) === null) throw new VaultError(404, t('Fișierul nu există.', 'The file doesn’t exist.'))
      const items = await this.list()
      const taken = items.find((i) => i.kind === kind && i.path !== from && i.name.toLowerCase() === clean.toLowerCase())
      // Un nume ca „CLAUDE” la rădăcină ar face notița nevăzută.
      if (hidden(next)) throw new VaultError(400, t('Numele ăsta e folosit pentru instrucțiunile asistenților. Alege altul.', 'That name is used for assistant instructions. Pick another one.'))
      // Pe multe discuri, „plan” și „Plan” sunt același fișier: atunci se schimbă doar literele.
      if (taken || (next.toLowerCase() !== from.toLowerCase() && (await this.disk.has(next)))) throw new VaultError(409, t('Există deja ceva cu numele ăsta.', 'Something with this name already exists.'), { path: taken?.path ?? next })

      const resolve = resolver(items)
      const me = items.find((i) => i.path === from)
      const byName = (t: string) => resolve(t)?.path === from && !me?.aliases.some((a) => a.toLowerCase() === t.split('#')[0].trim().toLowerCase())
      await this.disk.move(from, this.doc(next))
      let changed = 0
      // Fișierul s-a mutat deja: unul în care nu se poate scrie nu are voie să lase restul legăturilor vechi.
      const left: string[] = []
      const fix = async (path: string, change: (t: string) => string) => {
        try { return await this.edit(path, (t) => t && change(t)) } catch (e) { left.push(path); return false }
      }
      await fix(next, (t) => retarget(kind === 'note' ? retitle(t, nameOf(from), clean) : t, byName, clean))
      for (const it of backlinks(items, from, resolve)) if (it.path !== from && (await fix(it.path, (t) => retarget(t, byName, clean)))) changed++
      return { path: next, changed, ...(left.length && { left }) }
    })
  }

  /** Mutăm în .trash, nu ștergem. Folderul se păstrează doar când nu se poate ghici din nume. */
  private async bury(rel: string) {
    const from = this.doc(rel)
    const ext = EXT[kindOf(from)!]
    const stem = (homeOf(base(from)) === from ? base(from) : from).slice(0, -ext.length)
    let to = BIN + stem + ext
    // Și originalul trebuie să aibă locul liber: unul rămas fără text nu se calcă.
    for (let i = 2; await this.busy(to); i++) to = `${BIN}${stem} ${i}${ext}`
    await this.disk.move(from, to)
    await this.follow(from, to)
    return to
  }
  private async busy(path: string) { return (await this.disk.has(path)) || (await this.disk.has(twin(path))) }
  private async follow(from: string, to: string) {
    if (twin(from) !== from && (await this.disk.has(twin(from)))) await this.disk.move(twin(from), twin(to))
  }
  trash(rel: string): Promise<{ trashed: string }> {
    return this.locked(async () => ({ trashed: await this.bury(rel) }))
  }

  /** Dosarele, și cele goale. */
  async dirs(): Promise<string[]> {
    await this.ready()
    return (await this.disk.folders()).map((d) => d.normalize('NFC')).filter((d) => isDir(d) && !hidden(d))
  }
  private async known(rel: string) {
    const dir = this.dir(rel)
    if (!(await this.dirs()).includes(dir)) throw new VaultError(404, t('Dosarul nu mai există.', 'The folder no longer exists.'))
    return dir
  }
  private async free(path: string, but?: string) {
    const same = (await this.dirs()).find((d) => d !== but && d.toLowerCase() === path.toLowerCase())
    if (same) throw new VaultError(409, t('Există deja un dosar cu numele ăsta.', 'A folder with this name already exists.'), { path: same })
  }

  addDir(name: string, inside = ''): Promise<{ path: string }> {
    return this.locked(async () => {
      const bad = nameProblem(name)
      if (bad) throw new VaultError(400, bad)
      const path = this.dir(`${inside ? await this.known(inside) : FOLDERS.note}/${name.normalize('NFC').trim()}`)
      await this.free(path)
      await this.disk.addFolder(path)
      return { path }
    })
  }

  /** Legăturile merg după nume, nu după loc, deci o mutare nu are ce strica în alte fișiere. */
  private async shift(from: string, to: string) {
    if (to === from) return { path: from }
    if (inDir(to, from)) throw new VaultError(400, t('Un dosar nu poate intra în el însuși.', 'A folder can’t go inside itself.'))
    await this.free(to, from)
    await this.disk.moveFolder(from, to)
    return { path: to }
  }
  renameDir(rel: string, name: string): Promise<{ path: string }> {
    return this.locked(async () => {
      const bad = nameProblem(name)
      if (bad) throw new VaultError(400, bad)
      const from = await this.known(rel)
      return this.shift(from, this.dir(from.slice(0, -dirName(from).length) + name.normalize('NFC').trim()))
    })
  }
  placeDir(rel: string, inside: string): Promise<{ path: string }> {
    return this.locked(async () => {
      const from = await this.known(rel)
      if (dirOf(from) === inside) return { path: from }
      return this.shift(from, this.dir(`${inside ? await this.known(inside) : FOLDERS.note}/${dirName(from)}`))
    })
  }

  /** Mută o notiță sau o planșă într-un dosar, sau la loc liber. */
  place(rel: string, inside: string): Promise<{ path: string }> {
    return this.locked(async () => {
      const from = this.doc(rel)
      if (!movable(from)) throw new VaultError(400, t('Zilele, conversațiile, sursele și calendarul au locul lor.', 'Days, conversations, sources and the calendar have their own place.'))
      if (dirOf(from) === inside) return { path: from }
      const to = this.doc(`${inside ? await this.known(inside) : FOLDERS[kindOf(from)!]}/${base(from)}`)
      if (await this.disk.has(to)) throw new VaultError(409, t('Există deja ceva cu numele ăsta.', 'Something with this name already exists.'), { path: to })
      await this.disk.move(from, to)
      return { path: to }
    })
  }

  /** Notițele și planșele din dosar merg la gunoi. `gone` e fals dacă în el au rămas fișiere de alt fel. */
  dropDir(rel: string): Promise<{ trashed: string[]; gone: boolean }> {
    return this.locked(async () => {
      const dir = await this.known(rel)
      const trashed: string[] = []
      for (const i of await this.list()) if (inDir(i.path, dir)) trashed.push(await this.bury(i.path))
      return { trashed, gone: await this.disk.dropFolder(dir) }
    })
  }

  private binned(rel: string) {
    if (!rel.startsWith(BIN)) throw new VaultError(400, t('Nu e la gunoi.', 'It isn’t in the trash.'))
    return this.doc(rel.slice(BIN.length))
  }

  /** Ce e la gunoi, cele mai noi primele. */
  async bin(): Promise<Binned[]> {
    await this.ready()
    const all = (await this.disk.list(true)).filter((f) => kindOf(f.path)).sort((a, b) => b.mtime - a.mtime)
    return Promise.all(all.map(async ({ path, mtime }) => ({ ...describe(path, (await this.disk.read(path).catch(() => null)) ?? '', mtime) })))
      .then((l) => l.map(({ path, name, kind, mtime, excerpt }) => ({ path, name, kind, mtime, excerpt })))
  }

  /** Pune la loc de unde a fost. Dacă numele s-a ocupat între timp, primește altul. */
  restore(rel: string): Promise<{ path: string }> {
    return this.locked(async () => {
      const rest = this.binned(rel)
      const home = rest.includes('/') ? rest : homeOf(rest)
      const kind = kindOf(rest)!
      const names = new Set((await this.list()).filter((i) => i.kind === kind).map((i) => i.name.toLowerCase()))
      const stem = home.slice(0, -EXT[kind].length)
      let to = stem
      for (let i = 1; names.has(base(to).toLowerCase()) || (await this.busy(to + EXT[kind])); i++) to = `${stem} (${t('restaurată', 'restored')}${i > 1 ? ' ' + i : ''})`
      await this.disk.move(BIN + rest, to + EXT[kind])
      await this.follow(BIN + rest, to + EXT[kind])
      return { path: to + EXT[kind] }
    })
  }

  /** Șterge definitiv din gunoi: un fișier sau tot. */
  purge(rel?: string): Promise<{ gone: number }> {
    return this.locked(async () => {
      const all = rel ? [BIN + this.binned(rel)] : (await this.disk.list(true)).map((f) => f.path)
      for (const p of all) { await this.disk.remove(p); if (twin(p) !== p) await this.disk.remove(twin(p)) }
      return { gone: all.filter((p) => kindOf(p)).length }
    })
  }

  /** Bifează o sarcină direct în fișierul ei. */
  check(rel: string, todo: Todo, done: boolean): Promise<{ done: boolean }> {
    return this.locked(async () => {
      let lost = false
      await this.edit(this.doc(rel), (now) => { const next = now === null ? null : check(now, todo, done); lost = next === null; return next })
      if (lost) throw new VaultError(409, t('Rândul s-a schimbat între timp. Deschide notița.', 'The line changed in the meantime. Open the note.'))
      return { done }
    })
  }

  pin(rel: string, on: boolean): Promise<{ pinned: boolean }> {
    return this.locked(async () => {
      const path = this.doc(rel)
      if (kindOf(path) !== 'note') throw new VaultError(400, t('Se pot fixa doar notițe.', 'Only notes can be pinned.'))
      if ((await this.disk.read(path)) === null) throw new VaultError(404, t('Fișierul nu există.', 'The file doesn’t exist.'))
      await this.edit(path, (now) => now === null ? null : setFront(setFront(now, WAS.pinned, null), 'pinned', on ? 'true' : null))
      return { pinned: on }
    })
  }

  /** Adaugă la sfârșitul unei notițe, după un rând gol. */
  append(rel: string, text: string): Promise<{ path: string }> {
    return this.locked(async () => {
      const path = this.doc(rel)
      if (kindOf(path) !== 'note') throw new VaultError(400, t('Se poate adăuga text doar la notițe.', 'Text can only be added to notes.'))
      if (!text.trim()) throw new VaultError(400, t('Nu ai scris nimic.', 'You haven’t written anything.'))
      if ((await this.disk.read(path)) === null) throw new VaultError(404, t('Fișierul nu există.', 'The file doesn’t exist.'))
      await this.edit(path, (now) => now === null ? null : `${now.trimEnd()}${now.trim() ? '\n\n' : ''}${text.trim()}\n`)
      return { path }
    })
  }

  capture(day: string, text: string): Promise<{ path: string }> {
    return this.locked(async () => {
      if (!isDay(day)) throw new VaultError(400, t('Zi greșită.', 'Wrong date.'))
      const line = text.trim().replace(/\r?\n/g, '\n  ')
      if (!line) throw new VaultError(400, t('Nu ai scris nimic.', 'You haven’t written anything.'))
      const path = this.doc(`${FOLDERS.day}/${day}.md`)
      await this.edit(path, (now) => {
        const old = now?.trimEnd() ?? ''
        const list = /(^|\n)[-*] [^\n]*(\n {2}[^\n]*)*$/.test(old)
        return `${old}${old ? (list ? '\n' : '\n\n') : ''}- ${line}\n`
      })
      return { path }
    })
  }

  /**
   * Păstrează o conversație adusă din altă parte. A doua oară o aduce la zi, nu o dublează.
   * Dacă omul a scris între timp în ea, rămâne cum a lăsat-o el.
   */
  keep(c: Conversation): Promise<{ path: string; did: 'nouă' | 'adusă la zi' | 'neschimbată' | 'păstrată cum ai lăsat-o'; secrets: number }> {
    return this.locked(async () => {
      const { name, text, secrets } = talkNote(c)
      const items = await this.list()
      const same = items.find((i) => i.talk?.id === c.id && i.talk.source === c.source)
      const print = async (t: string) => hash(t.replace(PRINT, ''))
      const full = setFront(text, 'fingerprint', await print(text))
      if (same) {
        const now = (await this.disk.read(same.path)) ?? ''
        // Limba schimbată între timp nu e o noutate, deci titlurile „Eu” și „Me” sunt totuna.
        const flat = (s: string) => s.replace(PRINT, '').replace(/^(sursa|proiect|de_la|pana_la):/gm, (_, k) => Object.keys(WAS).find((n) => WAS[n] === k) + ':').replace(/^## Me$/gm, '## Eu')
        if (flat(now) === flat(full)) return { path: same.path, did: 'neschimbată', secrets }
        if (now.match(PRINT)?.[1] !== (await print(now))) return { path: same.path, did: 'păstrată cum ai lăsat-o', secrets }
        await this.disk.write(same.path, full, now)
        return { path: same.path, did: 'adusă la zi', secrets }
      }
      const names = new Set(items.filter((i) => i.kind === 'note').map((i) => i.name.toLowerCase()))
      let to = name
      for (let i = 2; names.has(to.toLowerCase()); i++) to = `${name} ${i}`
      const path = `${FOLDERS.talk}/${to}${EXT.note}`
      await this.disk.write(this.doc(path), full, null)
      return { path, did: 'nouă', secrets }
    })
  }

  /** Pune un document printre surse: textul lui ca notiță, iar originalul alături. Același document nu vine de două ori. */
  addSource(name: string, text: string, opts: { pages?: number; original?: Uint8Array; day: string }): Promise<{ path: string; same: boolean }> {
    return this.locked(async () => {
      const file = fit(base(name.replace(/\\/g, '/')))
      // `Notes.md` ar fi, ca nume, totuna cu notița „Notes”. Celelalte își păstrează terminația: „Contract.pdf”.
      const [, stem, ext] = file.match(/^(.*?)(\.[a-z0-9]{1,8})?$/i)!
      const say = (n: number) => { const i = n > 1 ? ` ${n}` : ''; return /^\.(md|markdown)$/i.test(ext ?? '') ? `${stem} (${word('source')})${i}` : `${stem}${i}${ext ?? ''}` }
      const full = `---\ndocument: ${JSON.stringify(file)}\nadded: ${opts.day}\n${opts.pages ? `pages: ${opts.pages}\n` : ''}---\n\n${text.trim()}\n`
      const names = new Map((await this.list()).filter((i) => i.kind === 'note').map((i) => [i.name.toLowerCase(), i]))
      // Titlurile de pagină pe care le punem noi sunt în limba de atunci: același document rămâne același și după ce se schimbă limba.
      const same = (s: string) => s.trim().replace(new RegExp(`^(#{2,3}) ${words('page')}$`, 'gm'), (all, head: string) => `${head} ${all.match(/\d+/)}`).replace(new RegExp(`^${words('empty')}$`, 'gm'), '').replace(new RegExp(`^## ${words('footnotes')}$`, 'gm'), '##')
      for (let n = 1; ; n++) {
        const to = say(n)
        const bad = nameProblem(to)
        if (bad) throw new VaultError(400, bad)
        const old = names.get(to.toLowerCase())
        if (old?.source && same(splitDoc((await this.disk.read(old.path)) ?? '', old.name).body) === same(text)) return { path: old.path, same: true }
        const path = `${FOLDERS.source}/${to}${EXT.note}`
        if (old || (await this.disk.has(path)) || (await this.disk.has(twin(path)))) continue
        if (opts.original) await this.disk.write(twin(path), opts.original)
        try { await this.disk.write(this.doc(path), full, null) } catch (e) {
          if (opts.original) await this.disk.remove(twin(path)).catch(() => {})
          throw e
        }
        return { path, same: false }
      }
    })
  }
  /** Documentul, așa cum l-a adus omul. */
  async original(rel: string) {
    const path = this.doc(rel)
    if (twin(path) === path) throw new VaultError(400, t('Nu e o sursă.', 'Not a source.'))
    const bytes = await this.disk.bytes(twin(path))
    if (!bytes) throw new VaultError(404, t('Originalul nu mai e aici.', 'The original is no longer here.'))
    return { bytes, name: describe(path, (await this.disk.read(path)) ?? '', 0).source!.file }
  }

  async everything() { await this.ready(); return this.disk.everything() }

  /** Aduce fișiere din altă aplicație. Nimic existent nu se schimbă: la nume ocupat, varianta adusă primește alt nume. */
  async bring(files: Given[]): Promise<Brought> {
    const { docs, papers, images, talks, skipped } = plan(await unpack(files).catch((e) => { throw e instanceof Unreadable ? new VaultError(400, e.message) : e }))
    const out: Brought = { notes: 0, boards: 0, images: 0, talks: 0, same: 0, secrets: 0, skipped, renamed: [] }
    const moved = new Map<string, string>()
    // Un fișier care nu merge (nume prea lung, de exemplu) se numără la sărite, iar restul vin.
    const skip = (e: unknown) => { if (!(e instanceof VaultError || e instanceof Stale)) console.error(e); out.skipped++ }
    for (const i of images) {
      try { moved.set(i.ref, (await this.upload(i.name, i.data)).path); out.images++ } catch (e) { skip(e) }
    }
    const have = new Map((await this.list()).map((i) => [i.kind + key(i.name), i.path]))
    for (const d of docs) {
      const text = d.kind === 'note' ? relink(d.text, moved) : d.text
      if (d.kind === 'board' && !isBoard(text)) { out.skipped++; continue }
      const day = d.kind === 'note' && /^\d{4}-\d{2}-\d{2}$/.test(d.name)
      const old = have.get(d.kind + key(d.name))
      if (old && (await this.disk.read(old)) === text) { out.same++; continue }
      let name = d.name
      for (let i = 1; have.has(d.kind + key(name)); i++) name = `${d.name} (import${i > 1 ? ' ' + i : ''})`
      const path = `${d.apart ?? (day && name === d.name ? FOLDERS.day : FOLDERS[d.kind])}/${name}${EXT[d.kind]}`
      try { await this.locked(() => this.disk.write(this.doc(path), text, null)) } catch (e) { skip(e); continue }
      have.set(d.kind + key(name), path)
      if (name !== d.name) out.renamed.push(name)
      if (d.kind === 'note') out.notes++; else out.boards++
    }
    for (const p of papers) {
      const to = originals() + p.name
      try { if (/[\\\u0000]/.test(p.name) || (await this.disk.has(to))) out.same++; else await this.locked(() => this.disk.write(to, p.data)) } catch (e) { skip(e) }
    }
    for (const t of talks) {
      try {
        const { did, secrets } = await this.keep(t)
        if (did === 'nouă' || did === 'adusă la zi') out.talks++; else out.same++
        out.secrets += secrets
      } catch (e) { skip(e) }
    }
    return out
  }

  async search(query: string, max = 20) {
    const words = plain(query).split(/\s+/).filter(Boolean)
    if (!words.length) return []
    const hits: { path: string; name: string; kind: Kind; snippet: string; score: number }[] = []
    await this.list()
    for (const [path, known] of this.seen) {
      const it = known.item
      if (!known.words) {
        const raw = await this.disk.read(path)
        if (raw === null) continue
        const text = it.kind === 'note' ? splitDoc(raw, it.name).body : readable(it.path, raw)
        known.words = { text, low: plain(text) }
      }
      const { text, low } = known.words
      const name = plain(it.name)
      if (!words.every((w) => low.includes(w) || name.includes(w))) continue
      const at = words.map((w) => low.indexOf(w)).filter((i) => i >= 0).sort((a, b) => a - b)[0] ?? 0
      // `plain` scurtează textul descompus, deci poziția e aproximativă; tăiem larg și curat.
      const snippet = around(text, at)
      const score = words.reduce((s, w) => s + (name.includes(w) ? 10 : 0) + Math.min(5, low.split(w).length - 1), 0)
      hits.push({ path: it.path, name: it.name, kind: it.kind, snippet, score })
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, max)
  }

  upload(name: string, bytes: Uint8Array): Promise<{ path: string }> {
    return this.locked(async () => {
      const ext = extOf(name)
      if (!IMAGES[ext]) throw new VaultError(415, t('Poți adăuga doar imagini PNG, JPG, GIF, WebP sau AVIF.', 'You can only add PNG, JPG, GIF, WebP, or AVIF images.'))
      const stem = clip(base(name).slice(0, -ext.length).normalize('NFC').replace(/[^\p{L}\p{M}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, ''), 60) || t('imagine', 'image')
      const path = this.safe(`${FOLDERS.file}/${stem}-${(await hash(bytes)).slice(0, 8)}${ext}`, Object.keys(IMAGES))
      await this.disk.write(path, bytes)
      return { path }
    })
  }

  async image(rel: string) {
    const path = this.safe(rel, Object.keys(IMAGES))
    const bytes = await this.disk.bytes(path)
    if (!bytes) throw new VaultError(404, t('Imaginea nu există.', 'The image doesn’t exist.'))
    return { bytes, type: IMAGES[extOf(path)] }
  }
}

/** Prima notiță. `where` e propoziția despre locul în care stau notițele. */
export const welcome = (where: string) => t('Aici scrii orice: idei, rețete, planuri, ce înveți.\n\n- Scrie `/` ca să adaugi un titlu, o listă, un tabel sau o planșă.\n- Scrie `[[` ca să legi notița de alta. Dacă nu există, se creează când dai click pe ea.\n- Apasă **Cmd+K** (pe Windows, **Ctrl+K**) ca să cauți orice.\n- Apasă **Cmd+J** (sau **Ctrl+J**) ca să notezi repede ceva în ziua de azi.\n\n{where}\n', 'Write anything here: ideas, recipes, plans, things you are learning.\n\n- Type `/` to add a heading, a list, a table or a board.\n- Type `[[` to link this note to another one. If it doesn’t exist, it is created when you click it.\n- Press **Cmd+K** (**Ctrl+K** on Windows) to search for anything.\n- Press **Cmd+J** (or **Ctrl+J**) to jot something down on today’s page.\n\n{where}\n', { where })
export const first = () => {
  // O traducere cu semne pe care un fișier nu le poate avea lasă numele englezesc.
  const name = t('Primii pași', 'First steps')
  return `${FOLDERS.note}/${nameProblem(name) ? 'First steps' : name}.md`
}
