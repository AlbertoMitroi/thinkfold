import { execFile } from 'node:child_process'
import path from 'node:path'
import { BrowserWindow, Menu, type MenuItemConstructorOptions, WebContentsView, app, dialog, nativeTheme, screen, session, shell } from 'electron'
import pkg from '../package.json'
import { lang, t } from '../src/core/lang'
import { at, load as read, save } from '../src/server/config'
import { cliLang, talk } from '../src/server/lang'
import { COOKIE, key, ticket } from '../src/server/pass'
import { CLI, url, who } from './app'
import { CLOSED, WORKS } from './native'

/**
 * Fereastra nativă. Arată aceleași pagini, de la același server local, dar ca aplicație de sine stătătoare: iconiță, meniu, taste, clic dreapta.
 * Pagina nu primește nimic din Node: e închisă în cutia ei, ca într-un browser. Meniul îi vorbește printr-un singur eveniment, `thinkfold`.
 */
const MAC = process.platform === 'darwin'
const ICON = path.join(path.dirname(CLI), '..', 'icons', process.platform === 'win32' ? 'thinkfold.ico' : 'thinkfold.png')
const PAPER = () => (nativeTheme.shouldUseDarkColors ? '#17283c' : '#e3f1ff')

app.setName('Thinkfold')
app.setPath('userData', at('window'))
app.setAppUserModelId('app.thinkfold.local')
// Nicio cerere către alte servere, nici din partea lui Chromium.
for (const s of ['disable-background-networking', 'disable-component-update', 'disable-domain-reliability', 'no-pings']) app.commandLine.appendSwitch(s)

let win: BrowserWindow | null = null
let quitting = false
/** O actualizare ne închide ca să ne redeschidă: atunci ținem minte și pagina. */
let again = false
let find = () => {}

if (process.argv.includes('--check')) void app.whenReady().then(async () => {
  // Proba de la instalare: o fereastră nevăzută care chiar desenează o pagină.
  const w = new BrowserWindow({ show: false, webPreferences: { sandbox: true } })
  await w.loadURL('data:text/html,<title>ok</title>')
  app.exit((await w.webContents.executeJavaScript('document.title')) === 'ok' ? WORKS : 1)
}).catch((e: unknown) => { console.error(e); app.exit(1) })
else if (process.argv.includes('--quit')) void closeOther()
else if (!app.requestSingleInstanceLock()) app.exit(0)
else run()

/** Îi cere celeilalte ferestre să se închidă și așteaptă până a ieșit de tot. */
async function closeOther() {
  if (app.requestSingleInstanceLock({ quit: true })) return app.exit(0)
  for (let i = 0; i < 100; i++) { await new Promise((r) => setTimeout(r, 150)); if (app.requestSingleInstanceLock({ quit: true })) return app.exit(CLOSED) }
  app.exit(1)
}

function run() {
  app.on('second-instance', (_, __, ___, data) => { if ((data as { quit?: boolean } | null)?.quit) { again = true; void keep().finally(() => app.quit()) } else void show() })
  app.on('activate', () => void show())
  app.on('before-quit', () => { quitting = true })
  app.on('window-all-closed', () => app.quit())
  app.on('web-contents-created', (_, wc) => {
    // Un link spre afară se deschide în browserul omului. Fereastra asta rămâne la Thinkfold.
    wc.setWindowOpenHandler(({ url: to }) => { outside(to); return { action: 'deny' } })
    wc.on('will-navigate', (e) => { if (!ours(e.url)) { e.preventDefault(); outside(e.url) } })
    wc.on('will-attach-webview', (e) => e.preventDefault())
  })
  void app.whenReady().then(async () => {
    const may = new Set(['clipboard-read', 'clipboard-sanitized-write', 'fullscreen'])
    session.defaultSession.setPermissionRequestHandler((wc, what, ok) => ok(may.has(what) && ours(wc.getURL())))
    session.defaultSession.setPermissionCheckHandler((_, what, from) => may.has(what) && ours(from))
    await talk(cliLang())
    menus()
    await show()
  })
}
const ours = (to: string) => { try { return new URL(to).origin === url() } catch { return false } }
const outside = (to: string) => { if (/^(https?|mailto):/i.test(to) && !ours(to)) void shell.openExternal(to) }

