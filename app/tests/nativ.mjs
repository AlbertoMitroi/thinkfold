// Aplicația nativă, ca la om: se instalează din pachetul construit, într-un cont inventat, apoi se folosește fereastra adevărată.
// Arhiva Electron vine de pe github.com, sau din THINKFOLD_ELECTRON ori din memoria locală a lui `install-electron`, dacă sunt.
import assert from 'node:assert/strict'
import { execFile, spawnSync } from 'node:child_process'
import { existsSync, globSync, promises as fs, readFileSync } from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { _electron } from 'playwright'

const WIN = process.platform === 'win32'
const MAC = process.platform === 'darwin'
const app = path.join(import.meta.dirname, '..')
const cli = path.join(app, 'pachet', 'thinkfold', 'cli', 'thinkfold.mjs')
const { version } = JSON.parse(readFileSync(path.join(app, 'cli/electron.json'), 'utf8'))
const home = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold fereastra ')))
const at = (...p) => path.join(home, ...p)
const PORT = await new Promise((ok) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)) }) })
const local = process.env.THINKFOLD_ELECTRON ?? globSync(path.join(os.homedir(), 'Library/Caches/electron/*', `electron-v${version}-darwin-${process.arch}.zip`))[0]
const env = { ...process.env, HOME: home, USERPROFILE: home, THINKFOLD_USER: home, THINKFOLD_HOME: at('.thinkfold'), THINKFOLD_VAULT: at('Notițe'), THINKFOLD_PORT: String(PORT), THINKFOLD_LANG: 'ro', THINKFOLD_TAILSCALE: '', ...(local && { THINKFOLD_ELECTRON: local }) }
const run = (args, more = {}) => spawnSync(process.execPath, [cli, ...args], { env: { ...env, ...more }, encoding: 'utf8', timeout: 180_000 })
const tf = (args, more) => { const r = run(args, more); assert.equal(r.status, 0, `thinkfold ${args.join(' ')}\n${r.stdout}${r.stderr}`); return r.stdout }
const where = MAC ? at('Applications/Thinkfold.app') : at('.thinkfold/app')
const exe = MAC ? path.join(where, 'Contents/MacOS/Thinkfold') : path.join(where, WIN ? 'Thinkfold.exe' : 'thinkfold')
/** Aplicația nativă, nu iconița simplă: pe discul unui Mac, `thinkfold` și `Thinkfold` sunt același nume. */
const native = () => existsSync(path.join(where, MAC ? 'Contents/Resources' : 'resources', 'app/thinkfold.json'))
const until = async (what, test) => { for (let i = 0; i < 80; i++) { if (await test()) return; await new Promise((r) => setTimeout(r, 100)) } throw new Error(`nu s-a întâmplat: ${what}`) }

