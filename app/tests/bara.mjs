// Bara din stânga și secțiunea de versiune, în browser adevărat, pe un folder de probă.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, promises as fs, rmSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { browser } from './browser.mjs'
import { serve } from './server.mjs'

const home = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-bara-')), vault = path.join(home, 'v')
spawnSync(process.execPath, ['tests/sample.mjs', vault])
await fs.mkdir(path.join(vault, 'Notes', 'Casa'), { recursive: true })
await fs.writeFile(path.join(vault, 'Notes', 'Casa', 'Chirie.md'), 'text\n')
const server = await serve(vault, 4417, { HOME: home, THINKFOLD_USER: home, THINKFOLD_LANG: 'ro' })
const b = await browser()
const ctx = await b.newContext({ locale: 'ro-RO', viewport: { width: 1280, height: 860 } })
ctx.setDefaultTimeout(6000)
const page = await ctx.newPage()
const problems = []
page.on('pageerror', (e) => problems.push(e.message))
page.on('request', (r) => { if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) problems.push('cerere în afară: ' + r.url()) })
let bad = 0
const step = async (name, job) => { try { await job(); console.log('✓', name) } catch (e) { bad++; console.error('✗', name, '\n ', e.stack?.split('\n').slice(0, 5).join('\n  ')); await page.screenshot({ path: path.join(os.tmpdir(), 'thinkfold-bara.png') }).catch(() => {}) } }
const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
const box = (q) => page.locator(q).evaluate((e) => { const r = e.getBoundingClientRect(); return { x: Math.round(r.x), w: Math.round(r.width), right: Math.round(r.right) } })
const still = () => page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity))
const seen = () => page.locator('.side').isVisible()
const until = async (what, test) => { for (let i = 0; i < 80; i++) { if (await test()) return; await page.waitForTimeout(50) } throw new Error('nu s-a întâmplat: ' + what) }
const go = async (to = '/acasa') => { await page.goto(server.url + to); await page.waitForSelector('.bar') }
const away = () => page.mouse.move(900, 500)