/** Pornește serverul dacă e oprit și lasă fereastra înăuntru. Cheia pleacă abia după ce serverul a dovedit că o știe și el. */
async function enter() {
  if ((await who()).is !== 'mine') {
    const err = await new Promise<string>((ok) => execFile(process.env.THINKFOLD_NODE || 'node', [CLI, 'start'], { timeout: 60_000, windowsHide: true }, (e, _, text) => ok(e ? text.trim() || e.message : '')))
    if ((await who()).is !== 'mine') throw new Error(err || t('Thinkfold nu a pornit. Motivul e în {x}.', 'Thinkfold didn’t start. The reason is in {x}.', { x: at('server.log') }))
  }
  // Fără dată de expirare: intrarea stă în memorie, nu pe disc.
  await session.defaultSession.cookies.set({ url: url(), name: COOKIE, value: ticket(key(true)!), path: '/', httpOnly: true, sameSite: 'strict' })
}
/** Un „nu a mers” cu două ieșiri. Întoarce `true` când omul vrea să mai încerce. */
async function sorry(e: unknown) {
  const { response } = await dialog.showMessageBox({ type: 'error', message: t('Thinkfold nu a putut porni', 'Thinkfold couldn’t start'), detail: (e as Error).message, buttons: [t('Mai încearcă', 'Try again'), t('Închide', 'Close')], defaultId: 0, cancelId: 1 })
  return response === 0
}
async function inside(): Promise<boolean> {
  for (;;) try { await enter(); return true } catch (e) { if (!(await sorry(e))) { app.quit(); return false } }
}

