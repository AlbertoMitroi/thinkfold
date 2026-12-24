import { execFile } from 'node:child_process'
import { existsSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import pkg from '../../package.json'
import { lang, t } from '../core/lang'
import { VaultError } from '../core/vault'
import { at, load, policy, save } from './config'
import { which } from './run'

/**
 * Actualizarea, văzută și din terminal, și din aplicație. Vorbește doar cu npm, cel al omului sau al firmei lui, și doar când i se cere.
 * Cât lucrează, `thinkfold update` scrie aici unde a ajuns, iar pagina citește de aici după ce repornește serverul.
 */
export type Step = 'look' | 'download' | 'install' | 'settle'
export interface State {
  step?: Step
  /** De la ce versiune, la care. `seen`: omul a văzut ce e nou. */
  from?: string; to?: string; seen?: boolean
  error?: string
  /** Versiunea e pusă, dar ceva din jurul ei nu a mers. */
  wrong?: string[]
  latest?: { version: string; news: string[] }
  checked?: number
}
export const state = (): State => { try { return JSON.parse(load('update.json') ?? '{}') as State } catch { return {} } }
export const note = (change: Partial<State>) => save('update.json', JSON.stringify({ ...state(), ...change }, null, 2) + '\n')

const alive = (pid: number) => { try { process.kill(pid, 0); return true } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM' } }
const lock = () => at('update.lock')
/** Cine lucrează acum la actualizare, dacă lucrează cineva. Un proces mort sau uitat de o oră nu mai ține locul. */
export function worker(): number | null {
  try {
    const pid = Number(readFileSync(lock(), 'utf8'))
    return pid && alive(pid) && Date.now() - statSync(lock()).mtimeMs < 60 * 60_000 ? pid : null
  } catch { return null }
}
/** Ia locul, sau spune că e luat. `thinkfold settle`, chemat de `update`, lucrează sub locul lui. */
export function hold(): (() => void) | null {
  const who = worker()
  if (who === process.ppid || who === process.pid) return () => {}
  if (who) return null
  rmSync(lock(), { force: true })
  try { writeFileSync(lock(), String(process.pid), { flag: 'wx', mode: 0o600 }) } catch { return null }
  return () => rmSync(lock(), { force: true })
}

export const newer = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true }) > 0

/** Unde l-a pus npm. Pentru pnpm, bun sau altul, omul folosește programul lui. */
export function place(cli: string | undefined, win = process.platform === 'win32'): { npm: string; prefix: string } {
  if (policy().updates === false) throw new VaultError(403, t('Actualizările le face firma ta.', 'Your company handles updates.'))
  const prefix = cli?.replaceAll('\\', '/').match(win ? /^(.+)\/node_modules\/thinkfold\/cli\// : /^(.+)\/lib\/node_modules\/thinkfold\/cli\//)?.[1]
  // Pe Windows, npm nu are un folder `lib` după care să fie recunoscut, dar își pune comanda chiar lângă `node_modules`. pnpm, bun sau un proiect nu fac asta.
  if (!prefix || prefix.includes('/node_modules') || (win && !existsSync(path.join(/*turbopackIgnore: true*/ prefix, 'thinkfold.cmd')))) throw new VaultError(409, t('Thinkfold nu a fost instalat cu `npm install -g`. Actualizează-l cu programul cu care l-ai pus.', 'Thinkfold was not installed with `npm install -g`. Update it with the tool you installed it with.'))
  // Pornit de sistem, PATH-ul poate fi scurt: npm stă de obicei lângă node.
  const npm = which('npm', [path.join(/*turbopackIgnore: true*/ path.dirname(process.execPath), win ? 'npm.cmd' : 'npm')].filter((f) => existsSync(/*turbopackIgnore: true*/ f)))
  if (!npm) throw new VaultError(404, t('Nu găsesc npm.', 'I can’t find npm.'))
  return { npm, prefix }
}
export const replied = (text: string) => new VaultError(502, t('npm a răspuns: {x}', 'npm replied: {x}', { x: text.trim().slice(-600) }))

/** Noutățile vin din pachetul publicat, deci sunt text de afară: scurtate și arătate doar ca text. */
function told(v: unknown): string[] {
  const all = v && typeof v === 'object' ? (v as Record<string, unknown>) : {}
  const list = all[lang()] ?? all.en
  return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string').slice(0, 20).map((x) => x.slice(0, 400)) : []
}
/** Întreabă npm care e versiunea nouă și ce aduce. Nu trimite nimic despre om. */
export async function newest(npm: string): Promise<{ version: string; news: string[] }> {
  const args = ['view', 'thinkfold@latest', '--json']
  const script = /\.(cmd|bat)$/i.test(npm)
  const out = await new Promise<string>((ok, bad) => execFile(script ? `"${npm}"` : npm, args, { timeout: 45_000, windowsHide: true, shell: script, maxBuffer: 1 << 24, encoding: 'utf8' }, (e, text, err) => (e ? bad(replied(err || e.message)) : ok(text))))
  let d: unknown
  try { d = JSON.parse(out) } catch { throw replied(out) }
  const { version, news } = ((Array.isArray(d) ? d.at(-1) : d) ?? {}) as Record<string, unknown>
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+[\w.+-]*$/.test(version)) throw replied(out)
  const latest = { version, news: told(news) }
  note({ latest, checked: Date.now() })
  return latest
}
/** Versiunea nouă despre care știm deja, fără să întrebăm pe nimeni. */
export const known = () => { const l = state().latest; return l && newer(l.version, pkg.version) ? l : undefined }