let bad = 0
const step = async (name, job) => { try { await job(); console.log('✓', name) } catch (e) { bad++; console.error('✗', name, '\n ', e.stack?.split('\n').slice(0, 24).join('\n  '), '\n ', await seen()) } }
/** Ce a lăsat o mutare făcută în fundal, ca o picare de pe alt calculator să se înțeleagă din prima. */
const state = () => {
  const file = (f) => { try { return readFileSync(at('.thinkfold', f), 'utf8').trim() } catch (e) { return e.code } }
  const link = WIN && spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', "$p=[Environment]::GetFolderPath('Programs'); $l=[IO.Path]::Combine($p,'Thinkfold.lnk'); \"programe: [$p] scurtatura: $(Test-Path $l) argumente: $((New-Object -ComObject WScript.Shell).CreateShortcut($l).Arguments)\""], { env, cwd: home, encoding: 'utf8', timeout: 90_000 })
  return [`cli: ${cli}`, `config: ${file('config.json')}`, `update.json: ${file('update.json')}`, `update.log: ${file('update.log')}`, ...(link ? [link.stdout + link.stderr] : [])].join('\n')
}
/** Scurtătura din meniul Start, citită de Windows, nu de noi. */
const LINK = at('AppData', 'Roaming', 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'Thinkfold.lnk')
const link = () => {
  assert.ok(existsSync(LINK), 'scurtătura lipsește din meniul Start')
  const r = spawnSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', `$s=(New-Object -ComObject WScript.Shell).CreateShortcut('${LINK}'); $s.TargetPath; $s.Arguments`], { env, encoding: 'utf8', timeout: 90_000 })
  const [to = '', args = ''] = r.stdout.split(/\r?\n/); return { to: path.basename(to).toLowerCase(), args }
}
let el, page
/** Chromium aruncă tastele venite înainte de prima desenare, când nici omul nu vede încă nimic. */
const drawn = () => page.evaluate(() => performance.getEntriesByName('first-contentful-paint').length > 0)
/** Ce era pe ecran când un pas nu a trecut, ca să nu fie nevoie de o a doua rulare. */
const seen = () => page?.evaluate(() => JSON.stringify({ pagina: location.pathname, focus: document.hasFocus(), activ: document.activeElement?.tagName, căsuțe: [...document.querySelectorAll('dialog.layer')].map((d) => `${d.ariaLabel}: ${d.open ? 'deschisă' : 'închisă'}`) })).catch(() => 'fereastra nu răspunde')
const launch = async () => { el = await _electron.launch({ executablePath: exe, env, timeout: 40_000 }); page = await el.firstWindow(); page.setDefaultTimeout(8000); await page.waitForSelector('.side .item'); await until('se desenează', drawn) }
const menu = (label) => el.evaluate(({ Menu }, label) => { const all = Menu.getApplicationMenu().items.flatMap((m) => m.submenu.items); const it = all.find((i) => i.label === label); if (!it) throw new Error('Nu e în meniu: ' + label); it.click() }, label)
const visible = () => el.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().map((w) => w.isVisible()))