interface Kept { x?: number; y?: number; width: number; height: number; max?: boolean; paper?: string; /** Unde era omul când o actualizare a închis fereastra. */ page?: string }
function kept(): Kept {
  let k: Kept = { width: 1280, height: 860 }
  try { k = { ...k, ...(JSON.parse(read('window.json') ?? '{}') as Kept) } } catch {}
  // Monitorul pe care stătea poate să nu mai fie.
  const seen = k.x !== undefined && k.y !== undefined && screen.getAllDisplays().some(({ workArea: a }) => k.x! + k.width > a.x + 80 && k.x! < a.x + a.width - 80 && k.y! >= a.y - 10 && k.y! < a.y + a.height - 80)
  if (!seen) { delete k.x; delete k.y }
  return k
}
async function keep() {
  if (!win || win.isDestroyed()) return
  const { pathname, hash, origin } = URL.canParse(win.webContents.getURL()) ? new URL(win.webContents.getURL()) : { pathname: '', hash: '', origin: '' }
  const paper = await win.webContents.executeJavaScript(`getComputedStyle(document.querySelector('.main') ?? document.body).backgroundColor`).catch(() => undefined) as string | undefined
  if (!win || win.isDestroyed()) return
  save('window.json', JSON.stringify({ ...win.getNormalBounds(), max: win.isMaximized(), paper: paper && /^rgb\(/.test(paper) ? paper : undefined, page: again && origin === url() ? pathname + hash : undefined } satisfies Kept) + '\n')
}

let opening: Promise<void> | null = null
const show = () => (opening ??= open().finally(() => { opening = null }))
async function open() {
  if (win) {
    if (win.isMinimized()) win.restore()
    win.show()
    // Serverul poate fi altul între timp, iar `thinkfold lock` schimbă cheia.
    await inside()
    return
  }
  const { paper, max, page, ...bounds } = kept()
  const w = (win = new BrowserWindow({
    ...bounds, minWidth: 480, minHeight: 520, show: false, title: 'Thinkfold', backgroundColor: paper ?? PAPER(),
    ...(MAC ? { titleBarStyle: 'hiddenInset' as const, trafficLightPosition: { x: 19, y: 24 } } : { icon: ICON, autoHideMenuBar: true }),
    // Corectorul de pe Windows și Linux își descarcă dicționarele de la Google, deci rămâne oprit acolo. Cel de pe Mac e al sistemului.
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, spellcheck: MAC },
  }))
  if (max) w.maximize()
  if (process.platform === 'win32') w.setAppDetails({ appId: 'app.thinkfold.local', appIconPath: ICON, relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: 'Thinkfold' })
  w.once('ready-to-show', () => w.show())
  // Dacă serverul abia pornește, omul vede fereastra, nu nimic.
  const late = setTimeout(() => { if (!w.isDestroyed()) w.show() }, 600)
  w.on('close', (e) => {
    void keep()
    // Pe Mac, o fereastră închisă doar se ascunde: aplicația rămâne în Dock și se redeschide pe loc, unde era.
    if (!MAC || quitting) return
    e.preventDefault()
    if (w.isFullScreen()) { w.once('leave-full-screen', () => w.hide()); w.setFullScreen(false) } else w.hide()
  })
  w.on('closed', () => { clearTimeout(late); if (win === w) win = null })
  if (MAC) for (const [e, v] of [['enter-full-screen', 'mac-full'], ['leave-full-screen', 'mac']] as const) w.on(e as 'enter-full-screen', () => void w.webContents.executeJavaScript(`document.documentElement.dataset.shell = '${v}'`).catch(() => {}))

  const wc = w.webContents
  wc.on('did-fail-load', (_, code, __, to, main) => { if (main && code !== -3 && !quitting) void inside().then((ok) => { if (ok && !w.isDestroyed()) void w.loadURL(ours(to) ? to : `${url()}/acasa`).catch(() => {}) }) })
  wc.on('render-process-gone', (_, d) => { if (d.reason !== 'clean-exit' && !quitting) wc.reload() })
  // Limba se alege din Setări, iar pagina se reîncarcă: atunci se schimbă și meniul.
  wc.on('did-finish-load', () => { const now = cliLang(); if (now !== lang()) void talk(now).then(menus); void keep() })
  wc.on('context-menu', (_, p) => rightClick(w, p))
  finder(w)
  if (await inside()) await w.loadURL(url() + (page && /^\/(?!\/)/.test(page) ? page : '/acasa')).catch(() => {})
}

/** Spune paginii ce s-a ales din meniu: `new`, `capture`, `find`, `side` sau o adresă a ei. */
async function tell(what: string) {
  if (!win || !win.isVisible()) await show()
  await win?.webContents.executeJavaScript(`dispatchEvent(new CustomEvent('thinkfold', { detail: ${JSON.stringify(what)} }))`).catch(() => {})
}

