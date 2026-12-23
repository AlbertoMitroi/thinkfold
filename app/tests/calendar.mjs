// Calendarul construit, folosit ca de un om: foaia trasă de colț, intrări noi, bife, gunoi. Cere `pnpm build` înainte.
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { browser } from './browser.mjs'
import { serve } from './server.mjs'

const PORT = (Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 4
const vault = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-calendar-'))
const home = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-acasa-'))
const disk = (f) => readFileSync(path.join(vault, f), 'utf8')
const put = (f, t) => { mkdirSync(path.dirname(path.join(vault, f)), { recursive: true }); writeFileSync(path.join(vault, f), t) }
const day = (d = new Date()) => d.toLocaleDateString('sv')
const now = day()
const broken = '---\nfel: abonament\nzi: cândva\nrepeta: lunar\n---\n\nscris de mână\n'
put('Calendar/Stricată.md', broken)
put('Notes/A.md', 'x\n')

async function until(what, ok, ms = 8000) {
  const end = Date.now() + ms
  let last
  for (;;) {
    try { if (await ok()) return } catch (e) { last = e }
    if (Date.now() > end) throw new Error(`Nu s-a întâmplat: ${what}${last ? '\n' + last.message : ''}`)
    await new Promise((r) => setTimeout(r, 60))
  }
}

const server = await serve(vault, PORT, { HOME: home, THINKFOLD_USER: home, THINKFOLD_LANG: 'ro' })
const b = await browser()
const problems = []
const open = async (options = {}) => {
  const ctx = await b.newContext({ locale: 'ro-RO', viewport: { width: 1440, height: 900 }, ...options })
  ctx.setDefaultTimeout(8000)
  const p = await ctx.newPage()
  p.on('pageerror', (e) => problems.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) problems.push(m.text().slice(0, 200)) })
  p.on('request', (r) => { if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) problems.push('cerere în afară: ' + r.url()) })
  await p.goto(server.url + '/zile')
  await p.locator('.month a[aria-current=date]').waitFor()
  // Pagina vine desenată de pe server: pe un calculator lent, tastele apăsate prea devreme n-au cine să le audă.
  await p.waitForFunction(() => Object.keys(document.querySelector('.month a[aria-current=date]') ?? {}).some((k) => k.startsWith('__react')))
  return p
}

let page = await open()
const month = () => page.locator('.cal-front .cal-month').innerText()
const today = () => page.locator('.month a[aria-current=date]')
/** Trage de colțul din dreapta jos cu atâția pixeli. */
const drag = async (dx, dy) => {
  const box = await page.locator('.cal-leaves').boundingBox()
  const [x, y] = [box.x + box.width - 14, box.y + box.height - 14]
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 12 })
  await page.waitForTimeout(300)
  await page.mouse.up()
  await page.waitForTimeout(800)
}

