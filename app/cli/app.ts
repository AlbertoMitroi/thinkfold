import { randomBytes } from 'node:crypto'
import pkg from '../package.json'
import { t } from '../src/core/lang'
import { type ChildProcess, spawn } from 'node:child_process'
import { existsSync, mkdirSync, openSync } from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { PORT, at, config, home, policy, port, setConfig, vaultRoot } from '../src/server/config'
import { code, key, proof, renew } from '../src/server/pass'
import { phoneOff, phoneOn } from '../src/server/phone'
import { which } from '../src/server/run'
import { worker } from '../src/server/update'
import { exe, has, where as native } from './native'

export const HERE = fileURLToPath(import.meta.url)
/** Fișierul comenzii, oricare bucată din ea întreabă. */
export const CLI = path.join(path.dirname(HERE), 'thinkfold.mjs')
const SERVER = path.join(path.dirname(CLI), '..', 'server', 'server.js')
export const packed = () => existsSync(SERVER)
export const url = (p = port()) => `http://127.0.0.1:${p}`

/** Cine răspunde pe port: instalarea asta, un Thinkfold străin sau nimeni. */
export async function who(p = port()): Promise<{ is: 'mine' | 'other' | 'free'; version?: string }> {
  const n = randomBytes(16).toString('hex')
  try {
    const res = await fetch(`${url(p)}/api/salut?n=${n}`, { signal: AbortSignal.timeout(4000), redirect: 'error' })
    const d = (await res.json()) as { thinkfold?: string; proof?: string }
    const k = key()
    return k && d.proof === proof(k, n) ? { is: 'mine', version: d.thinkfold } : { is: 'other', version: d.thinkfold }
  } catch {
    return { is: (await free(p)) ? 'free' : 'other' }
  }
}
const free = (p: number) => new Promise<boolean>((ok) => {
  const s = net.createServer().once('error', () => ok(false)).once('listening', () => s.close(() => ok(true)))
  s.listen(p, '127.0.0.1')
})

/**
 * Portul pe care pornim. Dacă pe cel știut stă alt program, trecem la următorul liber și îl ținem minte.
 * Un browser rămas deschis i-a putut trimite acelui program intrarea lui, deci cheia se schimbă, iar telefonul nu mai duce acolo.
 */
async function pick() {
  if ((await who()).is !== 'other') return port()
  await new Promise((r) => setTimeout(r, 1000))
  if ((await who()).is !== 'other') return port()
  if (process.env.THINKFOLD_PORT) throw new Error(t('Portul {port} e folosit de alt program.', 'Port {port} is used by another program.', { port: port() }))
  for (let p = PORT; p < PORT + 40; p++) if (await free(p)) {
    const had = !!config().phone
    if (had) phoneOff()
    setConfig({ port: p })
    renew()
    if (had) try { phoneOn() } catch (e) { console.error(t('Telefonul nu mai are acces: {message}', 'Your phone no longer has access: {message}', { message: (e as Error).message })) }
    return p
  }
  throw new Error(t('Nu găsesc niciun port liber.', 'I can’t find a free port.'))
}

/** Calculatorul e aranjat pentru altă versiune: pachetul s-a schimbat fără `thinkfold update`, sau cu cel dinainte de `settle`. */
export function moved(): boolean {
  if (!packed() || config().version === pkg.version) return false
  if (existsSync(at('key'))) return true
  // Prima pornire de aici: nu e nimic vechi de mutat.
  setConfig({ version: pkg.version })
  return false
}
/** Termină mutarea într-un proces al lui, ca nimeni să nu aștepte după o descărcare. Dacă lucrează deja cineva la ea, nu mai pornește altul. */
export function later() {
  if (worker()) return
  const log = openSync(at('update.log'), 'w', 0o600)
  const c = spawn(process.execPath, [CLI, 'settle'], { detached: true, stdio: ['ignore', log, log], windowsHide: true, cwd: home() })
  c.on('error', () => {})
  c.unref()
}

