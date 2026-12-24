import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, renameSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { cut, has, put } from '../core/jsonc'
import { t as tr } from '../core/lang'
import { VaultError } from '../core/vault'
import { lost, me, run, which } from './run'

/** Asistenții pe care îi știm lega singuri. Pentru restul, `thinkfold connect --print` dă comanda. */
const H = (...p: string[]) => path.join(/*turbopackIgnore: true*/ process.env.THINKFOLD_USER || os.homedir(), ...p)
/** Locul în care aplicațiile își țin setările, după sistem. */
const app = (...p: string[]) => (process.platform === 'darwin' ? H('Library', 'Application Support', ...p) : process.platform === 'win32' ? path.join(/*turbopackIgnore: true*/ process.env.THINKFOLD_USER ? H('AppData', 'Roaming') : process.env.APPDATA || H('AppData', 'Roaming'), ...p) : H('.config', ...p))

interface Known {
  id: string
  name: string
  here(): boolean
  /** Fișierul în care se vede legătura. */
  file(): string
  has(text: string): boolean
  add(cmd: string[]): void
  remove(): void
  after?: string
}

const text = (f: string) => { try { return readFileSync(f, 'utf8') } catch { return '' } }
/** Ca `text`, dar gol înseamnă doar „nu există”. Un fișier care nu se lasă citit nu se rescrie. */
const strict = (f: string) => {
  try { return readFileSync(f, 'utf8') } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return ''
    throw new VaultError(422, tr('Nu pot citi {f}, deci nu l-am atins. Vezi dacă fișierul e al tău, apoi încearcă din nou.', 'Can’t read {f}, so I left it alone. Check that the file is yours, then try again.', { f }))
  }
}
/** Legătura duce la programul de acum, nu la o versiune mutată sau ștearsă de atunci. */
const current = (t: string) => me('mcp').every((p) => t.includes(p) || t.includes(JSON.stringify(p).slice(1, -1)))
const inJson = (...path: string[]) => (t: string) => { try { return has(t, path) } catch { return false } }

/** Schimbă doar locul nostru dintr-un fișier. Restul rămâne cum era, iar varianta dinainte se păstrează alături. */
function edit(file: string, change: (t: string) => string) {
  const old = strict(file)
  let next: string
  try { next = change(old) } catch (e) {
    if (e instanceof SyntaxError) throw new VaultError(422, tr('Nu pot citi {file}, deci nu l-am atins. {message} Îl poți schimba de mână, după ce arată `thinkfold connect --print`.', 'Can’t read {file}, so I left it alone. {message} You can change it by hand, following what `thinkfold connect --print` shows.', { file, message: e.message }))
    throw e
  }
  if (next === old) return
  mkdirSync(path.dirname(file), { recursive: true })
  if (old) copyFileSync(file, file + '.before-thinkfold')
  // Prin legătură simbolică, dacă omul își ține setările în alt loc.
  const real = existsSync(file) ? realpathSync(file) : file
  const tmp = `${real}.${process.pid}.tmp`
  writeFileSync(tmp, next, { mode: old ? statSync(real).mode & 0o777 : 0o600 })
  renameSync(tmp, real)
}
const viaFile = (file: () => string, field: string, extra: object = {}) => ({
  file, has: inJson(field, 'thinkfold'),
  add: ([command, ...args]: string[]) => edit(file(), (t) => put(t, [field, 'thinkfold'], { ...extra, command, args })),
  remove: () => edit(file(), (t) => cut(t, [field, 'thinkfold'])),
})
const cli = (bin: string, ...args: string[]) => {
  const f = which(bin)
  if (!f) throw new VaultError(404, tr('Nu găsesc comanda `{bin}`.', 'Can’t find the `{bin}` command.', { bin }))
  const r = run(f, args)
  const why = (r.err || r.out).trim().split('\n').slice(-3).join(' ').slice(0, 300) || tr('eroare', 'error')
  if (!r.ok) throw new VaultError(502, tr('`{bin}` a răspuns: {why}', '`{bin}` replied: {why}', { bin, why }))
}

/** OpenCode citește ambele nume; legătura poate sta în oricare. */
const inOpencode = (t: string) => inJson('mcp', 'servers', 'thinkfold')(t) || inJson('mcp', 'thinkfold')(t)
const opencode = () => { const all = ['opencode.json', 'opencode.jsonc'].map((f) => H('.config', 'opencode', f)); return all.find((f) => inOpencode(text(f))) ?? all.find((f) => existsSync(f)) ?? all[0] }