const STEPS = {
  'deschiderea nu scrie nimic și un câmp greșit se vede ca de reparat': async () => {
    const before = statSync(path.join(vault, 'Calendar/Stricată.md')).mtimeMs
    await page.locator('.broken').getByText('zi').waitFor()
    assert.equal(disk('Calendar/Stricată.md'), broken)
    assert.equal(statSync(path.join(vault, 'Calendar/Stricată.md')).mtimeMs, before)
  },
  'adaugă din buton: sigla se găsește după nume': async () => {
    await page.locator('.cal-tools .btn:not(.soft)').click()
    await page.getByRole('textbox', { name: 'Nume' }).fill('Netflix')
    await page.getByLabel('Suma (dacă vrei)').fill('10,50')
    await page.keyboard.press('Enter')
    await page.locator('dialog').waitFor({ state: 'detached' })
    await until('fișierul', () => disk('Calendar/Netflix.md') === `---\nkind: subscription\nday: ${now}\nrepeat: monthly\namount: 10.5\ncurrency: RON\n---\n`)
    await today().locator('.tile svg').waitFor()
    assert.match(await today().getAttribute('aria-label'), /Netflix/)
  },
  'adaugă dintr-o zi, cu tasta +': async () => {
    await page.locator('.month a[aria-current=date]').focus()
    await page.keyboard.press('+')
    await page.getByRole('textbox', { name: 'Nume' }).fill('Ana')
    await page.getByText('Zi de naștere', { exact: true }).click()
    await page.getByRole('button', { name: 'Adaugă', exact: true }).last().click()
    await until('ziua de naștere', () => disk('Calendar/Ana.md').includes('repeat: yearly'))
    await today().locator('.stack.two').waitFor()
  },
  'bifează și schimbă fără să piardă ce era scris de mână': async () => {
    put('Calendar/Netflix.md', disk('Calendar/Netflix.md').replace('amount: 10.5', '# de pe cardul casei\namount: 10.5\ncont: casa') + '\nVezi [[A]].\n')
    await page.getByRole('checkbox', { name: /Plătit: Netflix/ }).first().click()
    await until('bifa', () => disk('Calendar/Netflix.md').includes(`paid: [${now}]`))
    await today().locator('.pill').waitFor()
    await page.getByRole('button', { name: 'Schimbă Netflix' }).first().click()
    await page.getByLabel('Suma (dacă vrei)').fill('12')
    await page.getByRole('button', { name: 'Salvează' }).click()
    await until('suma nouă', () => disk('Calendar/Netflix.md').includes('amount: 12'))
    for (const kept of ['# de pe cardul casei', 'cont: casa', `paid: [${now}]`, 'Vezi [[A]].']) assert.ok(disk('Calendar/Netflix.md').includes(kept), kept)
  },
  'la gunoi și înapoi': async () => {
    await page.getByRole('button', { name: 'Schimbă Netflix' }).first().click()
    await page.getByRole('button', { name: 'La gunoi' }).click()
    await until('la gunoi', () => !existsSync(path.join(vault, 'Calendar/Netflix.md')))
    await page.getByRole('button', { name: 'Pune la loc' }).click()
    await until('pusă la loc', () => existsSync(path.join(vault, 'Calendar/Netflix.md')))
  },
  'foaia: trasă puțin revine, trasă mult se rupe': async () => {
    const first = await month()
    await drag(-60, -70)
    assert.equal(await month(), first)
    await drag(-360, -360)
    assert.notEqual(await month(), first)
    assert.equal(await page.locator('.cal-ghost').count(), 0)
    await page.getByRole('button', { name: 'Azi', exact: true }).last().click()
    await until('înapoi la luna de azi', async () => (await month()) === first)
  },
  'săgeți și taste: trei apăsări repezi sunt trei luni': async () => {
    const first = await month()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight')
    for (let i = 0; i < 3; i++) await page.locator('.cal-front button[aria-label="Luna dinainte"]').click()
    await until('aceeași lună', async () => (await month()) === first)
    await page.waitForTimeout(700)
    assert.equal(await page.locator('.cal-ghost').count(), 0)
  },
  'mișcare redusă: fără foaie care cade': async () => {
    await page.context().close()
    page = await open({ reducedMotion: 'reduce' })
    const first = await month()
    await page.keyboard.press('ArrowRight')
    await until('luna următoare', async () => (await month()) !== first)
    assert.equal(await page.locator('.cal-ghost').count(), 0)
  },
  'pe telefon nu iese din ecran, iar ziua duce la pagina ei': async () => {
    await page.context().close()
    page = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    assert.equal(await page.locator('.page').evaluate((el) => el.scrollWidth - el.clientWidth), 0)
    await today().click()
    await page.locator('.day-entries').getByText('Netflix').waitFor()
  },
  'nicio eroare și nicio cerere în afară': async () => assert.deepEqual(problems, []),
}

let bad = 0
for (const [name, run] of Object.entries(STEPS)) {
  try { await run(); console.log('✓', name) } catch (e) { bad++; console.error('✗', name, '\n ', e.message) }
}
await b.close()
await server.stop()
for (const d of [vault, vault + '-acasa', home]) rmSync(d, { recursive: true, force: true })
process.exit(bad ? 1 : 0)
