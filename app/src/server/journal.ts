import { appendFileSync, mkdirSync, readFileSync, renameSync, statSync } from 'node:fs'
import { at, home } from './config'

/** Ce a schimbat fiecare asistent, ca omul să poată verifica. Fără textul notițelor: doar unde și cu ce unealtă. */
export interface Entry { at: string; who: string; tool: string; about: string; did: string }
const FILE = 'jurnal.jsonl'
const MAX = 5 * 1024 * 1024

export function note(e: Omit<Entry, 'at'>) {
  mkdirSync(home(), { recursive: true, mode: 0o700 })
  try { if (statSync(at(FILE)).size > MAX) renameSync(at(FILE), at('jurnal.vechi.jsonl')) } catch {}
  appendFileSync(at(FILE), JSON.stringify({ at: new Date().toISOString(), ...e }) + '\n', { mode: 0o600 })
}
export function journal(max = 100): Entry[] {
  let text = ''
  try { text = readFileSync(at(FILE), 'utf8') } catch { return [] }
  return text.trimEnd().split('\n').slice(-max).reverse().flatMap((l) => { try { return [JSON.parse(l) as Entry] } catch { return [] } })
}