function menus() {
  const go = (label: string, to: string, accelerator?: string): MenuItemConstructorOptions => ({ label, accelerator, click: () => void tell(to) })
  const line: MenuItemConstructorOptions = { type: 'separator' }
  const note = go(t('Notiță nouă', 'New note'), 'new', 'CmdOrCtrl+N')
  const quick = go(t('Notează repede', 'Quick note'), 'capture', 'CmdOrCtrl+J')
  const today = go(t('Azi', 'Today'), '/azi', 'CmdOrCtrl+T')
  const settings = go(t('Setări', 'Settings'), '/setari', 'CmdOrCtrl+,')
  const phone = go(t('Pe telefon', 'On your phone'), '/setari#telefon')
  const newer = go(t('Caută o versiune nouă', 'Check for updates'), '/setari#actualizare')
  const news = go(t('Ce e nou', 'What’s new'), '/setari#noutati')
  const quit: MenuItemConstructorOptions = { label: t('Închide Thinkfold', 'Quit Thinkfold'), role: 'quit' }
  const back = (label: string, step: -1 | 1, accelerator: string): MenuItemConstructorOptions => ({ label, accelerator, click: () => { const h = win?.webContents.navigationHistory; if (step < 0) h?.goBack(); else h?.goForward() } })
  app.setAboutPanelOptions({ applicationName: 'Thinkfold', applicationVersion: pkg.version, version: '', website: 'https://thinkfold.app' })
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(MAC ? [{ label: 'Thinkfold', submenu: [
      { label: t('Despre Thinkfold', 'About Thinkfold'), role: 'about' }, newer, line, settings, phone, line,
      { label: t('Ascunde Thinkfold', 'Hide Thinkfold'), role: 'hide' }, { label: t('Ascunde celelalte', 'Hide others'), role: 'hideOthers' }, { label: t('Arată tot', 'Show all'), role: 'unhide' }, line, quit,
    ] } satisfies MenuItemConstructorOptions] : []),
    { label: t('Fișier', 'File'), submenu: [
      note, quick, line,
      go(t('Caută', 'Search'), 'find', 'CmdOrCtrl+K'), line,
      { label: t('Tipărește', 'Print'), accelerator: 'CmdOrCtrl+P', click: () => win?.webContents.print() },
      { label: t('Închide fereastra', 'Close window'), role: 'close' },
      ...(MAC ? [] : [line, settings, phone, newer, line, quit]),
    ] },
    { label: t('Editare', 'Edit{@menu}'), submenu: [
      { label: t('Anulează', 'Undo'), role: 'undo' }, { label: t('Refă', 'Redo'), role: 'redo' }, line,
      { label: t('Taie', 'Cut'), role: 'cut' }, { label: t('Copiază', 'Copy'), role: 'copy' }, { label: t('Lipește', 'Paste'), role: 'paste' }, { label: t('Selectează tot', 'Select all'), role: 'selectAll' }, line,
      { label: t('Caută în pagină', 'Find in page'), accelerator: 'CmdOrCtrl+F', click: () => find() },
    ] },
    { label: t('Vizualizare', 'View{@menu}'), submenu: [
      go(t('Acasă', 'Home'), '/acasa', 'CmdOrCtrl+Shift+H'), today, go(t('Calendar', 'Calendar'), '/zile'), line,
      go(t('Arată sau ascunde bara laterală', 'Show or hide the sidebar'), 'side', 'CmdOrCtrl+\\'), line,
      back(t('Înapoi', 'Back'), -1, 'CmdOrCtrl+['), back(t('Înainte', 'Forward'), 1, 'CmdOrCtrl+]'), line,
      { label: t('Mărește', 'Zoom in'), role: 'zoomIn' }, { label: t('Micșorează', 'Zoom out'), role: 'zoomOut' }, { label: t('Mărimea normală', 'Actual size'), role: 'resetZoom' }, line,
      { label: t('Reîncarcă', 'Reload'), role: 'reload' }, { label: t('Pe tot ecranul', 'Full screen'), role: 'togglefullscreen' },
    ] },
    ...(MAC ? [{ label: t('Fereastră', 'Window'), role: 'windowMenu', submenu: [{ label: t('Pune în Dock', 'Minimize'), role: 'minimize' }, { label: t('Potrivește mărimea', 'Zoom{@window}'), role: 'zoom' }] } satisfies MenuItemConstructorOptions] : []),
    { label: t('Ajutor', 'Help'), role: 'help', submenu: [news, { label: t('Ajutor Thinkfold', 'Thinkfold help'), click: () => void shell.openExternal(lang() === 'en' ? 'https://thinkfold.app/ajutor' : `https://thinkfold.app/${lang()}/ajutor`) }] },
  ]))
  if (MAC) app.dock?.setMenu(Menu.buildFromTemplate([note, quick, today].map(({ label, click }) => ({ label, click }))))
}

