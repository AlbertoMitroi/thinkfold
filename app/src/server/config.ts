import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { type Lang, t } from '../core/lang'

/** Ce ține minte Thinkfold despre instalare. Notițele nu stau aici, deci folderul ăsta se poate șterge oricând. */
export interface Config {
  vault?: string
  port?: number
  /** Limba aleasă. Fără ea, o dau browserul sau sistemul. */
  lang?: Lang
  /** Adresa din rețeaua Tailscale și cine are voie pe ea. */
  phone?: { host: string; port: number; logins: string[] }
  /** Versiunea pentru care e aranjat calculatorul. Alta decât cea din pachet înseamnă că mai e ceva de mutat: vezi `cli/update.ts`. */
  version?: string
  /** Omul a ales fereastra de browser, deci o actualizare nu îi pune aplicația nativă. */
  app?: false
  /** Caută singur o versiune nouă, o dată pe zi. Doar dacă omul a cerut-o. */
  check?: true
}
/** Regulile puse de firmă pe calculator. Au întâietate față de alegerile omului. */
export interface Policy {
  vault?: string
  phone?: boolean
  conversations?: boolean
  mcp?: 'full' | 'read' | 'off'
  updates?: boolean
  /** Cui i se pot da documente pentru wiki: `claude`, `codex`, `ollama`. Listă goală: nimănui. */
  engines?: string[]
}

export const home = () => process.env.THINKFOLD_HOME || path.join(/*turbopackIgnore: true*/ os.homedir(), '.thinkfold')
export const at = (name: string) => path.join(/*turbopackIgnore: true*/ home(), name)
export const expand = (p: string) => path.resolve(/*turbopackIgnore: true*/ p.replace(/^~(?=[\\/]|$)/, os.homedir()))

export function policyFile() {
  if (process.platform === 'darwin') return '/Library/Application Support/Thinkfold/policy.json'
  // Scris aici, nu luat din mediu: variabila `ProgramData` o poate schimba oricine, pentru programele lui.
  if (process.platform === 'win32') return 'C:\\ProgramData\\Thinkfold\\policy.json'
  return '/etc/thinkfold/policy.json'
}

const read = (file: string): string | null => {
  try { return readFileSync(file, 'utf8').replace(/^\uFEFF/, '') } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT' || (e as NodeJS.ErrnoException).code === 'ENOTDIR') return null
    throw e
  }
}

const RULES: Record<keyof Policy, (v: unknown) => boolean> = {
  vault: (v) => typeof v === 'string' && !!v.trim(), phone: (v) => typeof v === 'boolean', conversations: (v) => typeof v === 'boolean',
  mcp: (v) => v === 'full' || v === 'read' || v === 'off', updates: (v) => typeof v === 'boolean',
  engines: (v) => Array.isArray(v) && v.every((x) => x === 'claude' || x === 'codex' || x === 'ollama'),
}
/** Un fișier de reguli scris greșit oprește aplicația: altfel, o greșeală de tipar ar însemna „fără reguli”. */
export function policy(): Policy {
  // Fișierul firmei câștigă. Variabila e pentru teste și pentru încercat o politică înainte să fie pusă pe calculatoare.
  const file = read(policyFile()) !== null ? policyFile() : process.env.THINKFOLD_POLICY
  const text = file ? read(file) : null
  if (text === null) {
    if (file) throw new Error(t('Nu găsesc regulile din {file}.', 'Can’t find the rules file {file}.', { file }))
    return {}
  }
  let out: Record<string, unknown>
  try { out = JSON.parse(text) } catch { throw new Error(t('Regulile din {file} nu sunt JSON corect.', 'The rules in {file} are not valid JSON.', { file })) }
  for (const [k, v] of Object.entries(out)) {
    const ok = RULES[k as keyof Policy]
    if (!ok) throw new Error(t('Regula „{k}” din {file} nu există.', 'The rule “{k}” in {file} does not exist.', { k, file }))
    if (!ok(v)) throw new Error(t('Regula „{k}” din {file} are o valoare greșită.', 'The rule “{k}” in {file} has a wrong value.', { k, file }))
  }
  return out as Policy
}

export function config(): Config {
  const text = read(at('config.json'))
  if (text === null) return {}
  try { return JSON.parse(text) as Config } catch { throw new Error(t('Fișierul {x} s-a stricat. Șterge-l și rulează din nou `thinkfold setup`.', 'The file {x} is broken. Delete it and run `thinkfold setup` again.', { x: at('config.json') })) }
}
export function setConfig(change: Partial<Config>) {
  const next = { ...config(), ...change }
  for (const k of Object.keys(next) as (keyof Config)[]) if (next[k] === undefined) delete next[k]
  save('config.json', JSON.stringify(next, null, 2) + '\n')
  return next
}
/** Scrie un fișier al aplicației, vizibil doar pentru omul ăsta. */
export function save(name: string, text: string) {
  mkdirSync(home(), { recursive: true, mode: 0o700 })
  const tmp = `${at(name)}.${process.pid}`
  writeFileSync(tmp, text, { mode: 0o600 })
  renameSync(tmp, at(name))
}
export const load = (name: string) => read(at(name))

export const PORT = 4310
export const port = () => Number(process.env.THINKFOLD_PORT) || config().port || PORT
/** Unde stau notițele: ce spune firma, apoi variabila, apoi alegerea omului. */
export const vaultRoot = () => expand(policy().vault || process.env.THINKFOLD_VAULT || config().vault || path.join('~', 'Thinkfold'))