try {
  await go()
  await step('se ascunde din buton, iar pagina ia tot locul', async () => {
    assert.deepEqual(await box('.main'), { x: 250, w: 1030, right: 1280 })
    await page.click('.slide'); await still()
    assert.deepEqual(await box('.main'), { x: 0, w: 1280, right: 1280 }); assert.equal(await seen(), false)
    assert.equal(await page.getAttribute('.slide', 'aria-expanded'), 'false'); assert.match(await page.getAttribute('.slide', 'aria-label'), /^Arată bara laterală/)
    // Butonul nu stă peste săgeata Înapoi.
    assert.ok((await box('.slide')).right <= (await box('.bar .icon >> nth=0')).x)
  })
  await step('ascunsă, nu prinde tastatura și rămâne așa după reîncărcare, fără să clipească', async () => {
    assert.equal(await page.locator('.side a').first().evaluate((a) => { a.focus(); return document.activeElement === a }), false)
    await page.addInitScript(() => addEventListener('DOMContentLoaded', () => { window.first = document.documentElement.dataset.side }))
    await page.reload(); await page.waitForSelector('.bar'); assert.equal(await page.evaluate(() => window.first), 'off'); assert.equal(await seen(), false)
  })
  await step('alunecă peste pagină de la margine și pleacă singură', async () => {
    await away(); await page.mouse.move(3, 400); await until('apare', seen); await still()
    assert.equal((await box('.main')).w, 1280, 'pagina nu se mișcă'); assert.equal((await box('.side')).x, 0)
    await page.mouse.move(200, 300); await page.waitForTimeout(500); assert.equal(await seen(), true, 'rămâne cât ești în ea')
    await away(); await until('pleacă', async () => !(await seen()))
  })
  await step('o trecere grăbită sau o selecție trasă la margine nu o cheamă', async () => {
    await page.mouse.move(3, 400); await page.waitForTimeout(30); await away(); await page.waitForTimeout(350); assert.equal(await seen(), false)
    await page.mouse.move(400, 400); await page.mouse.down(); await page.mouse.move(3, 400, { steps: 3 }); await page.waitForTimeout(350); assert.equal(await seen(), false); await page.mouse.up(); await away()
  })
  await step('Escape și un clic pe pagină o închid, un clic pe un loc din ea duce acolo', async () => {
    const call = async () => { await away(); await page.mouse.move(3, 420); await until('apare', seen); await still() }
    await call(); await page.keyboard.press('Escape'); await until('pleacă la Escape', async () => !(await seen()))
    await call(); await page.mouse.move(255, 400); await page.click('.side >> text=Setări'); await page.waitForURL('**/setari'); await away(); await until('pleacă', async () => !(await seen()))
  })
  await step('scurtătura merge după locul tastei, și pe tastatura românească', async () => {
    await page.keyboard.press(`${mod}+Backslash`); await still(); assert.equal(await seen(), true); assert.equal((await box('.main')).x, 250)
    await page.evaluate((mac) => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'â', code: 'Backslash', metaKey: mac, ctrlKey: !mac, bubbles: true, cancelable: true })), mod === 'Meta')
    await still(); assert.equal(await seen(), false)
    // Apăsată repede de mai multe ori, ajunge tot unde trebuie.
    for (let i = 0; i < 5; i++) await page.keyboard.press(`${mod}+Backslash`)
    await still(); assert.deepEqual(await box('.main'), { x: 250, w: 1030, right: 1280 })
  })
  await step('se lățește trasă de margine, între limite, și ține minte', async () => {
    const pull = async (to) => { const { right } = await box('.side'); await page.mouse.move(right, 300); await page.mouse.down(); await page.mouse.move(to, 300, { steps: 6 }); await page.mouse.up(); await still() }
    await pull(340); assert.equal((await box('.side')).w, 340); assert.equal((await box('.main')).x, 340)
    await page.reload(); await page.waitForSelector('.bar'); assert.equal((await box('.main')).x, 340)
    await pull(900); assert.equal((await box('.side')).w, 420); await pull(170); assert.equal((await box('.side')).w, 200)
    await page.locator('.grip').focus(); await page.keyboard.press('ArrowRight'); assert.equal((await box('.side')).w, 216); assert.equal(await page.getAttribute('.grip', 'aria-valuenow'), '216')
    await pull(40); assert.equal(await seen(), false, 'trasă de tot, se ascunde'); await page.click('.slide'); await still(); assert.equal((await box('.side')).w, 216, 'și revine la lățimea ei')
    await page.locator('.grip').dblclick(); await still(); assert.equal((await box('.side')).w, 250)
  })
  await step('pe planșă, creionul rămâne sub mouse după ce bara pleacă', async () => {
    await page.evaluate(async () => { await fetch('/api/doc/board', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: 'Loc', inside: '' }) }) })
    await go('/planse/Boards/Loc.excalidraw'); await page.waitForSelector('.excalidraw canvas.interactive')
    // Panoul de unelte apare în stânga cât desenezi, deci desenul începe mai la dreapta.
    const draw = async (x) => { const { x: left } = await box('.excalidraw canvas.interactive'); await page.keyboard.press('r'); await page.mouse.move(left + x, 400); await page.mouse.down(); await page.mouse.move(left + x + 80, 470, { steps: 4 }); await page.mouse.up(); await page.keyboard.press('Escape') }
    const file = path.join(vault, 'Boards', 'Loc.excalidraw')
    const drawn = async () => JSON.parse(await fs.readFile(file, 'utf8')).elements.filter((e) => e.type === 'rectangle' && !e.isDeleted)
    await page.waitForTimeout(700); await page.mouse.click(700, 600)
    await draw(300); await until('se salvează primul', async () => (await drawn()).length === 1)
    await page.keyboard.press(`${mod}+Backslash`); await still(); await draw(600); await until('se salvează al doilea', async () => (await drawn()).length === 2)
    const all = await drawn()
    assert.ok(Math.abs(all[1].x - all[0].x - 300) < 3, `${all[0].x} și ${all[1].x}`)
  })
  await step('o notiță trasă la margine cheamă bara, ca să o lași într-un dosar', async () => {
    await go('/notite'); assert.equal(await seen(), false)
    const row = page.locator('.rows a[draggable=true]').first(); const from = await row.boundingBox()
    await page.mouse.move(from.x + 60, from.y + 12); await page.mouse.down(); await page.mouse.move(120, 300, { steps: 4 }); await page.mouse.move(4, 320, { steps: 4 }); await page.mouse.move(5, 324)
    await until('apare', seen); await still(); const to = await page.locator('.tree >> text=Casa').boundingBox(); await page.mouse.move(to.x + 20, to.y + 8, { steps: 5 }); await page.mouse.up()
    await until('ajunge în dosar', async () => (await fs.readdir(path.join(vault, 'Notes', 'Casa'))).length === 2)
  })
  await step('cu mișcare redusă nu alunecă nimic', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await page.keyboard.press(`${mod}+Backslash`)
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0); assert.deepEqual(await box('.main'), { x: 250, w: 1030, right: 1280 }); await page.emulateMedia({ reducedMotion: null })
  })
  await step('pe telefon, bara de jos rămâne cum era, oricum ar fi cea de pe calculator', async () => {
    await page.keyboard.press(`${mod}+Backslash`); await page.setViewportSize({ width: 390, height: 844 }); await go('/acasa')
    assert.equal(await seen(), true); assert.equal((await box('.main')).x, 0); assert.equal(await page.locator('.slide').isVisible(), false); assert.equal(await page.locator('.bar .icon >> nth=0').evaluate((e) => e.getBoundingClientRect().x < 20), true)
    await page.setViewportSize({ width: 1280, height: 860 }); await page.click('.slide'); await still()
  })
  await step('fără instalare prin npm, Setările spun de ce și arată ce e nou', async () => {
    await go('/setari#noutati'); await page.waitForSelector('#noutati[open]'); const text = await page.innerText('#versiune')
    assert.match(text, /Versiunea \d+\.\d+\.\d+/); assert.match(text, /npm install -g/); assert.match(text, /aplicație a calculatorului/); assert.doesNotMatch(text, /`/)
    assert.equal(await page.locator('#versiune .acts').count(), 0)
  })
  await step('găsește o versiune nouă, o pune, iar o greșeală lasă totul pe loc', async () => {
    // Serverul de probă nu vine din npm: răspunsurile lui se inventează aici. Drumul adevărat e în `tests/pachet.mjs`.
    let v = { version: '0.2.0', can: true, auto: false, fresh: true }; const asked = []
    await page.route('**/api/actualizare', async (r) => {
      const q = r.request().postDataJSON() ?? {}; asked.push(...Object.keys(q))
      if (q.seen) v = { ...v, fresh: false }
      if (q.check) v = { ...v, latest: { version: '0.3.0', news: ['<img src=x onerror=alert(1)> cu `cod`'] } }
      if (q.go) v = { ...v, step: 'download' }
      await r.fulfill({ json: v })
    })
    await go('/acasa'); await page.click('.fresh >> text=Ce e nou în 0.2.0'); await page.waitForSelector('#noutati[open]'); await until('e văzut', async () => !(await page.locator('.fresh').count()))
    assert.ok(!asked.includes('check'), 'nu caută singur')
    await page.getByRole('button', { name: 'Caută o versiune nouă' }).click(); await page.waitForSelector('.fresh >> text=Versiunea 0.3.0 e gata')
    assert.equal(await page.locator('#versiune img').count(), 0); assert.match(await page.innerText('#versiune .news >> nth=0'), /<img src=x/)
    await page.getByRole('button', { name: 'Actualizează acum' }).click(); await page.waitForSelector('.going li[data-at=now] >> text=Se descarcă'); await page.keyboard.press('Escape'); assert.equal(await page.locator('.going').count(), 1)
    v = { ...v, step: undefined, error: 'npm a răspuns: EACCES' }; await page.waitForSelector('.going [role=alert] >> text=EACCES'); assert.match(await page.innerText('.going'), /Ai rămas pe versiunea 0\.2\.0/)
    await page.locator('dialog.layer').getByRole('button', { name: 'Închide' }).click()
    v = { ...v, error: undefined }; await page.getByRole('button', { name: 'Actualizează acum' }).click(); await page.waitForSelector('.going li[data-at=now]')
    v = { version: '0.3.0', can: true, auto: false, fresh: true }; await page.waitForSelector('.going', { state: 'detached' }); await page.waitForSelector('.fresh >> text=Ce e nou în 0.3.0')
  })
  assert.deepEqual(problems, [])
} catch (e) { bad++; console.error(e) } finally {
  await b.close(); await server.stop(); rmSync(home, { recursive: true, force: true })
}
if (bad) { console.error(`${bad} pași au picat`); process.exitCode = 1 } else console.log('Bara și versiunea merg.')
