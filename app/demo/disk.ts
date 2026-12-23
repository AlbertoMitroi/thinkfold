// Folderul de notițe, ținut în memorie. Regulile rămân cele din `core/vault.ts`.
import { type Disk, IMAGES, Stale, Vault, VaultError, extOf } from '../src/core/vault'
import { kindOf } from '../src/core/doc'
import { originals } from '../src/core/names'
import { t } from '../src/core/lang'

interface File { data: string | Uint8Array; mtime: number }
export interface Snapshot { files: [string, string | { b: string }, number][]; dirs: string[] }

const b64 = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s) }
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
const hidden = (p: string) => p.split('/').some((x) => x.startsWith('.'))

export class Memory implements Disk {
  readonly root: string
  private files = new Map<string, File>()
  private dirs = new Set<string>()
  private turn = 0
  private stamps = new WeakMap<File, number>()
  /** Se cheamă după orice schimbare. */
  changed = () => {}

  constructor(root: string) { this.root = root }

  private parents(path: string) {
    const parts = path.split('/')
    for (let i = 1; i < parts.length; i++) this.dirs.add(parts.slice(0, i).join('/'))
  }
  put(path: string, data: string | Uint8Array, mtime = Date.now()) {
    this.parents(path)
    this.files.set(path, { data, mtime })
  }

  snapshot(): Snapshot {
    return { files: [...this.files].map(([p, f]) => [p, typeof f.data === 'string' ? f.data : { b: b64(f.data) }, f.mtime]), dirs: [...this.dirs] }
  }
  restore(s: Snapshot) {
    this.files = new Map(s.files.map(([p, d, mtime]) => [p, { data: typeof d === 'string' ? d : unb64(d.b), mtime }]))
    this.dirs = new Set(s.dirs)
  }

  async ready() {}
  async list(bin = false) {
    return [...this.files].flatMap(([path, f]) => {
      if (bin ? !path.startsWith('.trash/') : hidden(path)) return []
      // Ca la un disc adevărat, ștampila se schimbă la fiecare scriere, chiar în aceeași milisecundă.
      if (!this.stamps.has(f)) this.stamps.set(f, ++this.turn)
      return [{ path, stamp: String(this.stamps.get(f)), mtime: f.mtime }]
    })
  }
  peek(path: string) { return this.files.get(path)?.data }
  async read(path: string) { const d = this.peek(path); return d === undefined ? null : typeof d === 'string' ? d : new TextDecoder().decode(d) }
  async bytes(path: string) { const d = this.peek(path); return d === undefined ? null : typeof d === 'string' ? new TextEncoder().encode(d) : d }
  async has(path: string) { return this.files.has(path) || this.dirs.has(path) }
  async write(path: string, data: string | Uint8Array, over?: string | null) {
    if (over !== undefined && (await this.read(path)) !== over) throw new Stale()
    this.put(path, data)
    this.changed()
  }
  async move(from: string, to: string) {
    const f = this.files.get(from)
    if (!f) throw new VaultError(404, t('Fișierul nu există.', 'The file does not exist.'))
    this.files.delete(from)
    this.parents(to)
    this.files.set(to, { ...f })
    this.changed()
  }
  async folders() { return [...this.dirs].filter((d) => !hidden(d)) }
  async addFolder(path: string) { this.parents(path); this.dirs.add(path); this.changed() }
  async moveFolder(from: string, to: string) {
    const under = (p: string) => p === from || p.startsWith(from + '/')
    for (const [p, f] of [...this.files]) if (under(p)) { this.files.delete(p); this.put(to + p.slice(from.length), f.data, f.mtime) }
    for (const d of [...this.dirs]) if (under(d)) { this.dirs.delete(d); this.dirs.add(to + d.slice(from.length)) }
    this.parents(to)
    this.dirs.add(to)
    this.changed()
  }
  async dropFolder(path: string) {
    if ([...this.files.keys()].some((p) => p.startsWith(path + '/'))) return false
    for (const d of [...this.dirs]) if (d === path || d.startsWith(path + '/')) this.dirs.delete(d)
    this.changed()
    return true
  }
  async remove(path: string) {
    if (!path.startsWith('.trash/')) throw new VaultError(400, t('Nu e la gunoi.', 'It isn’t in the trash.'))
    this.files.delete(path)
    this.changed()
  }
  async everything() {
    const all = [...(await this.list()), ...(await this.list(true))].filter((f) => IMAGES[extOf(f.path)] || kindOf(f.path) || f.path.replace('.trash/', '').startsWith(originals()))
    return Promise.all(all.map(async (f) => ({ path: f.path, mtime: f.mtime, data: (await this.bytes(f.path))! })))
  }
}

export const open = (disk: Memory) => new Vault(disk)
