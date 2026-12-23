// Un folder făcut înainte de prima versiune publică, cu nume românești, în aplicația de acum: se citește, se scrie mai departe în el, nimic nu se redenumește.
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { browser } from './browser.mjs'
import { serve } from './server.mjs'

const PORT = (Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 6
const temp = (name) => mkdtempSync(path.join(os.tmpdir(), `thinkfold-${name}-`))
const vault = temp('vechi'), home = temp('vechi-acasa')
const put = (f, t) => { mkdirSync(path.dirname(path.join(vault, f)), { recursive: true }); writeFileSync(path.join(vault, f), t) }
const disk = (f) => readFileSync(path.join(vault, f), 'utf8')
const files = () => readdirSync(vault, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(vault, path.join(f.parentPath, f.name)).replaceAll('\\', '/').normalize('NFC')).filter((f) => !f.startsWith('.')).sort()
async function until(what, ok, ms = 8000) {
  for (const end = Date.now() + ms; ;) {
    try { if (await ok()) return } catch { /* încă nu */ }
    if (Date.now() > end) throw new Error(`Nu s-a întâmplat: ${what}`)
    await new Promise((r) => setTimeout(r, 60))
  }
}
const OLD = {
  'Notițe/Idee.md': '---\nfixat: true\n---\n\nVezi [[Schiță]] și [[Contract]].\n', 'Notițe/Casă/Plan.md': 'planul casei\n', 'Zile/2025-01-01.md': '- anul nou\n',
  'Planșe/Schiță.excalidraw': '{"type":"excalidraw","version":2,"source":"x","elements":[],"appState":{},"files":{}}',
  'Surse/Contract.md': '---\ndocument: "Contract.pdf"\nadus: 2026-01-02\npagini: 3\n---\n\nChiria e 2400.\n',
  'Conversații/2026-02-03 Via.md': '---\nid: "s1"\nsursa: claude-code\nproiect: "gradina"\nde_la: 2026-02-03T10:00:00Z\npana_la: 2026-02-03T10:05:00Z\n---\n\n## Eu\n\nCând tai via?\n\n## Claude\n\nIarna.\n',
  'Calendar/Chirie.md': '---\nfel: plata\nzi: 2026-01-05\nrepeta: lunar\n---\n',
}
for (const [f, t] of Object.entries(OLD)) put(f, t)

const server = await serve(vault, PORT, { HOME: home, THINKFOLD_USER: home, THINKFOLD_LANG: 'ro' })
const b = await browser()
const page = await (await b.newContext({ locale: 'ro-RO', viewport: { width: 1440, height: 900 } })).newPage()
page.setDefaultTimeout(8000)
const problems = []
page.on('pageerror', (e) => problems.push(e.message))
const go = async (to, wait) => { await page.goto(server.url + to); await page.locator(wait).first().waitFor() }
let bad = 0
const step = async (name, run) => { try { await run(); console.log('✓', name) } catch (e) { bad++; console.log('✗', name, '\n ', e.message) } }

await step('fiecare fel de fișier se deschide, iar deschiderea nu scrie nimic', async () => {
  await go('/acasa', 'h1')
  assert.equal(await page.getAttribute('html', 'data-names'), 'ro')
  await page.getByRole('navigation', { name: 'Notițe fixate' }).getByText('Idee').waitFor().catch(() => {})
  await go('/notite/' + encodeURI('Notițe/Idee.md'), '[data-ready] .ProseMirror')
  await go('/zile#2025-01-01', 'h1.title >> text=1 ianuarie 2025'); await page.getByText('anul nou').first().waitFor()
  await go('/planse/' + encodeURI('Planșe/Schiță.excalidraw'), 'canvas')
  await go('/surse', 'text=Contract')
  await go('/conversatii', '.rows li')
  await go('/zile', '.month .tile')
  await go('/harta', '.map canvas')
  await page.waitForTimeout(500)
  assert.deepEqual(files(), Object.keys(OLD).sort())
  for (const [f, t] of Object.entries(OLD)) assert.equal(disk(f), t, f)
})
await step('ce scriu nou ajunge în folderele lui', async () => {
  await go('/notite', '.dir >> text=Casă')
  await go('/zile#2026-03-04', '[data-ready] .ProseMirror')
  await page.locator('.ProseMirror').click(); await page.keyboard.type('ceva nou')
  await until('ziua e pe disc', () => disk('Zile/2026-03-04.md').includes('ceva nou'))
  const post = (url, body) => page.evaluate(([u, x]) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(x) }).then(async (r) => [r.status, await r.json()]), [url, body])
  assert.deepEqual(await post('/api/doc/note', { name: 'Nouă', text: 'x\n' }), [200, { path: 'Notițe/Nouă.md' }])
  assert.deepEqual(await post('/api/doc/board', { name: 'Alta' }), [200, { path: 'Planșe/Alta.excalidraw' }])
  assert.deepEqual([...new Set(files().map((f) => f.split('/')[0]))], ['Calendar', 'Conversații', 'Notițe', 'Planșe', 'Surse', 'Zile'])
})
await step('nicio eroare în pagină', () => assert.deepEqual(problems, []))

await server.stop(); await b.close()
for (const d of [vault, home, vault + '-acasa']) rmSync(d, { recursive: true, force: true })
console.log(bad ? `Folderul vechi: ${bad} probleme` : 'Folderul vechi: totul merge.')
process.exit(bad ? 1 : 0)