try {
  if (MAC) await fs.mkdir(at('Applications'))
  await step('o arhivă schimbată e refuzată, iar Thinkfold rămâne pe fereastra de browser', async () => {
    await fs.writeFile(at('fals.zip'), 'nu e Electron')
    const r = run(['setup', '--yes', '--no-open', '--no-service', '--connect', 'none'], { THINKFOLD_ELECTRON: at('fals.zip') })
    assert.equal(r.status, 3, r.stdout + r.stderr); assert.match(r.stdout, /suma de control/); assert.match(r.stdout, /thinkfold app on/)
    assert.ok(!native()); assert.match(tf(['app']), /fereastră de browser/)
    if (MAC) assert.match(readFileSync(path.join(where, 'Contents/Info.plist'), 'utf8'), /LSUIElement/)
    if (WIN) { assert.ok(!existsSync('Thinkfold.lnk'), 'scurtătura a ajuns în folderul din care a pornit comanda'); const l = link(); assert.equal(l.to, 'conhost.exe'); assert.ok(l.args.includes(cli), l.args) }
  })
  await step('de la 0.1.0, `thinkfold update` ajunge: aplicația se pune, lansatorul vechi dispare, notițele rămân', async () => {
    // Ce lasă în urmă 0.1.0: fără versiune ținută minte, cu lansatorul spre browser, plus o pornire automată și un asistent rămase la un pachet șters.
    const conf = JSON.parse(readFileSync(at('.thinkfold/config.json'), 'utf8')); delete conf.version; delete conf.app; await fs.writeFile(at('.thinkfold/config.json'), JSON.stringify(conf))
    const lost = '/nu/mai/e/lib/node_modules/thinkfold/cli/thinkfold.mjs', plist = at('Library/LaunchAgents/app.thinkfold.plist')
    if (MAC) { await fs.mkdir(path.dirname(plist), { recursive: true }); await fs.writeFile(plist, `<plist><string>/usr/bin/node</string><string>${lost}</string></plist>`) }
    await fs.mkdir(at('.cursor')); await fs.writeFile(at('.cursor/mcp.json'), JSON.stringify({ mcpServers: { thinkfold: { command: 'node', args: [lost, 'mcp'] }, altul: { command: 'x' } } }))
    await fs.writeFile(at('Notițe/Notes/A mea.md'), 'neatinsă\n'); const mine = (await fs.stat(at('Notițe/Notes/A mea.md'))).mtimeMs
    // Exact ce face `update` din 0.1.0 după npm: pornește serverul, cel mult un minut, apoi cere versiunea și o pune în propoziția lui.
    tf(['stop']); const t0 = Date.now(); tf(['start']); assert.ok(Date.now() - t0 < 20_000, 'nu așteaptă după descărcare')
    assert.match(tf(['--version']).trim(), /^\d+\.\d+\.\d+(\. Thinkfold devine acum o aplicație)?/)
    for (let i = 0; i < 600 && !JSON.parse(readFileSync(at('.thinkfold/config.json'), 'utf8')).version; i++) await new Promise((r) => setTimeout(r, 100))
    if (!native()) await new Promise((r) => setTimeout(r, 1500)); assert.ok(native(), state()); assert.equal(tf(['--version']).trim().split('.').length, 3)
    if (MAC) { assert.doesNotMatch(readFileSync(path.join(where, 'Contents/Info.plist'), 'utf8'), /LSUIElement/); const old = path.join(where, 'Contents/MacOS'); assert.deepEqual(await fs.readdir(old), ['Thinkfold']); assert.ok(readFileSync(plist, 'utf8').includes(cli)) }
    const cursor = JSON.parse(readFileSync(at('.cursor/mcp.json'), 'utf8')).mcpServers; assert.ok(cursor.thinkfold.args.includes(cli)); assert.deepEqual(cursor.altul, { command: 'x' })
    assert.equal(readFileSync(at('Notițe/Notes/A mea.md'), 'utf8'), 'neatinsă\n'); assert.equal((await fs.stat(at('Notițe/Notes/A mea.md'))).mtimeMs, mine)
    assert.equal(JSON.parse(readFileSync(at('.thinkfold/update.json'), 'utf8')).seen, false)
    if (WIN) assert.deepEqual(link(), { to: 'thinkfold.exe', args: '' })
    // Se deschide singură.
    for (let i = 0; i < 300 && !existsSync(at('.thinkfold/window.json')); i++) await new Promise((r) => setTimeout(r, 100)); assert.ok(existsSync(at('.thinkfold/window.json')), `fereastra nu s-a deschis\n${state()}`); assert.equal(spawnSync(exe, ['--quit'], { env, timeout: 30_000 }).status, 43)
    tf(['app', 'off']); assert.ok(!native())
    // Cine a ales browserul rămâne cu el și după o actualizare.
    const c = JSON.parse(readFileSync(at('.thinkfold/config.json'), 'utf8')); assert.equal(c.app, false); await fs.writeFile(at('.thinkfold/config.json'), JSON.stringify({ ...c, version: '0.1.9' }))
    tf(['settle']); assert.ok(!native()); if (MAC) await fs.rm(plist)
  })
  await step('se pune cu `thinkfold app on` și nu lasă nimic în urmă', async () => {
    tf(['app', 'on']); assert.ok(native())
    const rest = await fs.readdir(path.dirname(where)); assert.deepEqual(rest.filter((f) => f.startsWith('.thinkfold-')), [])
    if (!MAC) return
    const plist = readFileSync(path.join(where, 'Contents/Info.plist'), 'utf8')
    assert.doesNotMatch(plist, /LSUIElement|UsageDescription|<string>Electron<\/string>/)
    const sign = spawnSync('codesign', ['--verify', '--deep', '--strict', where], { encoding: 'utf8' }); assert.equal(sign.status, 0, sign.stderr)
  })
  await step('pornește singură serverul oprit și intră fără cod', async () => {
    tf(['stop']); await launch()
    assert.equal(page.url(), `http://127.0.0.1:${PORT}/acasa`); assert.equal(await page.locator('.door').count(), 0)
    assert.equal(await el.evaluate(({ app }) => app.getName()), 'Thinkfold')
  })
  await step('pagina nu are nimic din Node și nu poate deschide ferestre sau alte site-uri', async () => {
    // Întâi se opresc linkurile, apoi se cere unul: altfel testul ar deschide browserul adevărat al omului.
    await el.evaluate(({ shell }) => { globalThis.sent = []; shell.openExternal = async (u) => { globalThis.sent.push(u) } })
    assert.deepEqual(await page.evaluate(() => [typeof process, typeof require, window.open('https://example.com/a') === null, window.open('file:///etc/passwd') === null]), ['undefined', 'undefined', true, true])
    await until('linkurile pleacă în browser', async () => (await el.evaluate(() => globalThis.sent)).length > 0)
    assert.deepEqual(await el.evaluate(() => globalThis.sent), ['https://example.com/a'])
  })
  await step('meniul deschide căsuțele și paginile aplicației', async () => {
    for (const [label, holds] of [['Notiță nouă', 'Cum se numește?'], ['Caută', 'Caută']]) {
      await menu(label); await page.waitForSelector(`dialog.layer input[placeholder*="${holds}"]`); await page.keyboard.press('Escape'); await until('se închide', async () => !(await page.locator('dialog.layer').count()))
    }
    await menu('Azi'); await until('azi', () => page.url().endsWith('/azi'))
    await menu('Pe telefon'); await page.waitForSelector('#telefon'); await until('se vede secțiunea', () => page.evaluate(() => { const r = document.querySelector('#telefon').getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }))
    await menu('Înapoi'); await until('înapoi', () => page.url().endsWith('/azi'))
  })
  await step('o scurtătură ajunsă și din pagină, și din meniu contează o singură dată', async () => {
    const open = (...how) => page.evaluate(async (how) => {
      const keys = (key) => dispatchEvent(new KeyboardEvent('keydown', { key, metaKey: true, bubbles: true, cancelable: true })), wait = (n) => new Promise((r) => setTimeout(r, n))
      for (const h of how) h === 'menu' ? dispatchEvent(new CustomEvent('thinkfold', { detail: 'find' })) : keys(h)
      await wait(300); const n = document.querySelectorAll('dialog.layer').length; if (n) { keys('k'); await wait(200); if (document.querySelector('dialog.layer')) { keys('j'); await wait(200) } } return n
    }, how)
    assert.equal(await open('k', 'menu'), 1); assert.equal(await open('menu', 'k'), 1); assert.equal(await page.locator('dialog.layer').count(), 0)
  })
  await step('caută în pagină, apoi închide căsuța', async () => {
    await menu('Setări'); await page.waitForSelector('#telefon')
    await menu('Caută în pagină'); await until('căsuța', () => el.windows().length === 2)
    const box = el.windows().find((w) => w !== page)
    await box.locator('#q').fill('telefon'); await until('numără', async () => /^1\/\d+$/.test(await box.locator('#n').textContent()))
    // Căsuța dispare chiar sub tastă, deci Playwright nu mai are cui să îi spună că a apăsat-o.
    await box.keyboard.press('Escape').catch(() => {}); await until('se închide', () => el.windows().length === 1)
  })
  await step('`thinkfold lock` nu lasă omul pe dinafară pe calculatorul lui', async () => {
    tf(['lock']); assert.equal(await page.evaluate(() => fetch('/api/vault').then((r) => r.status)), 401)
    // A doua pornire a aplicației doar o aduce în față pe prima.
    assert.equal(spawnSync(exe, [], { env, timeout: 20_000 }).status, 0)
    await until('intră din nou', async () => (await page.evaluate(() => fetch('/api/vault').then((r) => r.status))) === 200)
    assert.equal((await visible()).length, 1)
  })
  if (MAC) await step('nu vorbește cu nimeni din afara calculatorului', () => {
    const pids = spawnSync('pgrep', ['-f', where], { encoding: 'utf8' }).stdout.trim().split('\n'); assert.ok(pids.length > 2)
    const out = spawnSync('lsof', ['-nP', '-a', '-i', '-p', pids.join(',')], { encoding: 'utf8' }).stdout.split('\n').slice(1).filter((l) => l && !/127\.0\.0\.1/.test(l))
    assert.deepEqual(out, [])
  })
  if (MAC) await step('fereastra închisă se ascunde și se redeschide unde era', async () => {
    await el.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].close()); assert.deepEqual(await visible(), [false])
    await el.evaluate(({ app }) => { app.emit('activate') }); await until('apare', async () => (await visible())[0]); assert.match(page.url(), /\/setari/)
  })
  // La urmă: după o navigare oprită, Playwright o așteaptă la nesfârșit în pagina asta.
  await step('o legătură spre alt site nu scoate fereastra din Thinkfold', async () => {
    const now = () => el.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.getURL())
    const before = await now()
    await el.evaluate(({ BrowserWindow }) => { void BrowserWindow.getAllWindows()[0].webContents.executeJavaScript(`location.href = 'https://example.com/b'`) })
    await until('pleacă în browser', async () => (await el.evaluate(() => globalThis.sent)).includes('https://example.com/b')); assert.equal(await now(), before)
  })
  await step('se închide la cerere, iar locul ferestrei rămâne ținut minte', async () => {
    const gone = new Promise((ok) => el.process().once('exit', ok))
    const r = spawnSync(exe, ['--quit'], { env, timeout: 30_000 }); assert.equal(r.status, 43); await gone; el = null
    const kept = JSON.parse(await fs.readFile(at('.thinkfold/window.json'), 'utf8')); assert.ok(kept.width > 400 && kept.height > 400)
    assert.equal(spawnSync(exe, ['--quit'], { env, timeout: 30_000 }).status, 0)
  })
  await step('o actualizare redeschide fereastra cu versiunea nouă, la aceeași pagină', async () => {
    await launch(); await menu('Setări'); await until('setări', () => page.url().includes('/setari'))
    const c = JSON.parse(readFileSync(at('.thinkfold/config.json'), 'utf8')); await fs.writeFile(at('.thinkfold/config.json'), JSON.stringify({ ...c, version: '0.1.9' }))
    const gone = new Promise((ok) => el.process().once('exit', ok)), kept = () => JSON.parse(readFileSync(at('.thinkfold/window.json'), 'utf8')); let was
    const done = new Promise((ok, bad) => execFile(process.execPath, [cli, 'settle'], { env, timeout: 60_000 }, (e, out, err) => (e ? bad(new Error(out + err)) : ok())))
    await gone; was = kept().page; el = null; await done; assert.equal(was, '/setari')
    // Pagina ținută minte se folosește o singură dată.
    await until('s-a redeschis', () => !('page' in kept())); assert.equal(spawnSync(exe, ['--quit'], { env, timeout: 30_000 }).status, 43)
  })
  await step('`app off` întoarce fereastra de browser, iar dezinstalarea ia și aplicația', async () => {
    tf(['app', 'off']); assert.ok(!native()); assert.ok(!existsSync(at('.thinkfold/window')))
    tf(['app', 'on']); tf(['uninstall', '--yes'])
    assert.ok(!existsSync(where)); assert.ok(!existsSync(at('.thinkfold')), 'a rămas .thinkfold'); assert.ok(existsSync(at('Notițe')))
    if (WIN) assert.ok(!existsSync(LINK), 'a rămas scurtătura din meniul Start')
  })
} finally {
  await el?.close().catch(() => {})
  run(['stop'])
  await fs.rm(home, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
}
if (bad) { console.error(`\n${bad} nu au trecut.`); process.exit(1) }
