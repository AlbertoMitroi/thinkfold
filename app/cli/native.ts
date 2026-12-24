import { createHash } from 'node:crypto'
import { chmodSync, copyFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { t } from '../src/core/lang'
import { at, home } from '../src/server/config'
import { node, run } from '../src/server/run'
import { CLI } from './app'
import electron from './electron.json'

/**
 * Aplicația nativă: Electron, cu numele și iconița noastră, pus la un loc chiar pe calculatorul omului.
 * În ea e doar un fișier care pornește `desktop.mjs` din pachetul npm. De aceea o versiune nouă de Thinkfold nu o reface,
 * decât dacă s-a schimbat Electron sau s-a mutat pachetul.
 */
const MAC = process.platform === 'darwin'
const WIN = process.platform === 'win32'
const ID = 'app.thinkfold.local'
/** Cum răspunde aplicația la `--check` și la `--quit`. Coduri, nu text: pe Windows, un program cu ferestre poate să nu aibă unde scrie. */
export const WORKS = 42
export const CLOSED = 43
interface Stamp { electron: string; node: string; cli: string; env: Record<string, string>; lost: string }

export const where = () => (MAC ? path.join(process.env.THINKFOLD_USER || os.homedir(), 'Applications', 'Thinkfold.app') : at('app'))
export const exe = () => (MAC ? path.join(where(), 'Contents', 'MacOS', 'Thinkfold') : path.join(where(), WIN ? 'Thinkfold.exe' : 'thinkfold'))
const inner = (root: string) => (MAC ? path.join(root, 'Contents', 'Resources') : path.join(root, 'resources'))
const stamp = (): Stamp | null => { try { return JSON.parse(readFileSync(path.join(inner(where()), 'app', 'thinkfold.json'), 'utf8')) as Stamp } catch { return null } }

/** Arhiva pentru calculatorul ăsta. Sub Rosetta, Node se crede pe Intel, dar aplicația trebuie să fie cea rapidă. */
function build() {
  const arm = MAC && process.arch === 'x64' && run('/usr/sbin/sysctl', ['-in', 'sysctl.proc_translated']).out.trim() === '1'
  const name = `${process.platform}-${arm ? 'arm64' : process.arch}`
  const file = (electron.files as Record<string, { sha256: string; mb: number }>)[name]
  return file && { ...file, url: `https://github.com/electron/electron/releases/download/v${electron.version}/electron-v${electron.version}-${name}.zip` }
}
/** Câți MB se descarcă, sau 0 dacă e deja pusă. `null`: nu există pentru calculatorul ăsta. */
export const weight = () => (fresh() || process.env.THINKFOLD_ELECTRON ? 0 : build()?.mb ?? null)
export const has = () => !!stamp() && existsSync(exe())
/** E pusă și duce la pachetul ăsta, nu la alt Thinkfold de pe calculator. */
export const mine = () => has() && stamp()!.cli === CLI
const fresh = () => { const s = stamp(); return has() && s!.electron === electron.version && s!.cli === CLI && existsSync(s!.node) }

/** Aduce arhiva și îi verifică suma de control. O firmă o poate da de pe disc, prin THINKFOLD_ELECTRON: suma se verifică la fel. */
async function fetchZip(dir: string, tell: (percent: number) => void) {
  const b = build()
  if (!b) throw new Error(t('Nu există aplicație nativă pentru {system}.', 'There is no native app for {system}.', { system: `${process.platform} ${process.arch}` }))
  let zip = process.env.THINKFOLD_ELECTRON
  if (!zip) {
    zip = path.join(dir, 'electron.zip')
    try {
      // Fără octeți noi timp de 30 de secunde, legătura e moartă.
      const stop = new AbortController()
      let idle = setTimeout(() => stop.abort(), 30_000)
      const res = await fetch(b.url, { signal: stop.signal })
      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`)
      const all = Number(res.headers.get('content-length')) || b.mb * 1e6
      let got = 0
      const body = Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0])
      body.on('data', (d: Buffer) => { got += d.length; clearTimeout(idle); idle = setTimeout(() => stop.abort(), 30_000); tell(Math.min(100, Math.floor((got / all) * 100))) })
      try { await pipeline(body, createWriteStream(zip)) } finally { clearTimeout(idle) }
    } catch (e) { throw new Error(t('Nu am putut descărca aplicația de pe github.com: {why}', 'Couldn’t download the app from github.com: {why}', { why: (e as Error).message })) }
  }
  const sum = createHash('sha256')
  await pipeline(createReadStream(zip), sum)
  if (sum.digest('hex') !== b.sha256) throw new Error(t('Arhiva aplicației nu are suma de control așteptată, așa că nu am folosit-o.', 'The app archive doesn’t have the expected checksum, so I didn’t use it.'))
  return zip
}
const must = (file: string, args: string[], ms = 120_000) => { const r = run(file, args, ms); if (!r.ok) throw new Error(`${path.basename(file)}: ${(r.err || r.out).trim().slice(0, 300)}`) }

async function unpack(zip: string, to: string) {
  mkdirSync(to, { recursive: true })
  // `ditto` păstrează legăturile și semnăturile din pachetul de Mac.
  if (MAC) return must('/usr/bin/ditto', ['-x', '-k', zip, to])
  const { unzipSync } = await import('fflate')
  for (const [name, data] of Object.entries(unzipSync(readFileSync(zip)))) {
    const f = path.join(to, name)
    if (!f.startsWith(to + path.sep)) throw new Error(name)
    if (name.endsWith('/')) { mkdirSync(f, { recursive: true }); continue }
    mkdirSync(path.dirname(f), { recursive: true })
    writeFileSync(f, data)
  }
}

/** Numele, iconița și drepturile. Ce nu folosim (microfon, cameră, Bluetooth) nu rămâne nici ca întrebare. */
function dressMac(app: string, icon: string) {
  const c = (...p: string[]) => path.join(app, 'Contents', ...p)
  const plist = (file: string, set: Record<string, string>, drop: string[] = []) => {
    for (const [k, v] of Object.entries(set)) must('/usr/bin/plutil', ['-replace', k, '-string', v, file])
    for (const k of drop) run('/usr/bin/plutil', ['-remove', k, file])
  }
  renameSync(c('MacOS', 'Electron'), c('MacOS', 'Thinkfold'))
  const asks = readFileSync(c('Info.plist'), 'utf8').match(/NS\w+UsageDescription/g) ?? []
  plist(c('Info.plist'), {
    CFBundleName: 'Thinkfold', CFBundleDisplayName: 'Thinkfold', CFBundleExecutable: 'Thinkfold', CFBundleIdentifier: ID, CFBundleIconFile: 'thinkfold.icns',
    LSApplicationCategoryType: 'public.app-category.productivity',
  }, ['ElectronAsarIntegrity', ...asks])
  copyFileSync(icon, c('Resources', 'thinkfold.icns'))
  rmSync(c('Resources', 'electron.icns'), { force: true })
  for (const dir of readdirSync(c('Frameworks')).filter((n) => n.startsWith('Electron Helper'))) {
    const old = dir.replace(/\.app$/, '')
    const now = old.replace('Electron', 'Thinkfold')
    renameSync(c('Frameworks', dir), c('Frameworks', `${now}.app`))
    const h = (...p: string[]) => c('Frameworks', `${now}.app`, 'Contents', ...p)
    renameSync(h('MacOS', old), h('MacOS', now))
    plist(h('Info.plist'), { CFBundleName: now, CFBundleExecutable: now, CFBundleIdentifier: `${ID}.helper` })
  }
}

const MAIN = `import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { app, dialog } from 'electron'
const at = JSON.parse(readFileSync(path.join(import.meta.dirname, 'thinkfold.json'), 'utf8'))
Object.assign(process.env, at.env, { THINKFOLD_NODE: at.node })
try { await import(pathToFileURL(path.join(path.dirname(at.cli), 'desktop.mjs')).href) } catch (e) {
  console.error(e)
  await app.whenReady()
  dialog.showErrorBox('Thinkfold', at.lost)
  app.exit(1)
}
`

/** Închide aplicația, dacă merge, ca să nu îi schimbăm fișierele sub ea. Spune dacă era deschisă. Când se redeschide, revine la aceeași pagină. */
export function quit(): boolean {
  if (!has()) return false
  return run(exe(), ['--quit'], 20_000).code === CLOSED
}

/** Pune aplicația, o pornește o dată de probă și abia apoi o lasă în locul celei vechi. */
export async function add(env: [string, string][], icons: string, tell: (percent: number) => void = () => {}): Promise<{ was: boolean }> {
  if (fresh()) return { was: false }
  if (MAC && existsSync(where()) && !readFileSync(path.join(where(), 'Contents', 'Info.plist'), 'utf8').includes(ID)) throw new Error(t('{bundle} există deja și nu e al nostru.', '{bundle} already exists and is not ours.', { bundle: where() }))
  const parent = path.dirname(where())
  mkdirSync(parent, { recursive: true, ...(!MAC && { mode: 0o700 }) })
  // Lângă locul ei, pe același disc, ca mutarea de la sfârșit să fie dintr-o mișcare.
  const tmp = mkdtempSync(path.join(parent, '.thinkfold-'))
  try {
    const zip = await fetchZip(tmp, tell)
    const out = path.join(tmp, 'app')
    await unpack(zip, out)
    const root = MAC ? path.join(out, 'Electron.app') : out
    const file = MAC ? path.join(root, 'Contents', 'MacOS', 'Thinkfold') : path.join(root, path.basename(exe()))
    if (MAC) dressMac(root, path.join(icons, 'thinkfold.icns'))
    else {
      renameSync(path.join(root, WIN ? 'electron.exe' : 'electron'), file)
      if (!WIN) for (const f of [file, path.join(root, 'chrome-sandbox'), path.join(root, 'chrome_crashpad_handler')]) if (existsSync(f)) chmodSync(f, 0o755)
    }
    const res = path.join(inner(root), 'app')
    rmSync(path.join(inner(root), 'default_app.asar'), { force: true })
    mkdirSync(res, { recursive: true })
    writeFileSync(path.join(res, 'package.json'), JSON.stringify({ name: 'thinkfold', productName: 'Thinkfold', type: 'module', main: 'main.mjs' }) + '\n')
    writeFileSync(path.join(res, 'main.mjs'), MAIN)
    writeFileSync(path.join(res, 'thinkfold.json'), JSON.stringify({
      electron: electron.version, node: node(), cli: CLI, env: Object.fromEntries(env),
      lost: t('Nu mai găsesc pachetul Thinkfold. Instalează-l din nou cu `npm install -g thinkfold`, apoi rulează `thinkfold setup`.', 'I can’t find the Thinkfold package anymore. Install it again with `npm install -g thinkfold`, then run `thinkfold setup`.'),
    } satisfies Stamp, null, 2) + '\n')
    // Am schimbat nume și fișiere, deci semnătura veche nu mai e bună. Una locală ajunge: aplicația nu vine de pe internet gata făcută.
    if (MAC) must('/usr/bin/codesign', ['--force', '--deep', '--sign', '-', root])
    const test = run(file, ['--check'], 45_000)
    if (test.code !== WORKS) throw new Error(t('Aplicația nativă nu pornește pe calculatorul ăsta: {why}', 'The native app doesn’t start on this computer: {why}', { why: (test.err || test.out).trim().split('\n').at(-1)?.slice(0, 300) || '?' }))
    const was = quit()
    rmSync(where(), { recursive: true, force: true })
    renameSync(root, where())
    // Altfel Finder și Dock țin minte vechea iconiță, ascunsă din Dock.
    if (MAC && !process.env.THINKFOLD_USER) run('/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister', ['-f', where()])
    return { was }
  } finally { rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }) }
}
export function remove() {
  if (!stamp()) return
  quit()
  rmSync(where(), { recursive: true, force: true, maxRetries: 5 })
}
/** Ce ține minte fereastra: mărimea, locul și datele paginii. Nu notițe. */
export const forget = () => { rmSync(path.join(home(), 'window'), { recursive: true, force: true, maxRetries: 5 }); rmSync(at('window.json'), { force: true }) }
