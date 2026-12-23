// Demo-ul din browser, folosit ca de un om, cu antetele din `vercel.json`. Cere `pnpm build:site` înainte.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { strFromU8, unzipSync } from 'fflate'
import { browser } from './browser.mjs'
import { pdf } from './motor.mjs'
import { serveSite } from './static.mjs'

const s = await serveSite((Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 3)
const b = await browser()
const problems = []
const open = async (options = {}) => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true, ...options })
  c.setDefaultTimeout(10_000)
  await c.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error('CSP ' + e.violatedDirective + ' ' + e.blockedURI)))
  const p = await c.newPage()
  p.on('pageerror', (e) => problems.push(e.message))
  // „unload” vine din Excalidraw și nu strică nimic; restul erorilor cad testul.
  p.on('console', (m) => { if (m.type() === 'error' && !/unload is not allowed|browsing-topics/.test(m.text())) problems.push(m.text().slice(0, 300)) })
  p.on('request', (r) => { if (!r.url().startsWith(s.url) && !/^(data|blob):/.test(r.url())) problems.push('cerere în afară: ' + r.url()) })
  p.on('response', (r) => { if (r.status() >= 400) problems.push(r.status() + ' ' + r.url()) })
  return p
}
const until = async (what, ok, ms = 8000) => {
  const end = Date.now() + ms
  while (!(await ok().catch(() => false))) {
    if (Date.now() > end) throw new Error('Nu s-a întâmplat: ' + what)
    await new Promise((r) => setTimeout(r, 80))
  }
}

const page = await open()
const note = page.locator('.editor[class] .ProseMirror')
const at = (path) => page.goto(s.url + path)
const nav = (name) => page.locator('.side').getByRole('link', { name, exact: true }).click()
/** Textul unui fișier, din memoria demo-ului. */
const file = (path) => page.evaluate((p) => JSON.parse(sessionStorage.getItem('demo:vault') ?? '{"files":[]}').files.find((f) => f[0] === p)?.[1] ?? null, path)

