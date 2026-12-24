import { spawnSync } from 'node:child_process'
import { existsSync, realpathSync } from 'node:fs'
import path from 'node:path'

const WIN = process.platform === 'win32'
/** Unde e un program, căutat ca în terminal. */
export function which(name: string, extra: string[] = []): string | null {
  const exts = WIN ? (process.env.PATHEXT || '.EXE;.CMD;.BAT').split(';') : ['']
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) for (const e of exts) {
    const f = path.join(/*turbopackIgnore: true*/ dir, name + e.toLowerCase())
    if (dir && existsSync(/*turbopackIgnore: true*/ f)) return f
  }
  return extra.find((f) => existsSync(/*turbopackIgnore: true*/ f)) ?? null
}
export interface Ran { ok: boolean; code: number | null; out: string; err: string }
export function run(file: string, args: string[], timeout = 30_000): Ran {
  // Pe Windows, `claude` sau `code` sunt scripturi .cmd: pornesc doar prin cmd.exe, cu ghilimele puse de noi.
  const script = WIN && /\.(cmd|bat)$/i.test(file)
  const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`
  const r = script ? spawnSync([q(file), ...args.map(q)].join(' '), { shell: true, encoding: 'utf8', timeout, windowsHide: true }) : spawnSync(file, args, { encoding: 'utf8', timeout, windowsHide: true })
  return { ok: r.status === 0, code: r.status, out: r.stdout ?? '', err: (r.stderr || r.error?.message) ?? '' }
}
/** Calea lui `node` care rămâne bună și după o actualizare: Homebrew, de exemplu, își mută versiunile. */
export function node() {
  const real = process.execPath
  const seen = which('node')
  try { if (seen && realpathSync(/*turbopackIgnore: true*/ seen) === realpathSync(/*turbopackIgnore: true*/ real)) return seen } catch {}
  return real
}
/** Cum se cheamă Thinkfold din alt program. Calea întreagă, fiindcă aplicațiile cu ferestre nu au PATH-ul din terminal. */
export const me = (...args: string[]) => [node(), process.env.THINKFOLD_CLI || path.join(/*turbopackIgnore: true*/ process.cwd(), 'dist', 'thinkfold.mjs'), ...args]
/** Un text de setări care pornește un Thinkfold ce nu mai e pe disc. */
export const lost = (text: string) => { const f = text.match(/(?:[A-Za-z]:)?[\\/][^"'<>\n]*?thinkfold\.mjs/)?.[0].replaceAll('\\\\', '\\'); return !!f && !existsSync(/*turbopackIgnore: true*/ f) }