/** Serverul, în procesul ăsta. Așa îl pornesc și launchd sau systemd. */
export async function serve() {
  if (!packed()) throw new Error(t('Serverul lipsește din instalare. Din repo se pornește cu `pnpm dev`.', 'The server is missing from the install. From the repo, start it with `pnpm dev`.'))
  policy()
  if ((await who()).is === 'mine') return
  const p = await pick()
  if (moved()) later()
  key(true)
  Object.assign(process.env, { PORT: String(p), HOSTNAME: '127.0.0.1', THINKFOLD_PORT: String(p), THINKFOLD_LOCK: '1', THINKFOLD_CLI: CLI, NEXT_TELEMETRY_DISABLED: '1' })
  await import(pathToFileURL(SERVER).href)
}

export async function start(): Promise<string> {
  if (!packed()) throw new Error(t('Serverul lipsește din instalare. Din repo se pornește cu `pnpm dev`.', 'The server is missing from the install. From the repo, start it with `pnpm dev`.'))
  policy()
  const now = await who()
  // Un server rămas de la altă versiune are fișierele schimbate sub el.
  if (now.is === 'mine' && now.version !== pkg.version) await stop()
  else if (now.is === 'mine') { if (moved()) later(); return url() }
  await pick()
  const old = moved()
  key(true)
  mkdirSync(home(), { recursive: true, mode: 0o700 })
  const log = openSync(at('server.log'), 'w', 0o600)
  const child: ChildProcess = spawn(process.execPath, [CLI, 'serve'], { detached: true, stdio: ['ignore', log, log], windowsHide: true, cwd: home() })
  let dead = false
  child.once('exit', () => { dead = true })
  child.unref()
  for (let i = 0; i < 150; i++) {
    if ((await who()).is === 'mine') { if (old) later(); return url() }
    if (dead) break
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error(t('Thinkfold nu a pornit. Motivul e în {x}.', 'Thinkfold didn’t start. The reason is in {x}.', { x: at('server.log') }))
}

export async function stop(): Promise<boolean> {
  if ((await who()).is !== 'mine') return false
  const res = await fetch(`${url()}/api/opreste`, { method: 'POST', headers: { 'x-thinkfold': code(key()!, 10_000) }, signal: AbortSignal.timeout(5000) })
  if (!res.ok) throw new Error(t('Serverul nu a vrut să se oprească.', 'The server refused to stop.'))
  for (let i = 0; i < 100; i++) { if ((await who()).is !== 'mine') return true; await new Promise((r) => setTimeout(r, 100)) }
  throw new Error(t('Serverul încă nu s-a oprit.', 'The server has not stopped yet.'))
}

/** Adresa cu un cod care merge o singură dată, un minut. */
export const entry = () => `${url()}/api/intra?c=${code(key(true)!, 60_000)}`

/** Deschide aplicația nativă. Fără ea, o fereastră de Chrome sau Edge, iar fără ele, browserul obișnuit. */
export function show(address: string, browser: boolean) {
  const go = (file: string, args: string[]) => { const c = spawn(file, args, { detached: true, stdio: 'ignore', windowsHide: true }); c.on('error', () => {}); c.unref() }
  if (!browser && has()) {
    // Prin `open`, aplicația e a sistemului, nu a terminalului din care a fost chemată.
    if (process.platform === 'darwin' && !process.env.THINKFOLD_USER) return go('/usr/bin/open', ['-a', native()])
    return go(exe(), [])
  }
  const app = browser ? null : chrome()
  if (app) return go(app, [`--app=${address}`, '--window-size=1280,860'])
  if (process.platform === 'darwin') go('open', [address])
  else if (process.platform === 'win32') go('rundll32', ['url.dll,FileProtocolHandler', address])
  else go('xdg-open', [address])
}
function chrome() {
  const { env } = process
  if (process.platform === 'darwin') return ['Google Chrome', 'Microsoft Edge', 'Brave Browser', 'Chromium'].flatMap((n) => ['/Applications', path.join(env.HOME ?? '', 'Applications')].map((d) => `${d}/${n}.app/Contents/MacOS/${n}`)).find((f) => existsSync(f)) ?? null
  if (process.platform === 'win32') return [env['ProgramFiles(x86)'], env.ProgramFiles, env.LOCALAPPDATA].filter((d) => !!d).flatMap((d) => [`${d}\\Microsoft\\Edge\\Application\\msedge.exe`, `${d}\\Google\\Chrome\\Application\\chrome.exe`]).find((f) => existsSync(f)) ?? null
  return which('google-chrome') ?? which('chromium') ?? which('microsoft-edge')
}
export const where = () => ({ vault: vaultRoot(), port: port(), home: home(), config: config() })