const STEPS = {
  'antete și adrese': async () => {
    for (const u of ['/demo', '/ro/demo', '/demo/harta', '/ro/demo/notite/Noti%C8%9Be/Somn.md', '/demo/boot.js']) {
      const r = await fetch(s.url + u)
      assert.equal(r.status, 200, u)
      assert.equal(r.headers.get('x-frame-options'), 'SAMEORIGIN', u)
      assert.equal(r.headers.get('x-robots-tag'), 'noindex', u)
      assert.match(r.headers.get('content-security-policy'), /default-src 'none'.*frame-ancestors 'self'/, u)
    }
    const home = await fetch(s.url + '/')
    assert.equal(home.headers.get('x-frame-options'), 'DENY')
    assert.match(home.headers.get('content-security-policy'), /frame-src 'self'.*frame-ancestors 'none'/)
    assert.ok(!readFileSync('site/out/sitemap.xml', 'utf8').includes('/demo'), 'sitemap.xml')
  },
  'pornește la notița cu planșă și legături': async () => {
    await at('/ro/demo')
    await page.waitForURL(/\/ro\/demo\/notite\//)
    await page.waitForSelector('.editor .embed svg')
    assert.ok(await page.locator('.panel .near').isVisible())
    assert.ok(await page.getByText('totul dispare când închizi pagina').isVisible())
  },
  'scrie și leagă': async () => {
    await nav('Azi')
    await note.waitFor()
    await note.locator('p, li').last().click()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Am scris în demo, legat de [[Somn')
    await page.locator('.suggest [aria-selected=true]').waitFor()
    await page.keyboard.press('Enter')
    const day = await page.evaluate(() => [new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()].map((n) => String(n).padStart(2, '0')).join('-'))
    await until('textul salvat', async () => (await file(`Zile/${day}.md`))?.includes('Am scris în demo, legat de [[Somn]]'))
  },
  'reîncărcarea pe o adresă internă păstrează joaca': async () => {
    await page.reload()
    await until('textul e tot acolo', async () => (await note.innerText()).includes('Am scris în demo'))
  },
  'o reîncărcare imediat după scris nu pierde textul': async () => {
    await note.locator('p, li').last().click()
    await page.keyboard.press('End')
    await page.keyboard.type(' și încă puțin')
    await page.goto(s.url + '/ro/demo/acasa')
    await page.locator('.mind').waitFor()
    await until('scris în fișier', async () => JSON.parse(await page.evaluate(() => sessionStorage.getItem('demo:vault'))).files.some((f) => String(f[1]).includes('și încă puțin')))
  },
  'redenumește, mută, repară legăturile': async () => {
    await at('/ro/demo/notite/' + encodeURI('Notițe/Atenție.md'))
    await note.waitFor()
    await page.getByRole('textbox', { name: 'Titlu' }).fill('Atenția')
    await page.getByRole('textbox', { name: 'Titlu' }).press('Enter')
    await page.waitForURL(/Aten%C8%9Bia/)
    await until('legătura reparată', async () => (await file('Notițe/Somn.md'))?.includes('[[Atenția]]'))
    await page.locator('summary[aria-label="Mai multe"]').click()
    await page.getByRole('button', { name: 'Mută în dosar' }).click()
    await page.locator('dialog').getByText('Învățat').first().click()
    await page.locator('dialog').getByRole('button', { name: /Mută/ }).click().catch(() => {})
    await page.waitForURL(/%C3%8Env%C4%83%C8%9Bat/)
  },
  'un dosar redenumit te duce la locul nou': async () => {
    await at('/ro/demo/notite#/' + encodeURI('Notițe/Călătorii'))
    await page.locator('.head summary').last().click()
    await page.getByRole('button', { name: 'Redenumește' }).click()
    await page.locator('dialog input').fill('Drumuri')
    await page.locator('dialog input').press('Enter')
    await until('adresa urmează dosarul', async () => decodeURIComponent(page.url()).endsWith('/ro/demo/notite#/Notițe/Drumuri'))
    assert.ok(await page.getByRole('heading', { name: 'Drumuri' }).isVisible())
  },
  'caută, notează repede, bifează': async () => {
    await page.keyboard.press('ControlOrMeta+k')
    await page.locator('dialog input').fill('cabana')
    await page.locator('dialog li', { hasText: 'Weekend la munte' }).click()
    await page.waitForURL(/Weekend/)
    await page.keyboard.press('ControlOrMeta+j')
    await page.locator('dialog textarea').fill('Notat repede din demo')
    await page.locator('dialog textarea').press('Enter')
    await nav('De făcut')
    await page.locator('.todos li', { hasText: 'Rezervă cabana' }).getByRole('checkbox').click()
    await until('bifat', async () => (await file('Notițe/Weekend la munte.md'))?.includes('- [x] Rezervă cabana'))
  },
  'desenează pe planșă': async () => {
    const path = 'Planșe/Traseu Japonia.excalidraw'
    await at('/ro/demo/planse/' + encodeURI(path))
    const canvas = page.locator('.board canvas.interactive')
    await canvas.waitFor()
    await page.waitForTimeout(600)
    const before = JSON.parse(await file(path) ?? '{"elements":[]}').elements.length
    const box = await canvas.boundingBox()
    await page.keyboard.press('r')
    await page.mouse.move(box.x + 500, box.y + box.height - 220)
    await page.mouse.down()
    await page.mouse.move(box.x + 660, box.y + box.height - 140, { steps: 8 })
    await page.mouse.up()
    await until('dreptunghiul salvat', async () => JSON.parse(await file(path)).elements.length > before)
  },
  'harta, dosarele, zilele, conversațiile, setările': async () => {
    await nav('Harta')
    await page.waitForSelector('.map canvas[data-layout]')
    for (const [name, ready] of [['Acasă', '.mind'], ['Notițe', '.dirs'], ['Planșe', '.grid .preview.ok'], ['Calendar', '.month .tile'], ['Conversații', '.rows li'], ['Setări', 'text=În aplicația instalată']]) {
      await nav(name)
      await page.locator(ready).first().waitFor()
    }
    const [zip] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Descarcă tot' }).click()])
    const files = unzipSync(readFileSync(await zip.path()))
    assert.match(strFromU8(files['Notițe/Somn.md']), /Atenția/)
    await page.getByText('Întunecat').click()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
    await page.reload()
    await page.getByRole('heading', { name: 'Setări' }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark', 'tema rămâne')
  },
  'aduce un PDF și o imagine': async () => {
    await nav('Surse')
    await page.locator('input[aria-label=Documente]').setInputFiles({ name: 'Garantie.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf([['Garantia tine doi ani.']])) })
    await page.locator('.src', { hasText: 'Garantie.pdf' }).waitFor()
    await nav('Acasă')
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64')
    await page.locator('.mind input[type=file]').setInputFiles({ name: 'poza.png', mimeType: 'image/png', buffer: png })
    await nav('Azi')
    await until('imaginea se vede', () => page.locator('.editor img[src^="blob:"]').first().isVisible())
  },
  'wiki inventat, cu pași, apoi anulare': async () => {
    await nav('Surse')
    await page.locator('.src', { hasText: 'Garantie.pdf' }).getByRole('checkbox').uncheck()
    assert.ok(await page.getByText('Niciun AI nu le scrie').isVisible())
    await page.getByRole('button', { name: 'Fă wiki-ul' }).click()
    await page.locator('.going-on progress').waitFor()
    await page.locator('.going-on.result h2', { hasText: 'Gata' }).waitFor({ timeout: 20_000 })
    await until('pagina nouă', async () => (await file('Notițe/Wiki/Acorduri deschise.md'))?.includes('[[Curs de chitară.docx]]'))
    await page.locator('.going-on.result').getByRole('button', { name: 'Anulează' }).click()
    await until('pagina anulată', async () => (await file('Notițe/Wiki/Acorduri deschise.md')) === null)
  },
  'gunoi și restaurare': async () => {
    await at('/ro/demo/notite/' + encodeURI('Notițe/Somn.md'))
    await note.waitFor()
    await page.locator('summary[aria-label="Mai multe"]').click()
    await page.getByRole('button', { name: 'Mută la gunoi' }).click()
    await nav('Gunoi')
    await page.locator('.binned li', { hasText: 'Somn' }).getByRole('button', { name: /Pune la loc|Restaurează/ }).click()
    await until('pusă la loc', async () => !!(await file('Notițe/Somn.md')))
  },
  'ia-o de la capăt': async () => {
    await page.getByRole('button', { name: 'Ia-o de la capăt' }).click()
    await page.waitForURL(/De%20ce|De%20ce%20uit/)
    await note.waitFor()
    await nav('Azi')
    await note.waitFor()
    assert.ok(!(await note.innerText()).includes('Am scris în demo'))
  },
  'ieși din demo, din fila întreagă și din iframe': async () => {
    for (const [base, home, name, page2] of [['/ro/demo', '/ro', 'Ieși din demo', '/ro/instalare'], ['/demo', '/', 'Exit demo', '/install']]) {
      const p = await open({ viewport: { width: 320, height: 640 }, hasTouch: true })
      const exit = () => p.getByRole('link', { name })
      const go = async (where) => { await exit().press('Enter'); await p.waitForURL(s.url + where) }
      // Deschis direct: pe prima pagină. Venit de pe altă pagină a noastră: înapoi acolo.
      await p.goto(s.url + base)
      await p.locator('.bar').waitFor()
      const boxes = await Promise.all((await p.locator('.band a, .band button').all()).map((l) => l.boundingBox()))
      assert.ok(boxes.every((x) => x.height >= 44 && x.x >= 0 && x.x + x.width <= 320), base + ' butoanele încap')
      await go(home)
      await p.goto(s.url + page2)
      await p.evaluate((u) => { location.href = u }, base)
      await p.locator('.bar').waitFor()
      await go(page2)
      await p.goto(s.url + home)
      await p.evaluate((u) => { const f = document.createElement('iframe'); f.src = u; f.style.cssText = 'position:fixed;inset:0;width:320px;height:640px;z-index:999'; document.body.append(f) }, base)
      await p.frameLocator('iframe').getByRole('link', { name }).click()
      await until('iframe închis, ' + base, async () => (await p.locator('iframe').count()) === 0 && p.url() === s.url + home)
      await p.context().close()
    }
  },
  'engleză, telefon și într-un iframe': async () => {
    const phone = await open({ viewport: { width: 390, height: 780 }, hasTouch: true })
    await phone.goto(s.url + '/demo')
    await phone.locator('.editor .embed svg').waitFor()
    assert.equal(await phone.locator('.title').inputValue(), 'Why we forget')
    for (const u of ['/demo', '/demo/acasa', '/demo/harta', '/demo/surse', '/demo/setari']) {
      await phone.goto(s.url + u)
      await phone.locator('.bar').waitFor()
      assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= 390), u + ' nu iese din ecran')
      const [band, app, side] = await Promise.all(['.band', '.app', '.side'].map((q) => phone.locator(q).boundingBox()))
      assert.ok(band.y + band.height <= app.y + 1 && side.y + side.height <= 781, u + ' banda nu acoperă nimic')
    }
    const host = await open()
    // Ca pe prima pagină: aceeași origine, cu politica restului de site.
    await host.goto(s.url + '/')
    await host.evaluate(() => { const f = document.createElement('iframe'); f.src = '/demo'; f.style.cssText = 'position:fixed;inset:0;width:1000px;height:700px;z-index:999'; document.body.append(f) })
    await host.frameLocator('iframe').locator('.editor .embed svg').waitFor()
  },
}

let failed = 0
for (const [name, step] of Object.entries(STEPS)) {
  try { await step(); console.log('✓', name) } catch (e) { failed++; console.log('✗', name, '\n ', e.message.split('\n').slice(0, 4).join('\n  ')); await page.screenshot({ path: path.join(os.tmpdir(), 'thinkfold-demo.png') }) }
}
const bad = [...new Set(problems)]
console.log(bad.length ? '✗ consolă și rețea:\n' + bad.join('\n') : '✓ nicio eroare în consolă, nicio cerere în afară')
await b.close()
await s.stop()
process.exit(failed || bad.length ? 1 : 0)
