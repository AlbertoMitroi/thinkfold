import type { Doc } from '../core/doc'

export type SaveState = 'saved' | 'dirty' | 'saving' | 'offline' | 'conflict'

export interface SessionIO {
  write(path: string, text: string, base: string | null, last?: boolean): Promise<{ hash: string }>
  draft: { get(path: string): string | null; set(path: string, v: string): void; drop(path: string): void }
}

/**
 * Salvarea unui fișier deschis. Textul nesalvat stă și în ciornă, ca să nu se piardă
 * dacă serverul e oprit sau fereastra se închide. Dacă fișierul s-a schimbat între timp, întreabă.
 */
export class DocSession {
  state: SaveState = 'saved'
  /** Ce e pe disc acum, când există un conflict. */
  other: Doc | null = null
  private pending: string | null = null
  private timer: ReturnType<typeof setTimeout> | undefined
  private running: Promise<void> | null = null
  private closed = false
  /** Ultimul text cunoscut, salvat sau nu. */
  private current = ''

  constructor(readonly path: string, public base: string | null, private io: SessionIO, private changed: () => void, private wait = 450) {}

  /** Deschide fișierul și recuperează o ciornă rămasă de data trecută. */
  static open(path: string, disk: Doc | null, io: SessionIO, changed: () => void, wait?: number) {
    const s = new DocSession(path, disk?.hash ?? null, io, changed, wait)
    let text = disk?.text ?? ''
    try {
      const d = JSON.parse(io.draft.get(path) ?? 'null') as { text: string; base: string | null } | null
      if (d && d.text !== text) {
        text = d.text
        s.pending = d.text
        if (d.base === s.base) s.later()
        else { s.other = disk; s.state = 'conflict' }
      } else if (d) io.draft.drop(path)
    } catch { io.draft.drop(path) }
    s.current = text
    return { session: s, text }
  }

  private move(state: SaveState) {
    if (this.state === state) return
    this.state = state
    this.changed()
  }
  private later(ms = this.wait) {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => void this.flush(), ms)
    if (this.state !== 'offline') this.move('dirty')
  }

  get text() { return this.pending }

  set(text: string) {
    if (this.closed) return
    this.pending = this.current = text
    this.io.draft.set(this.path, JSON.stringify({ text, base: this.base }))
    if (this.state !== 'conflict') this.later()
  }

  flush(last = false): Promise<void> {
    clearTimeout(this.timer)
    return (this.running ??= this.run(last).finally(() => { this.running = null }))
  }

  private async run(last: boolean) {
    while (this.pending !== null && this.state !== 'conflict') {
      const text = this.pending
      this.pending = null
      if (this.state !== 'offline') this.move('saving')
      try {
        this.base = (await this.io.write(this.path, text, this.base, last)).hash
        if (this.pending === null) {
          this.io.draft.drop(this.path)
          this.move('saved')
        } else this.io.draft.set(this.path, JSON.stringify({ text: this.pending, base: this.base }))
      } catch (e) {
        this.pending ??= text
        const err = e as { status?: number; data?: { current?: Doc | null } }
        if (err.status === 409) {
          this.other = err.data?.current ?? null
          this.move('conflict')
        } else {
          this.move('offline')
          if (!this.closed) this.timer = setTimeout(() => void this.flush(), 3000)
          return
        }
      }
    }
  }

  /** Compară cu discul după o schimbare din afară. „take” înseamnă: încarcă varianta de pe disc. */
  async remote(read: () => Promise<Doc | null>): Promise<'same' | 'take' | 'conflict'> {
    if (this.closed) return 'same'
    if (this.state === 'conflict') return 'conflict'
    await this.running
    const base = this.base
    const disk = await read()
    if (this.closed || this.running || this.base !== base || (disk?.hash ?? null) === this.base) return 'same'
    if (this.pending === null && disk) return 'take'
    this.other = disk
    this.pending ??= this.current
    this.move('conflict')
    return 'conflict'
  }

  /** Rezolvă conflictul în favoarea textului din editor. */
  async keepMine() {
    this.base = this.other?.hash ?? null
    this.other = null
    this.state = 'dirty'
    await this.flush()
  }

  /** Renunță la ce era în așteptare; cine cheamă s-a ocupat deja de text. */
  drop() {
    clearTimeout(this.timer)
    this.pending = null
    this.io.draft.drop(this.path)
    this.closed = true
  }

  async close() {
    await this.flush(true)
    this.closed = true
    clearTimeout(this.timer)
  }
}
