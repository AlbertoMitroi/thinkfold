import { spawn } from 'node:child_process'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Room } from '../core/sources'
import { SCHEMA } from '../core/wiki'
import { t } from '../core/lang'
import { VaultError } from '../core/vault'
import { policy } from './config'
import { which } from './run'

/**
 * Asistenții de pe calculator care pot face wiki-ul. Primesc text și întorc text: fără unelte, fără fișiere, fără internet.
 * Un document poate ascunde instrucțiuni, deci cel care îl citește nu are cu ce să facă rău.
 */
export interface Engine { id: string; name: string; /** Unde ajunge textul. Gol înseamnă că rămâne pe calculator. */ to: string; room: Room; models?: string[]; /** Ce spunem în loc de unde ajunge textul. Îl folosește demo-ul. */ note?: string }
interface Known extends Engine { here(): Promise<Partial<Engine> | null>; ask(prompt: string, opts: { model?: string; signal: AbortSignal; dir: string }): Promise<unknown> }

const H = (...p: string[]) => path.join(/*turbopackIgnore: true*/ process.env.THINKFOLD_USER || os.homedir(), ...p)
const places = (name: string) => (process.platform === 'win32' ? [H('AppData', 'Roaming', 'npm', `${name}.cmd`), H('.local', 'bin', `${name}.exe`)] : [H('.local', 'bin', name), `/opt/homebrew/bin/${name}`, `/usr/local/bin/${name}`, H('.npm-global', 'bin', name), H('.bun', 'bin', name)])
const program = (name: string) => which(name, places(name))
const LONG = 15 * 60_000
/**
 * Ce ține de o sesiune Claude Code deja deschisă. Din `CLAUDE_CODE_*` rămân doar alegerile omului: furnizorul (Bedrock, Vertex),
 * autentificarea și limitele. Variabilele de sesiune sunt multe și se schimbă, deci lista scrisă e cea a celor păstrate.
 */
const SESSION = /^(CLAUDECODE$|CLAUDE_CODE_(?!USE_|SKIP_|OAUTH_TOKEN|CLIENT_|API_KEY_|CERT|GIT_BASH_PATH|MAX_|DISABLE_NONESSENTIAL)|THINKFOLD_|CODEX_SANDBOX)/
const SIGNALS = ['SIGINT', 'SIGTERM', 'SIGHUP'] as const