const KNOWN: Known[] = [
  { id: 'claude-code', name: 'Claude Code', here: () => !!which('claude'), file: () => H('.claude.json'), has: inJson('mcpServers', 'thinkfold'), add: (c) => cli('claude', 'mcp', 'add', '--scope', 'user', 'thinkfold', '--', ...c), remove: () => cli('claude', 'mcp', 'remove', '--scope', 'user', 'thinkfold') },
  { id: 'claude-desktop', name: 'Claude Desktop', here: () => existsSync(app('Claude')), ...viaFile(() => app('Claude', 'claude_desktop_config.json'), 'mcpServers'), get after() { return tr('Închide de tot Claude Desktop și deschide-l din nou.', 'Quit Claude Desktop completely and open it again.') } },
  { id: 'codex', name: 'Codex', here: () => !!which('codex'), file: () => H('.codex', 'config.toml'), has: (t) => /^\s*\[mcp_servers\.("?)thinkfold\1\]/m.test(t), add: (c) => cli('codex', 'mcp', 'add', 'thinkfold', '--', ...c), remove: () => cli('codex', 'mcp', 'remove', 'thinkfold') },
  { id: 'cursor', name: 'Cursor', here: () => existsSync(H('.cursor')), ...viaFile(() => H('.cursor', 'mcp.json'), 'mcpServers') },
  { id: 'opencode', name: 'OpenCode', here: () => !!which('opencode', [H('.opencode', 'bin', 'opencode')]), file: opencode, has: inOpencode, add: (c) => cli('opencode', 'mcp', 'add', '--global', 'thinkfold', '--', ...c), remove: () => edit(opencode(), (t) => cut(cut(t, ['mcp', 'servers', 'thinkfold']), ['mcp', 'thinkfold'])) },
  { id: 'vscode', name: 'VS Code', here: () => existsSync(app('Code', 'User')), ...viaFile(() => app('Code', 'User', 'mcp.json'), 'servers', { type: 'stdio' }) },
  { id: 'copilot', name: 'GitHub Copilot', here: () => existsSync(H('.copilot')), ...viaFile(() => H('.copilot', 'mcp-config.json'), 'mcpServers', { type: 'stdio' }) },
  { id: 'gemini', name: 'Gemini CLI', here: () => !!which('gemini'), file: () => H('.gemini', 'settings.json'), has: inJson('mcpServers', 'thinkfold'), add: (c) => cli('gemini', 'mcp', 'add', '-s', 'user', 'thinkfold', ...c), remove: () => cli('gemini', 'mcp', 'remove', '-s', 'user', 'thinkfold') },
  { id: 'windsurf', name: 'Windsurf', here: () => existsSync(H('.codeium', 'windsurf')), ...viaFile(() => H('.codeium', 'windsurf', 'mcp_config.json'), 'mcpServers') },
]
export const IDS = KNOWN.map((k) => k.id)
export interface Tool { id: string; name: string; on: boolean; /** E legat, dar de un loc unde Thinkfold nu mai e. */ stale?: boolean; /** Locul acela nici nu mai există. */ gone?: boolean; after?: string }
/** Ce asistenți sunt pe calculator și care sunt deja legați. */
export const tools = (): Tool[] => KNOWN.filter((k) => k.here()).map((k) => { const t = text(k.file()); const on = k.has(t); return { id: k.id, name: k.name, on, stale: on && !current(t), gone: on && lost(t), after: k.after } })

function known(id: string) {
  const k = KNOWN.find((x) => x.id === id)
  if (!k) throw new VaultError(404, tr('Nu știu asistentul „{id}”. Știu: {IDS}.', 'I don’t know the assistant “{id}”. I know: {IDS}.', { id, IDS: IDS.join(', ') }))
  return k
}
export function connect(id: string): Tool {
  const k = known(id)
  if (!k.here()) throw new VaultError(404, tr('{name} nu e instalat aici.', '{name} isn’t installed here.', { name: k.name }))
  const now = strict(k.file())
  if (k.has(now) && !current(now)) k.remove()
  if (!k.has(text(k.file()))) k.add(me('mcp'))
  if (!k.has(text(k.file()))) throw new VaultError(502, tr('{name} nu a salvat conexiunea. Adaug-o manual: `thinkfold connect --print`.', '{name} didn’t save the connection. Add it by hand: `thinkfold connect --print`.', { name: k.name }))
  return { id, name: k.name, on: true, after: k.after }
}
export function disconnect(id: string): Tool {
  const k = known(id)
  if (k.has(text(k.file()))) k.remove()
  return { id, name: k.name, on: k.has(text(k.file())), after: k.after }
}
