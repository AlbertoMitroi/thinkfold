import { createReadStream, promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { t as tr } from '../core/lang'
import { type Conversation, type Source, claudeCode, codex, talkNote } from '../core/talks'
import type { Vault } from '../core/vault'

/** Asistenții care își țin conversațiile pe calculator. */
export const HERE = ['claude-code', 'codex'] as const satisfies Source[]
export type Here = (typeof HERE)[number]
interface Log { source: Here; file: string; size: number; stamp: string }

const inside = async (dir: string, deep: number): Promise<string[]> => {
  const all = await fs.readdir(dir, { withFileTypes: true }).catch(() => [])
  const out = await Promise.all(all.map((e) => (e.isDirectory() ? (deep ? inside(path.join(dir, e.name), deep - 1) : []) : e.name.endsWith('.jsonl') ? [path.join(dir, e.name)] : [])))
  return out.flat()
}

/** Fișierele cu conversații, fără să le deschidă. */
export async function logs(which: readonly Here[], home = os.homedir()): Promise<Log[]> {
  const found = await Promise.all(which.map(async (source) => {
    const files = source === 'claude-code' ? await inside(path.join(/*turbopackIgnore: true*/ home, '.claude', 'projects'), 1) : await inside(path.join(/*turbopackIgnore: true*/ home, '.codex', 'sessions'), 4)
    return Promise.all(files.map(async (file) => { const st = await fs.stat(file); return { source, file, size: st.size, stamp: `${st.mtimeMs}:${st.size}` } }))
  }))
  return found.flat()
}

const autoFile = (vault: Vault) => path.join(vault.root, '.thinkfold', 'mereu.json')
/** Asistenții ale căror conversații vin singure, dacă omul a ales asta. */
export async function always(vault: Vault): Promise<Here[]> {
  const list: unknown = await fs.readFile(autoFile(vault), 'utf8').then(JSON.parse).catch(() => [])
  return HERE.filter((s) => Array.isArray(list) && list.includes(s))
}
export async function setAlways(vault: Vault, which: Here[]) {
  await fs.mkdir(path.dirname(autoFile(vault)), { recursive: true })
  await fs.writeFile(autoFile(vault), JSON.stringify(which))
}

async function titles(home: string) {
  const out = new Map<string, string>()
  const text = await fs.readFile(path.join(/*turbopackIgnore: true*/ home, '.codex', 'session_index.jsonl'), 'utf8').catch(() => '')
  for (const l of text.split('\n')) try { const o = JSON.parse(l); if (o.thread_name) out.set(o.id, o.thread_name) } catch {}
  return out
}

/** Citește un jurnal rând cu rând: unele au sute de MB. */
async function open(log: Log, names: Map<string, string>, scripts: boolean): Promise<Conversation | null> {
  const reader = log.source === 'codex' ? codex(names, scripts) : claudeCode(log.file)
  const rows = createInterface({ input: createReadStream(log.file, 'utf8'), crlfDelay: Infinity })
  for await (const row of rows) reader.push(row)
  return reader.done()
}

export interface Tally { files: number; found: number; new: number; updated: number; same: number; kept: number; big: number; secrets: number; chars: number; projects: Record<string, number>; longest: number }

/**
 * Aduce în Thinkfold conversațiile de pe calculator. Fără `write`, doar numără.
 * Ține minte ce a citit deja, ca data viitoare să deschidă numai ce s-a schimbat.
 */
export async function bringTalks(vault: Vault, which: readonly Here[], opts: { write: boolean; scripts?: boolean; home?: string; tell?(done: number, of: number): void }): Promise<Tally> {
  const home = opts.home ?? os.homedir()
  const memo = path.join(vault.root, '.thinkfold', 'conversatii.json')
  const seen: Record<string, string> = opts.write ? await fs.readFile(memo, 'utf8').then(JSON.parse).catch(() => ({})) : {}
  const all = await logs(which, home)
  const names = await titles(home)
  const t: Tally = { files: all.length, found: 0, new: 0, updated: 0, same: 0, kept: 0, big: 0, secrets: 0, chars: 0, projects: {}, longest: 0 }
  let n = 0
  const one = async (log: Log) => {
    if (seen[log.file] === log.stamp) { t.same++; opts.tell?.(++n, all.length); return }
    const talk = await open(log, names, !!opts.scripts)
    if (talk) {
      t.found++
      const project = talk.project || tr('fără proiect', 'no project')
      t.projects[project] = (t.projects[project] ?? 0) + 1
      if (opts.write) {
        const { did, secrets } = await vault.keep(talk)
        t.secrets += secrets
        if (did === 'nouă') t.new++; else if (did === 'adusă la zi') t.updated++; else if (did === 'neschimbată') t.same++; else t.kept++
      } else {
        const { text, secrets } = talkNote(talk)
        t.secrets += secrets; t.chars += text.length; t.longest = Math.max(t.longest, text.length)
      }
    }
    seen[log.file] = log.stamp
    opts.tell?.(++n, all.length)
  }
  // Câteva deodată: destul cât discul să nu aștepte, puțin cât memoria să nu sufere.
  const queue = [...all]
  await Promise.all(Array.from({ length: 4 }, async () => { for (let l = queue.shift(); l; l = queue.shift()) await one(l) }))
  if (opts.write) { await fs.mkdir(path.dirname(memo), { recursive: true }); await fs.writeFile(memo, JSON.stringify(seen)) }
  return t
}