function rightClick(w: BrowserWindow, p: Electron.ContextMenuParams) {
  const wc = w.webContents
  const can = p.editFlags
  const items: MenuItemConstructorOptions[] = [
    ...p.dictionarySuggestions.slice(0, 5).map((word) => ({ label: word, click: () => wc.replaceMisspelling(word) })),
    ...(p.dictionarySuggestions.length ? [{ type: 'separator' as const }] : []),
    ...(p.linkURL && !ours(p.linkURL) ? [{ label: t('Copiază legătura', 'Copy link'), click: () => void wc.executeJavaScript(`navigator.clipboard.writeText(${JSON.stringify(p.linkURL)})`).catch(() => {}) }] : []),
    ...(p.isEditable ? [{ label: t('Taie', 'Cut'), role: 'cut' as const, enabled: can.canCut }] : []),
    ...(p.isEditable || p.selectionText ? [{ label: t('Copiază', 'Copy'), role: 'copy' as const, enabled: can.canCopy }] : []),
    ...(p.isEditable ? [{ label: t('Lipește', 'Paste'), role: 'paste' as const, enabled: can.canPaste }, { label: t('Selectează tot', 'Select all'), role: 'selectAll' as const }] : []),
  ]
  if (items.length) Menu.buildFromTemplate(items).popup({ window: w })
}

/** Căutarea în pagină (⌘F). Căsuța e o pagină a noastră, fără drepturi: ce scrii ajunge aici prin titlul ei. */
function finder(w: BrowserWindow) {
  let box: WebContentsView | null = null
  let last = ''
  const place = () => box?.setBounds({ x: w.getContentBounds().width - 356, y: 70, width: 336, height: 48 })
  const shut = () => {
    if (!box) return
    w.webContents.stopFindInPage('keepSelection')
    w.contentView.removeChildView(box); box.webContents.close(); box = null; last = ''
    w.webContents.focus()
  }
  w.on('resize', place)
  w.webContents.on('did-start-navigation', (d) => { if (d.isMainFrame) shut() })
  w.webContents.on('found-in-page', (_, r) => { if (r.finalUpdate) void box?.webContents.executeJavaScript(`n.textContent = '${r.matches ? r.activeMatchOrdinal : 0}/${r.matches}'`).catch(() => {}) })
  find = () => {
    if (box) { box.webContents.focus(); void box.webContents.executeJavaScript('q.select()'); return }
    box = new WebContentsView({ webPreferences: { sandbox: true, spellcheck: false } })
    box.setBackgroundColor('#00000000')
    w.contentView.addChildView(box)
    place()
    const wc = box.webContents
    wc.on('page-title-updated', (_, title) => {
      const [, what, word] = title.match(/^\d+ (\w+) (.*)$/) ?? []
      if (what === 'close') return shut()
      const text = decodeURIComponent(word ?? '')
      if (!text) { w.webContents.stopFindInPage('clearSelection'); void wc.executeJavaScript(`n.textContent = ''`); last = ''; return }
      w.webContents.findInPage(text, { forward: what !== 'back', findNext: text !== last })
      last = text
    })
    const name = t('Caută în pagină', 'Find in page').replace(/[&<>"]/g, '')
    void wc.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(`<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'"><style>
      :root{color-scheme:light dark}body{margin:4px;font:14px system-ui}div{display:flex;gap:8px;align-items:center;height:38px;padding:0 6px 0 12px;border-radius:11px;border:1px solid light-dark(#b9cbe0,#3b536f);background:light-dark(#fff,#1d3049);box-shadow:0 2px 8px #0003}
      input{flex:1;min-width:0;border:0;outline:0;background:none;font:inherit}span{opacity:.7;font-variant-numeric:tabular-nums}button{border:0;background:none;font:18px system-ui;width:30px;height:30px;border-radius:8px}button:hover{background:light-dark(#e3f1ff,#2b4465)}</style>
      <div><input id="q" aria-label="${name}" placeholder="${name}"><span id="n" role="status"></span><button id="x" aria-label="${t('Închide', 'Close')}">×</button></div>
      <script>let i=0;const say=(w)=>{document.title=++i+' '+w+' '+encodeURIComponent(q.value)};q.oninput=()=>say('next');x.onclick=()=>say('close')
      onkeydown=(e)=>{if(e.key==='Escape')say('close');if(e.key==='Enter'&&!e.isComposing)say(e.shiftKey?'back':'next')};q.focus()</script>`)).then(() => box?.webContents.focus())
  }
}