/** Pornește un program, îi dă textul la intrare și îi citește răspunsul. Se oprește când omul apasă Stop. */
function pipe(file: string, args: string[], input: string, { signal, dir }: { signal: AbortSignal; dir: string }) {
  // Dacă Thinkfold a fost pornit chiar de Claude Code, variabilele lui ar face din asta o sesiune în sesiune.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !SESSION.test(k)))
  const script = process.platform === 'win32' && /\.(cmd|bat)$/i.test(file)
  const q = (s: string) => `"${s.replace(/"/g, '\\"')}"`
  // Chiar cu ghilimele, cmd.exe nu primește nimic ce ar putea lua drept comandă.
  if (script && args.some((a) => /[&|<>^%!\r\n]/.test(a))) throw new VaultError(400, t('Argument nepermis pentru Windows.', 'That argument is not allowed on Windows.'))
  // Cu grup de procese, Stop ajunge și la programele pornite de asistent.
  const group = process.platform !== 'win32'
  const opts = { cwd: dir, env: env as NodeJS.ProcessEnv, windowsHide: true, detached: group }
  return new Promise<{ code: number | null; out: string; err: string; head: string }>((ok, bad) => {
    const c = script ? spawn([q(file), ...args.map(q)].join(' '), { ...opts, shell: true }) : spawn(file, args, opts)
    let out = '', err = '', head = '', late = false, grace: NodeJS.Timeout | undefined, drain: NodeJS.Timeout | undefined
    const send = (sig: NodeJS.Signals) => { try { process.kill(-c.pid!, sig) } catch { c.kill(sig) } }
    // Cine a scăpat din grup poate ține țeava deschisă: o închidem noi.
    const cut = () => { c.stdout.destroy(); c.stderr.destroy() }
    const kill = () => {
      if (!c.pid) return
      if (!group) return void spawn('taskkill', ['/pid', String(c.pid), '/T', '/F'], { windowsHide: true })
      send('SIGTERM')
      grace ??= setTimeout(() => { send('SIGKILL'); cut() }, 3000)
    }
    const timer = setTimeout(() => { late = true; kill() }, LONG)
    signal.addEventListener('abort', kill, { once: true })
    process.once('exit', kill)
    // Un semnal nu trece prin 'exit'. Dacă nu îl ascultă nimeni altcineva (comanda din terminal), ne oprim după ce oprim asistentul.
    const offs = SIGNALS.map((sig) => {
      const alone = !process.listenerCount(sig)
      const die = () => { kill(); if (alone) process.kill(process.pid, sig) }
      process.once(sig, die)
      return () => process.removeListener(sig, die)
    })
    c.on('exit', () => { drain = setTimeout(cut, 5000) })
    c.stdout.setEncoding('utf8').on('data', (d) => { out += d })
    c.stderr.setEncoding('utf8').on('data', (d) => { head = (head + d).slice(0, 2000); err = (err + d).slice(-20_000) })
    c.on('error', bad)
    c.on('close', (code) => {
      clearTimeout(timer); clearTimeout(grace); clearTimeout(drain); signal.removeEventListener('abort', kill); process.removeListener('exit', kill)
      for (const off of offs) off()
      if (group && (late || signal.aborted)) send('SIGKILL')
      if (late) bad(new VaultError(504, t('Asistentul nu a răspuns în 15 minute.', 'The assistant didn’t answer within 15 minutes.'))); else ok({ code, out, err, head })
    })
    c.stdin.on('error', () => {})
    c.stdin.end(input)
    if (signal.aborted) kill()
  })
}
/** Primul obiect JSON dintr-un text: unele modele îl îmbracă în explicații sau în ```. */
export function json(text: string): unknown {
  const at = text.indexOf('{'), end = text.lastIndexOf('}')
  try { return JSON.parse(text.slice(at, end + 1)) } catch { throw new VaultError(502, t('Răspunsul asistentului nu s-a putut citi. Mai încearcă o dată.', 'The assistant\'s answer couldn’t be read. Try again.')) }
}
const said = (who: string, text: string) => {
  const why = text.replace(/\u001b\[[0-9;]*m/g, '').trim().split('\n').slice(-3).join(' ').slice(0, 400) || t('eroare, fără explicații', 'an error, with no explanation')
  return new VaultError(502, t('{who} a răspuns: {why}', '{who} answered: {why}', { who, why }))
}

/** Ollama de pe calculatorul ăsta. O adresă din altă parte nu se folosește: am promis că textul rămâne aici. */
export const ollama = () => { const h = (process.env.OLLAMA_HOST ?? '').replace(/^http:\/\//, '').match(/^(?:127\.0\.0\.1|localhost)(?::(\d+))?\/?$/); return `http://127.0.0.1:${h?.[1] ?? 11434}` }
/** Uneltele lui Codex, oprite pe rând. O versiune care nu știe una dintre ele refuză să pornească, deci nu rămâne nimic deschis din greșeală. */
const CODEX_OFF = ['shell_tool', 'unified_exec', 'view_image', 'goals', 'apps', 'plugins', 'remote_plugin', 'hooks', 'browser_use', 'browser_use_external', 'computer_use', 'image_generation', 'tool_suggest', 'shell_snapshot'].flatMap((f) => ['--disable', f])

const KNOWN: Known[] = [
  {
    id: 'claude', name: 'Claude', to: 'Anthropic', room: 'big',
    async here() { return program('claude') ? {} : null },
    async ask(prompt, { model, signal, dir }) {
      const r = await pipe(program('claude')!, ['-p', '--safe-mode', '--tools', '', '--strict-mcp-config', '--disable-slash-commands', '--no-session-persistence', '--output-format', 'json', '--json-schema', JSON.stringify(SCHEMA), ...(model ? ['--model', model] : [])], prompt, { signal, dir })
      let d: { is_error?: boolean; result?: string; structured_output?: unknown }
      try { d = JSON.parse(r.out) } catch { throw said('Claude', r.err || r.out) }
      if (d.is_error || r.code) throw said('Claude', d.result || r.err)
      return d.structured_output ?? json(d.result ?? '')
    },
  },
  {
    id: 'codex', name: 'Codex', to: 'OpenAI', room: 'big',
    async here() { return program('codex') ? {} : null },
    async ask(prompt, { model, signal, dir }) {
      const [schema, out] = [path.join(dir, 'schema.json'), path.join(dir, 'raspuns.json')]
      await fs.writeFile(schema, JSON.stringify(SCHEMA))
      await fs.rm(out, { force: true })
      const r = await pipe(program('codex')!, ['exec', '--skip-git-repo-check', '--ephemeral', '--ignore-user-config', '--ignore-rules', '--sandbox', 'read-only', '--web-search', 'disabled', '--no-subagents', '--color', 'never', ...CODEX_OFF, ...(model ? ['-m', model] : []), '--output-schema', schema, '-o', out, '-'], prompt, { signal, dir })
      const text = await fs.readFile(out, 'utf8').catch(() => '')
      if (r.code && /unexpected argument|unknown feature/i.test(r.head.split('\n').slice(0, 5).join('\n'))) throw new VaultError(502, t('Versiunea asta de Codex e prea veche sau prea nouă pentru Thinkfold. Actualizează-le pe amândouă.', 'This version of Codex is too old or too new for Thinkfold. Update both.'))
      if (r.code || !text.trim()) throw said('Codex', r.err || r.out)
      return json(text)
    },
  },
  {
    id: 'ollama', name: 'Ollama', to: '', room: 'small',
    async here() {
      const d = await fetch(`${ollama()}/api/tags`, { signal: AbortSignal.timeout(1500) }).then((r) => r.json(), () => null) as { models?: { name: string; details?: { family?: string } }[] } | null
      // Un model din cloudul Ollama nu ține textul pe calculator, iar unul de „embedding” nu scrie.
      const named = (d?.models ?? []).filter((m) => !/bert|embed/i.test(m.name + (m.details?.family ?? '')) && !/[:-]cloud$/.test(m.name)).map((m) => m.name)
      // Întrebăm fiecare model ce știe: unul descărcat pe jumătate apare în listă, dar nu răspunde.
      const able = await Promise.all(named.map((model) => fetch(`${ollama()}/api/show`, { method: 'POST', body: JSON.stringify({ model }), signal: AbortSignal.timeout(3000) }).then((r) => r.json(), () => null).then((s: { capabilities?: string[]; error?: string; remote_host?: string; remote_model?: string } | null) => !!s && !s.error && !s.remote_host && !s.remote_model && (s.capabilities?.includes('completion') ?? true))))
      const models = named.filter((_, i) => able[i])
      return models.length ? { models } : null
    },
    async ask(prompt, { model, signal }) {
      if (!model) throw new VaultError(400, t('Alege un model Ollama.', 'Pick an Ollama model.'))
      const r = await fetch(`${ollama()}/api/chat`, {
        method: 'POST', signal: AbortSignal.any([signal, AbortSignal.timeout(LONG)]),
        body: JSON.stringify({ model, stream: false, format: SCHEMA, options: { num_ctx: 16_384, num_predict: 4096, temperature: 0.2 }, messages: [{ role: 'user', content: prompt }] }),
      }).catch((e) => { throw signal.aborted ? e : new VaultError(502, t('Ollama nu răspunde. Verifică dacă e pornit.', 'Ollama isn’t answering. Check that it is running.')) })
      const d = await r.json().catch(() => ({})) as { error?: string; message?: { content?: string } }
      if (!r.ok || d.error) throw said('Ollama', d.error ?? '')
      return json(d.message?.content ?? '')
    },
  },
]
export const ENGINES = KNOWN.map((k) => k.id)
const allowed = (id: string) => { const p = policy(); return p.engines ? p.engines.includes(id) : p.mcp !== 'off' }
/** Ce asistenți sunt pe calculator și au voie. */
export async function engines(): Promise<Engine[]> {
  const all = await Promise.all(KNOWN.filter((k) => allowed(k.id)).map(async (k) => { const at = await k.here(); return at && { id: k.id, name: k.name, to: k.to, room: k.room, ...at } }))
  return all.filter((x) => x !== null)
}
/** O regulă a firmei hotărăște cine poate citi documentele. Atunci nu trimitem omul pe altă cale. */
export const byRule = () => { const p = policy(); return !!p.engines || p.mcp === 'off' }
export async function engine(id: string): Promise<Known & Partial<Engine>> {
  const k = KNOWN.find((x) => x.id === id)
  if (!k) throw new VaultError(404, t('Nu știu asistentul „{id}”. Pot face wiki-ul: {ENGINES}.', 'I don\'t know the assistant “{id}”. These can build the wiki: {ENGINES}.', { id, ENGINES: ENGINES.join(', ') }))
  if (!allowed(id)) throw new VaultError(403, t('Firma ta nu lasă documentele să ajungă la {name}.', 'Your company doesn’t allow documents to reach {name}.', { name: k.name }))
  const here = await k.here()
  if (!here) throw new VaultError(404, id === 'ollama' ? t('Ollama nu e pornit, sau nu are niciun model care scrie.', 'Ollama isn’t running, or has no model that writes.') : t('{name} nu e instalat aici.', '{name} isn’t installed here.', { name: k.name }))
  return { ...k, ...here }
}
