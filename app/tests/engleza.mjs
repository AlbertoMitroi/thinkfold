// Aplicația în engleză, ecran cu ecran: pică dacă rămâne ceva în română în afara notițelor.
// Cu SHOTS=<folder> salvează și capturi la 1440 și 390 px.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { browser } from './browser.mjs'
import { fakes } from './motor.mjs'
import { serve } from './server.mjs'

const PORT = (Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 26
const SHOTS = process.env.SHOTS
const RO = /[ăâîșțĂÂÎȘȚ]|(?<![\p{L}-])(nu|sunt|este|pentru|din|sau|mai|fost|dosar|notite|planse|gunoi|azi|zile|salvat|deschide|nimic|alege|pune|toate|tot|sursa|surse|gol|goala)(?![\p{L}-])/iu
const temp = (name) => mkdtempSync(path.join(os.tmpdir(), `thinkfold-${name}-`))
const vault = temp('en'), home = temp('en-acasa'), empty = path.join(temp('en-gol'), 'notes')
const put = (f, t) => { mkdirSync(path.dirname(path.join(vault, f)), { recursive: true }); writeFileSync(path.join(vault, f), t) }
fakes(path.join(home, 'bin'), [])
const ENV = { HOME: home, THINKFOLD_USER: home, THINKFOLD_LANG: '', PATH: path.join(home, 'bin') + path.delimiter + process.env.PATH }

const b = await browser()
const found = new Set()
let server, ctx, page
async function open(folder, width = 1440, scheme = 'light') {
  server ??= await serve(folder, PORT, ENV)
  await ctx?.close()
  ctx = await b.newContext({ locale: 'en-US', colorScheme: scheme, viewport: width < 500 ? { width, height: 844 } : { width, height: 900 }, hasTouch: width < 500, isMobile: width < 500 })
  ctx.setDefaultTimeout(8000)
  page = await ctx.newPage()
  page.on('pageerror', (e) => found.add('eroare în pagină: ' + e.message))
}
/** Tot ce se citește pe ecran, inclusiv ce aud cititoarele de ecran. */
async function check(where, shot) {
  await page.waitForTimeout(350)
  const texts = await page.evaluate(() => {
    const out = [document.title, ...document.body.innerText.split('\n')]
    for (const el of document.querySelectorAll('[aria-label], [title], [placeholder], [alt], [aria-roledescription], [data-placeholder]'))
      for (const a of ['aria-label', 'title', 'placeholder', 'alt', 'aria-roledescription', 'data-placeholder']) if (el.getAttribute(a)) out.push(el.getAttribute(a))
    return out
  })
  // Numele limbii se scrie în limba ei.
  for (const s of texts) if (s !== 'Română' && RO.test(s)) found.add(`${where}: ${s.trim().slice(0, 120)}`)
  if (SHOTS && shot !== false) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${where.replace(/[^\w-]+/g, '-')}.png`), fullPage: false }) }
}
const go = async (url, ready = 'main') => {
  await page.goto(server.url + url)
  await page.waitForSelector(ready)
  await page.waitForLoadState('networkidle')
}
const PAGES = ['/acasa', '/notite', '/planse', '/de-facut', '/harta', '/surse', '/conversatii', '/zile', '/gunoi', '/setari']
const close = async () => { await page.keyboard.press('Escape'); await page.keyboard.press('Escape') }
const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
/** Un buton sau un element de meniu, dacă e pe ecran; lipsa lui e o greșeală a testului. */
const click = (name) => page.getByRole('button', { name, exact: true }).or(page.locator(`summary[aria-label="${name}"]`)).locator('visible=true').first().click()

try {
  // Stările goale, pe un folder nou: aici apar și nota de bun venit, și AGENTS.md în engleză.
  await open(empty)
  for (const p of PAGES) { await go(p); await check(`gol${p}`) }
  assert.equal(await page.getAttribute('html', 'lang'), 'en')
  assert.match(readFileSync(path.join(empty, 'Notes/First steps.md'), 'utf8'), /Write anything here/)
  assert.match(readFileSync(path.join(empty, 'AGENTS.md'), 'utf8'), /# Thinkfold folder/)
  await server.stop()
  server = undefined

  put('Notes/Sleep.md', 'The brain sorts the day at night. See [[Attention]].\n\n#learning\n')
  put('Notes/Attention.md', 'One thing at a time.\n\n![[Curve.excalidraw]]\n\n- [ ] Put the phone away\n')
  put('Notes/Work/Trip.md', '# Plan\n\n## Where\n\nBy train. See [[Sleep]] and [[Missing]].\n')
  put('Boards/Curve.excalidraw', JSON.stringify({ type: 'excalidraw', version: 2, source: 'thinkfold', elements: [], appState: {}, files: {} }))
  put(`Days/${new Date().toLocaleDateString('sv')}.md`, 'A thought about [[Sleep]].\n')
  put('Sources/Contract.md', '---\ndocument: "Contract.pdf"\nadus: 2026-02-03\npagini: 2\n---\n\nThe rent is paid monthly.\n')
  put('Chats/2026-02-03 Vines.md', '---\nid: "s1"\nsursa: claude-code\nproiect: "garden"\nde_la: 2026-02-03T10:00:00Z\npana_la: 2026-02-03T10:05:00Z\ntags: ["chat"]\n---\n\n## Eu\n\nWhen do I prune the vines?\n\n## Claude Code\n\nLate February.\n')
  put('.trash/Notes/Old idea.md', 'Nothing to see.\n')

  for (const [width, scheme] of SHOTS ? [[1440, 'light'], [390, 'light'], [1440, 'dark'], [390, 'dark']] : [[1440, 'light'], [390, 'light']]) {
    await open(vault, width, scheme)
    const tag = `${width}-${scheme}`
    for (const p of [...PAGES, '/azi', '/notite/Notes/Attention.md', '/notite/Notes/Work/Trip.md', '/planse/Boards/Curve.excalidraw', '/notite/Sources/Contract.md', '/notite/Chats/2026-02-03%20Vines.md', '/notite/Notes/Nope.md', '/no-such-page']) {
      await go(p, p === '/no-such-page' ? 'h1' : 'main')
      if (p.startsWith('/planse/')) await page.waitForSelector('.excalidraw')
      if (p === '/harta') await page.waitForSelector('canvas')
      await check(`${tag}${decodeURI(p)}`)
    }
    if (width < 500) {
      await go('/acasa')
      await click('More'); await check(`${tag} meniu`); await close()
      await click('New'); await check(`${tag} create`); await close()
      continue
    }
    if (scheme === 'dark') continue

    // Dialoguri și meniuri, o singură dată, pe ecran mare.
    await go('/acasa')
    await page.keyboard.press(`${mod}+k`); await check('cauta')
    await page.keyboard.type('zzz'); await check('cauta-nimic'); await close()
    await page.keyboard.press(`${mod}+j`); await check('notare-rapida'); await close()
    await click('New'); await check('create'); await close()

    await go('/notite')
    await click('New folder'); await check('dosar-nou'); await close()
    await page.getByRole('link', { name: /^Work/ }).first().click(); await check('dosar-pagina')
    for (const item of ['Rename', 'Move to another folder', 'Delete folder']) {
      await click('More folder actions'); await check('dosar-meniu', false)
      await click(item); await check(`dosar ${item}`); await close()
    }

    await go('/notite/Notes/Attention.md', '[data-ready] .ProseMirror')
    await click('More'); await check('nota-meniu')
    await click('Move to folder'); await check('muta'); await close()
    await click('More'); await click('Pin'); await check('toast-fixata')
    await page.locator('.ProseMirror p').last().click()
    await page.keyboard.press('End'); await page.keyboard.press('Enter')
    await page.keyboard.type('/'); await check('meniu-slash'); await close()
    await page.keyboard.press('Backspace'); await page.keyboard.type('[['); await check('legaturi'); await close()
    await page.keyboard.type(' word'); await page.keyboard.press('Shift+Home'); await check('bara-selectie')

    await go('/gunoi')
    await click('Empty trash'); await check('goleste'); await close()

    // Alegerea din Setări ține, în ambele sensuri.
    await go('/setari')
    for (const [to, lang, title] of [['Română', 'ro', 'Setări'], ['English', 'en', 'Settings']]) {
      await page.locator('select.pick').selectOption({ label: to })
      await page.waitForFunction((l) => document.documentElement.lang === l, lang)
      await page.waitForFunction((t) => document.title.startsWith(t), title)
      assert.equal(JSON.parse(readFileSync(path.join(vault + '-acasa', 'config.json'), 'utf8')).lang, lang)
    }

    // Fiecare limbă tradusă: se alege din Setări, iar pe ecranele principale nu rămâne niciun text englezesc care are traducere.
    for (const l of JSON.parse(readFileSync('src/limbi/gata.json', 'utf8'))) {
      const words = Object.assign({}, ...['aplicatie', 'unelte'].map((f) => JSON.parse(readFileSync(`src/limbi/${l}/${f}.json`, 'utf8'))))
      // „Note” e engleză, dar și italienescul pentru „Notes”: ce e deja o traducere nu se numără.
      const done = new Set(Object.values(words).flatMap((w) => (w && typeof w === 'object' ? Object.values(w) : [w])))
      await go('/setari')
      await page.locator('select.pick').selectOption(l)
      await page.waitForFunction((x) => document.documentElement.lang.startsWith(x), l)
      for (const url of ['/setari', '/azi', '/', '/harta', '/surse']) {
        await go(url)
        await page.waitForTimeout(150)
        const seen = await page.evaluate(() => [...document.body.innerText.split('\n'), ...[...document.querySelectorAll('[aria-label], [title], [placeholder]')].flatMap((e) => ['aria-label', 'title', 'placeholder'].map((x) => e.getAttribute(x)))].filter(Boolean).map((x) => x.trim()))
        for (const x of seen) if (typeof words[x] === 'string' && !done.has(x)) found.add(`${l} ${url}: a rămas „${x.slice(0, 80)}”`)
      }
      assert.ok((await page.title()).length > 3)
    }
    await go('/setari')
    await page.locator('select.pick').selectOption('en')
    await page.waitForFunction(() => document.documentElement.lang === 'en')
  }
} finally {
  await server?.stop()
  await b.close()
  for (const d of [vault, home, empty, vault + '-acasa', empty + '-acasa']) rmSync(d, { recursive: true, force: true })
}
assert.deepEqual([...found], [])
console.log('Engleza: nimic rămas în română.')
