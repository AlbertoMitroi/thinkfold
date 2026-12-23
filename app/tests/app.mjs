// Folosește aplicația construită ca un om și verifică ce ajunge pe disc. Cere `pnpm build` înainte.
// Sunt două șiruri de pași, fiecare cu folderul lui. Fără argument merg în paralel; `node tests/app.mjs 2` îl rulează doar pe al doilea.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import { browser } from './browser.mjs'
import { fakes, pdf } from './motor.mjs'
import { sample } from './sample.mjs'
import { serve } from './server.mjs'

const PART = Number(process.argv[2])
if (!PART) {
  const one = (n) => new Promise((ok) => {
    const p = spawn(process.execPath, [process.argv[1], n], { stdio: ['ignore', 'pipe', 'inherit'] })
    let out = ''
    p.stdout.on('data', (d) => { out += d })
    p.on('exit', (code) => { console.log(out.trimEnd()); ok(code) })
  })
  process.exit((await Promise.all([one('1'), one('2')])).some(Boolean) ? 1 : 0)
}
const PORT = (Number(process.env.THINKFOLD_TEST_PORT) || 4392) + PART
const vault = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-'))
sample(vault)
const disk = (f) => readFileSync(path.join(vault, f), 'utf8')
const has = (f) => existsSync(path.join(vault, f))
const put = (f, t) => writeFileSync(path.join(vault, f), t)
async function until(what, ok, ms = 6000) {
  const end = Date.now() + ms
  let last
  for (;;) {
    try { if (await ok()) return } catch (e) { last = e }
    if (Date.now() > end) throw new Error(`Nu s-a întâmplat: ${what}${last ? '\n' + last.message : ''}`)
    await new Promise((r) => setTimeout(r, 60))
  }
}

// Un acasă gol: testele nu ating niciodată conversațiile adevărate de pe calculator.
const home = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-acasa-'))
const logs = path.join(home, '.claude/projects/-x-gradina')
mkdirSync(logs, { recursive: true })
const said = (type, text) => JSON.stringify({ type, timestamp: '2026-02-03T10:00:00Z', cwd: '/x/gradina', ...(type === 'user' && { turnOrigin: 'human' }), message: { content: type === 'user' ? text : [{ type: 'text', text }] } }) + '\n'
writeFileSync(path.join(logs, 's1.jsonl'), said('user', 'Când tai via?') + said('assistant', 'La final de februarie.'))
// Un „claude” inventat, primul în PATH: testele nu pornesc niciodată asistentul adevărat.
const claude = fakes(path.join(home, 'bin'), [{ name: 'Chirie', text: 'E 2400 de lei pe lună. Vezi [[Garanție]].' }, { name: 'Garanție', text: 'Două chirii.' }])
const ENV = { HOME: home, THINKFOLD_USER: home, PATH: path.join(home, 'bin') + path.delimiter + process.env.PATH }
let server = await serve(vault, PORT, ENV)
const b = await browser()
const ctx = await b.newContext({ locale: 'ro-RO', viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
const problems = []
const watch = (p) => {
  p.on('pageerror', (e) => problems.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|Permissions policy|ERR_/.test(m.text())) problems.push(m.text().slice(0, 200)) })
  p.on('request', (r) => { if (!r.url().startsWith(server.url) && !/^(data|blob):/.test(r.url())) problems.push('cerere în afară: ' + r.url()) })
  return p
}
ctx.setDefaultTimeout(8000)
const page = watch(await ctx.newPage())
const mod = process.platform === 'darwin' ? 'Meta' : 'Control'
const note = async (name, p = page) => {
  await p.goto(`${server.url}/notite/${encodeURI(`Notes/${name}.md`)}`)
  await p.waitForSelector('[data-ready] .ProseMirror')
}
const end = async (p = page) => {
  // Fără clic: mijlocul paginii poate fi chiar planșa din notiță, iar clicul ar deschide-o.
  await p.locator('.ProseMirror').focus()
  await p.keyboard.press(mod === 'Meta' ? 'Meta+ArrowDown' : 'Control+End')
}
const saved = (p = page) => p.waitForSelector('.saved.saved')
/** Deschide dialogul de export din meniul de sus. */
const exporting = async () => { await page.click('.bar .menu summary'); await page.click('.menu >> text=Tipărește și exportă') }
const grab = async (way) => {
  const [down] = await Promise.all([page.waitForEvent('download'), page.click(`[data-way=${way}]`)])
  return { name: down.suggestedFilename(), data: readFileSync(await down.path()) }
}
/** În locul ferestrei de tipărire: ce document ar fi ajuns în ea și cu ce nume. */
const printing = async (go) => {
  await page.evaluate(() => {
    window.printed = null
    document.addEventListener('load', (e) => { const f = e.target; if (f.id === 'tipar') f.contentWindow.print = () => { window.printed = { html: f.srcdoc, name: document.title, images: [...f.contentDocument.images].filter((i) => i.naturalWidth).length } } }, true)
  })
  await go()
  await page.waitForFunction(() => window.printed)
  return page.evaluate(() => window.printed)
}

const first = {
  'aplicația se deschide direct, fără paginile de prezentare': async () => {
    await page.goto(server.url + '/')
    assert.equal(new URL(page.url()).pathname, '/acasa')
    assert.equal((await page.goto(server.url + '/functii')).status(), 404)
  },
  'deschiderea nu scrie nimic': async () => {
    const before = disk('Notes/De ce uităm.md')
    await note('De ce uităm')
    await page.waitForSelector('.embed svg')
    await page.waitForTimeout(900)
    assert.equal(disk('Notes/De ce uităm.md'), before)
  },
  'ce scriu ajunge pe disc, restul rămâne neatins': async () => {
    const before = disk('Notes/De ce uităm.md')
    await end()
    await page.keyboard.press('Enter')
    await page.keyboard.type('Un rând nou, cu ș și ț.')
    await until('rândul e pe disc', () => disk('Notes/De ce uităm.md').includes('Un rând nou, cu ș și ț.'))
    assert.equal(disk('Notes/De ce uităm.md').trimEnd(), before.trimEnd() + '\n\nUn rând nou, cu ș și ț.')
    await saved()
  },
  'un Enter la final nu lasă nimic în fișier': async () => {
    const before = disk('Notes/De ce uităm.md')
    await page.keyboard.press('Enter')
    await page.waitForTimeout(900)
    assert.equal(disk('Notes/De ce uităm.md'), before)
  },
  'legătură din listă, cu tastatura': async () => {
    await note('Pâine cu maia')
    await end()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Vezi [[somn')
    await page.waitForSelector('.suggest [aria-selected=true]')
    await page.keyboard.press('Enter')
    await page.keyboard.type(' azi')
    await until('legătura e pe disc', () => disk('Notes/Pâine cu maia.md').includes('Vezi [[Somn]] azi'))
    await page.waitForSelector('.near a[aria-label=Somn]')
  },
  'legătura lipsă creează notița la click': async () => {
    await note('Weekend la munte')
    await page.click('.wiki.missing')
    await page.waitForURL(/rucsac/)
    assert.ok(has('Notes/Ce luăm în rucsac.md'))
    await page.waitForSelector('.panel .back >> text=Weekend la munte')
  },
  'planșă nouă din meniul /': async () => {
    await page.waitForSelector('[data-ready] .ProseMirror')
    await page.locator('.ProseMirror').click()
    await page.keyboard.type('/planș')
    await page.locator('.milkdown-slash-menu li', { hasText: 'Planșă nouă' }).click()
    await until('planșa e în notiță', () => /!\[\[Ce luăm în rucsac, planșa 1\.excalidraw\]\]/.test(disk('Notes/Ce luăm în rucsac.md')))
    assert.ok(has('Boards/Ce luăm în rucsac, planșa 1.excalidraw'))
    await page.locator('.embed').click()
    await page.waitForURL(/planse/)
  },
  'desenez, se salvează, se redeschide': async () => {
    const f = 'Boards/Ce luăm în rucsac, planșa 1.excalidraw'
    await page.waitForSelector('.excalidraw canvas.interactive')
    const empty = disk(f)
    await page.waitForTimeout(700)
    assert.equal(disk(f), empty, 'simpla deschidere nu scrie')
    await page.keyboard.press('r')
    await page.mouse.move(600, 380); await page.mouse.down(); await page.mouse.move(820, 520, { steps: 6 }); await page.mouse.up()
    await until('dreptunghiul e pe disc', () => JSON.parse(disk(f)).elements.length === 1)
    await page.getByRole('button', { name: 'Pune o notiță' }).click()
    await page.getByRole('combobox').fill('atenție')
    await page.keyboard.press('Enter')
    await until('cardul e pe disc', () => disk(f).includes('[[Atenție]]'))
    await page.reload()
    await page.waitForSelector('.excalidraw canvas.interactive')
    await page.waitForTimeout(700)
    assert.equal(JSON.parse(disk(f)).elements.filter((e) => e.type === 'rectangle').length, 2)
    await page.goto(server.url + '/planse')
    await until('previzualizare', async () => (await page.locator('.card .preview.ok').count()) === 3)
  },
  'schimbarea din afară apare singură': async () => {
    await note('Atenție')
    put('Notes/Atenție.md', 'Rescris de alt program.\n')
    await page.waitForSelector('.ProseMirror >> text=Rescris de alt program.')
  },
  'conflict: nu se pierde niciuna dintre variante': async () => {
    await page.waitForSelector('[data-ready] .ProseMirror')
    await page.route('**/api/doc/**', (r) => (r.request().method() === 'PUT' ? setTimeout(() => r.continue(), 700) : r.continue()))
    await end()
    await page.keyboard.type(' Varianta mea.')
    put('Notes/Atenție.md', 'Varianta celuilalt.\n')
    await page.waitForSelector('.notice')
    assert.equal(disk('Notes/Atenție.md'), 'Varianta celuilalt.\n')
    await page.unroute('**/api/doc/**')
    await page.click('text=Păstrează-le pe amândouă')
    await until('copia e pe disc', () => disk('Notes/Atenție (varianta mea).md').includes('Varianta mea.'))
    await page.waitForSelector('.ProseMirror >> text=Varianta celuilalt.')
  },
  'redenumirea repară legăturile': async () => {
    await note('Somn')
    await page.fill('textarea.title', 'Somnul bun')
    await page.keyboard.press('Enter')
    await page.waitForURL(/Somnul/)
    assert.ok(!has('Notes/Somn.md') && has('Notes/Somnul bun.md'))
    assert.match(disk('Notes/De ce uităm.md'), /\[\[Somnul bun\|somnul\]\]/)
    assert.match(disk('Notes/Pâine cu maia.md'), /\[\[Somnul bun\]\]/)
  },
  'caut în conținut și deschid': async () => {
    await page.keyboard.press(mod + '+k')
    await page.keyboard.type('cuptorul incins')
    await page.keyboard.press('Enter')
    await page.waitForURL(/maia/)
    assert.ok(!has('Notes/cuptorul incins.md'))
  },
  'notez repede în ziua de azi': async () => {
    await page.keyboard.press(mod + '+j')
    await page.keyboard.type('O idee din mers')
    await page.keyboard.press('Enter')
    await until('ideea e pe disc', () => readdirSync(path.join(vault, 'Days')).some((f) => disk('Days/' + f).includes('- O idee din mers')))
    await page.click('nav >> text=Azi')
    await page.waitForSelector('.ProseMirror >> text=O idee din mers')
  },
  'imagine de pe Acasă': async () => {
    await page.goto(server.url + '/acasa')
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')
    await page.setInputFiles('input[type=file]', { name: 'poză.png', mimeType: 'image/png', buffer: png })
    await until('imaginea e în folder', () => has('Files') && readdirSync(path.join(vault, 'Files')).length === 1)
    await page.click('nav >> text=Azi')
    await until('imaginea se vede', () => page.evaluate(() => [...document.querySelectorAll('.ProseMirror img')].some((i) => i.naturalWidth === 1)))
  },
  'serverul cade: textul rămâne și se salvează la revenire': async () => {
    await note('Repetiție')
    const t = Date.now()
    await server.stop()
    assert.ok(Date.now() - t < 7000, 'serverul se oprește și cu o pagină deschisă')
    await end()
    await page.keyboard.type(' Scris fără server.')
    await page.waitForSelector('.saved.offline')
    server = await serve(vault, PORT, ENV)
    await until('textul ajunge pe disc', () => disk('Notes/Repetiție.md').includes('Scris fără server.'), 9000)
    await saved()
  },
  'scriu și plec imediat: ultimele taste nu se pierd': async () => {
    await end()
    await page.keyboard.type(' Ultimele taste')
    await page.click('nav >> text=Harta')
    await until('ultimele taste pe disc', () => disk('Notes/Repetiție.md').includes('Ultimele taste'))
  },
  'export: fiecare format al unei notițe, cu planșa în el': async () => {
    await note('De ce uităm')
    const before = disk('Notes/De ce uităm.md')
    await exporting()
    const md = await grab('md')
    assert.equal(md.name, 'De ce uităm.md')
    assert.equal(String(md.data), before)
    await exporting()
    const txt = String((await grab('txt')).data)
    assert.ok(txt.startsWith('De ce uităm\n\n') && txt.includes('repetiție') && !/\[\[|\*\*/.test(txt), txt)
    await exporting()
    const html = String((await grab('html')).data)
    assert.match(html, /<h1 class="title">De ce uităm<\/h1>/)
    assert.match(html, /<img src="data:image\/svg\+xml;base64,/)
    assert.ok(!html.includes('[[') && !html.includes('<script'))
    await exporting()
    const docx = await grab('docx')
    assert.equal(docx.name, 'De ce uităm.docx')
    const word = unzipSync(docx.data)
    assert.match(strFromU8(word['word/document.xml']), /w:val="Title"[\s\S]*De ce uităm[\s\S]*<w:drawing>/)
    assert.deepEqual([...word['word/media/image1.png'].slice(1, 4)], [...strToU8('PNG')])
    assert.equal(disk('Notes/De ce uităm.md'), before)
  },
  'tipărire: documentul curat, din meniu și cu Ctrl+P': async () => {
    const got = await printing(async () => { await exporting(); await page.click('[data-way=pdf]') })
    assert.equal(got.name, 'De ce uităm')
    assert.equal(got.images, 1)
    assert.match(got.html, /@page\{size:A4/)
    assert.equal((await printing(() => page.keyboard.press(`${mod}+p`))).name, 'De ce uităm')
    await until('titlul paginii revine', async () => { await page.mouse.click(5, 450); return (await page.title()) === 'De ce uităm · Thinkfold' })
  },
  'export: o planșă ca PNG, SVG, fișier și pe o pagină': async () => {
    await page.goto(`${server.url}/planse/${encodeURI('Boards/Curba uitării.excalidraw')}`)
    await page.waitForSelector('.excalidraw canvas')
    await exporting()
    assert.deepEqual([...(await grab('png')).data.subarray(1, 4)], [...strToU8('PNG')])
    await exporting()
    assert.match(String((await grab('svg')).data), /^<svg[\s\S]*repetiție/)
    await exporting()
    const board = await grab('excalidraw')
    assert.equal(board.name, 'Curba uitării.excalidraw')
    assert.equal(String(board.data), disk('Boards/Curba uitării.excalidraw'))
    const got = await printing(async () => { await exporting(); await page.click('[data-way=print]') })
    assert.match(got.html, /size:A4 landscape/)
    assert.equal(got.images, 1)
  },
}

const second = {
  'bifez de pe Acasă, direct în notiță, și mă răzgândesc': async () => {
    await page.goto(server.url + '/acasa')
    const before = disk('Notes/Weekend la munte.md')
    await page.getByRole('checkbox', { name: 'Rezervă cabana' }).click()
    await until('e bifată pe disc', () => disk('Notes/Weekend la munte.md') === before.replace('[ ] Rezervă', '[x] Rezervă'))
    await page.click('.toast button')
    await until('e la loc', () => disk('Notes/Weekend la munte.md') === before)
    await page.click('nav >> text=De făcut')
    await page.fill('.add input', 'Sună la cabană')
    await page.keyboard.press('Enter')
    await page.waitForSelector('.task-group >> text=Sună la cabană')
  },
  'etichete: le scriu, le văd, le deschid': async () => {
    await note('Repetiție')
    await end()
    await page.keyboard.press('Enter')
    await page.keyboard.type('#Învățat și #vară/muzică')
    await until('eticheta e curată pe disc', () => /\n#Învățat și #vară\/muzică$/.test(disk('Notes/Repetiție.md').trimEnd()))
    assert.equal(await page.locator('.ProseMirror .tag').count(), 2)
    await page.click('.title-row + .tags >> text=#Învățat')
    await page.waitForURL(/\/notite#/)
    await until('doar notița cu eticheta', async () => (await page.locator('.rows a').count()) === 1)
    await page.click('.tags >> text=Toate notițele')
    await until('toate', async () => (await page.locator('.rows a').count()) > 5)
  },
  'fixez o notiță: restul fișierului rămâne la fel': async () => {
    const before = disk('Notes/Atenție.md')
    await note('Atenție')
    await page.click('.menu summary')
    await page.click('text=Fixează')
    await until('e scris în antet', () => disk('Notes/Atenție.md') === '---\npinned: true\n---\n\n' + before)
    await page.click('nav >> text=Notițe')
    await until('stă prima', async () => (await page.locator('.rows b').first().innerText()) === 'Atenție')
    await page.click('nav >> text=Acasă')
    await page.click('.pinned >> text=Atenție')
    await page.waitForSelector('[data-ready] .ProseMirror')
    await until('titlul filei', async () => (await page.title()) === 'Atenție · Thinkfold')
    await page.click('.menu summary')
    await page.click('text=Nu mai fixa')
    await until('antetul a dispărut', () => disk('Notes/Atenție.md') === before)
  },
  'notiță nouă din șablon, și din șablonul meu': async () => {
    put('Notes/Rețetă.md', '#șablon\n\nPentru {{titlu}}\n\n## Ingrediente\n')
    await page.click('.new')
    await page.fill('.layer input[aria-label=Nume]', 'Plăcintă')
    await page.click('.options >> text=Rețetă')
    await page.click('.layer footer .btn:not(.soft)')
    await page.waitForURL(/Pl/)
    assert.equal(disk('Notes/Plăcintă.md'), 'Pentru Plăcintă\n\n## Ingrediente\n')
  },
  'dosare: fac unul, o notiță în el, apoi alt dosar înăuntru': async () => {
    await page.goto(server.url + '/notite')
    await page.click('.head >> text=Dosar nou')
    await page.fill('.layer input', 'Bucătărie')
    await page.keyboard.press('Enter')
    await page.waitForSelector('h1 >> text=Bucătărie')
    assert.ok(has('Notes/Bucătărie'))
    await page.click('.head >> text=Notiță nouă')
    await page.fill('.layer input[aria-label=Nume]', 'Supă')
    await page.keyboard.press('Enter')
    await until('notița e în dosar', () => has('Notes/Bucătărie/Supă.md'))
    await page.waitForSelector('.crumbs >> text=Bucătărie')
    await page.waitForSelector('.tree [aria-current=page] >> text=Supă')
    await page.click('.crumbs >> text=Bucătărie')
    await page.click('.head >> text=Dosar nou')
    await page.fill('.layer input', '1 Prăjituri')
    await page.keyboard.press('Enter')
    await until('dosar în dosar', () => has('Notes/Bucătărie/1 Prăjituri'))
    await page.waitForSelector('h1 >> text=1 Prăjituri')
  },
  'descarc un dosar ca arhivă': async () => {
    mkdirSync(path.join(vault, 'Notes/De dus'), { recursive: true })
    put('Notes/De dus/Lista.md', '- [ ] pâine și [[Somn]]\n')
    await page.goto(server.url + '/notite#/' + encodeURI('Notes/De dus'))
    await page.waitForSelector('h1 >> text=De dus')
    await page.click('.main summary[aria-label="Mai multe despre dosar"]')
    await page.click('text=Descarcă dosarul')
    const zip = await grab('docx')
    assert.match(zip.name, /^De dus \d{4}-\d\d-\d\d\.zip$/)
    const inside = unzipSync(zip.data)
    assert.deepEqual(Object.keys(inside), ['De dus/Lista.docx'])
    assert.match(strFromU8(unzipSync(inside['De dus/Lista.docx'])['word/document.xml']), /pâine și [\s\S]*Somn/)
    rmSync(path.join(vault, 'Notes/De dus'), { recursive: true })
    await page.goto(server.url + '/notite')
  },
  'mut o notiță în care tocmai am scris: textul merge cu ea': async () => {
    const before = disk('Notes/Weekend la munte.md')
    await note('Pâine cu maia')
    await end()
    await page.keyboard.type(' Scris chiar înainte.')
    await page.click('.bar .menu summary')
    await page.click('.menu >> text=Mută în dosar')
    await page.keyboard.type('bucat')
    await page.keyboard.press('Enter')
    await until('e în dosar, cu tot cu text', () => disk('Notes/Bucătărie/Pâine cu maia.md').includes('Scris chiar înainte.'))
    await page.waitForURL(/Buc.*maia/)
    await page.waitForSelector('[data-ready] .ProseMirror')
    await page.waitForTimeout(500)
    assert.equal(await page.locator('.notice').count(), 0)
    assert.ok(!has('Notes/Pâine cu maia.md'))
    assert.equal(disk('Notes/Weekend la munte.md'), before)
    await page.click('.toast button')
    await until('Înapoi o scoate din dosar', () => has('Notes/Pâine cu maia.md') && !has('Notes/Bucătărie/Pâine cu maia.md'))
    await page.waitForURL((u) => !/Buc/.test(u.href))
  },
  'trag o notiță și un dosar cu mouse-ul': async () => {
    await page.goto(server.url + '/notite')
    await page.locator('.rows a', { hasText: 'Pâine cu maia' }).dragTo(page.locator('.dir', { hasText: 'Bucătărie' }))
    await until('e în dosar', () => has('Notes/Bucătărie/Pâine cu maia.md'))
    await page.click('.dir')
    await page.locator('.rows a', { hasText: 'Pâine cu maia' }).dragTo(page.locator('.tree .item', { hasText: '1 Prăjituri' }))
    await until('e în dosarul dinăuntru', () => has('Notes/Bucătărie/1 Prăjituri/Pâine cu maia.md'))
    await page.locator('.tree .item', { hasText: 'Bucătărie' }).dragTo(page.locator('.tree .item', { hasText: '1 Prăjituri' }))
    await page.waitForTimeout(300)
    assert.ok(has('Notes/Bucătărie/1 Prăjituri'), 'un dosar nu intră în el însuși')
  },
  'redenumesc dosarul cu notița lui deschisă, apoi îl șterg și îl pun la loc': async () => {
    await page.goto(server.url + '/notite#/' + encodeURI('Notes/Bucătărie'))
    await page.waitForSelector('h1 >> text=Bucătărie')
    await page.click('.head .menu summary')
    await page.click('text=Redenumește')
    await page.fill('.layer input', 'Rețete')
    await page.keyboard.press('Enter')
    await page.waitForSelector('h1 >> text=Rețete')
    assert.ok(has('Notes/Rețete/1 Prăjituri/Pâine cu maia.md') && !has('Notes/Bucătărie'))
    await page.fill('.head input', 'maia')
    await until('filtrul caută și în dosarele dinăuntru', async () => (await page.locator('.rows a').count()) === 1)
    await page.click('.head .menu summary')
    await page.click('text=Șterge dosarul')
    await page.click('.layer .btn.red')
    await until('e la gunoi', () => !has('Notes/Rețete') && has('.trash/Notes/Rețete/Supă.md'))
    await page.click('.toast >> text=Pune la loc')
    await until('e la loc', () => has('Notes/Rețete/Supă.md') && has('Notes/Rețete/1 Prăjituri/Pâine cu maia.md'))
    await page.goto(server.url + '/notite#/' + encodeURI('Notes/Nu există'))
    await page.waitForSelector('text=Dosarul nu mai e aici')
    await page.click('nav >> text=Notițe')
    await page.waitForSelector('.dir >> text=Rețete')
  },
  'zilele: calendar, o zi nouă, ziua dinainte': async () => {
    await page.goto(server.url + '/zile')
    await page.locator('.month a[aria-current=date]').waitFor()
    await page.goto(server.url + '/zile#2020-02-29')
    await page.waitForSelector('h1.title >> text=29 februarie 2020')
    await page.waitForSelector('[data-ready] .ProseMirror')
    assert.ok(!has('Days/2020-02-29.md'), 'o zi deschisă nu lasă fișier')
    await page.locator('.ProseMirror').click()
    await page.keyboard.type('An bisect.')
    await until('ziua e pe disc', () => disk('Days/2020-02-29.md').trim() === 'An bisect.')
    await page.click('[aria-label="Ziua dinainte"]')
    await page.waitForSelector('h1.title >> text=28 februarie 2020')
  },
  'gunoiul păstrează fișierul, îl pune la loc și se golește doar cu acord': async () => {
    await note('Drum prin Japonia')
    await page.click('.menu summary')
    await page.click('text=Mută la gunoi')
    await page.waitForURL(/\/notite$/)
    assert.ok(!has('Notes/Drum prin Japonia.md') && has('.trash/Drum prin Japonia.md'))
    await page.goto(server.url + '/gunoi')
    await page.click('text=Pune la loc')
    await until('e înapoi', () => has('Notes/Drum prin Japonia.md') && !has('.trash/Drum prin Japonia.md'))
    await note('Plăcintă')
    await page.click('.menu summary')
    await page.click('text=Mută la gunoi')
    await page.waitForURL(/\/notite$/)
    await page.goto(server.url + '/gunoi')
    await page.click('text=Golește gunoiul')
    await page.click('.layer >> text=Renunță')
    assert.ok(has('.trash/Plăcintă.md'))
    await page.click('text=Golește gunoiul')
    await page.click('.layer .btn.red')
    await until('e gol', () => !has('.trash/Plăcintă.md'))
  },
  'aduc o arhivă cu notițe și conversații, apoi descarc tot': async () => {
    const zip = zipSync({
      'Vault/Idei 0123456789abcdef0123456789abcdef.md': strToU8('Vezi [[Somn]] și ![[p.png]]'),
      'Vault/Repetiție.md': strToU8('altă notiță cu același nume'),
      'Vault/p.png': Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64'),
      'conversations.json': strToU8(JSON.stringify([{ uuid: 'c1', name: 'Plan de grădină', chat_messages: [{ sender: 'human', text: 'Ce plantez în martie? Cheia mea e sk-ant-api03-abcdefghijklmnopqrst', created_at: '2026-03-01T10:00:00Z' }, { sender: 'assistant', content: [{ type: 'text', text: '# Mazăre\n\n```sh\n# nu e titlu\n```' }] }] }])),
    })
    const old = disk('Notes/Repetiție.md')
    await page.goto(server.url + '/setari')
    await page.setInputFiles('input[aria-label="Fișiere de adus"]', { name: 'export.zip', mimeType: 'application/zip', buffer: Buffer.from(zip) })
    await page.waitForSelector('.toast >> text=Am adus 2 notițe, o imagine și o conversație.')
    assert.equal(disk('Notes/Repetiție.md'), old)
    assert.match(disk('Notes/Idei.md'), /!\[\]\(Fi/)
    const talk = 'Chats/2026-03-01 Plan de grădină.md'
    assert.ok(!disk(talk).includes('sk-ant'))
    await page.click('nav >> text=Conversații')
    await page.click('.rows a')
    await page.waitForSelector('.said.mine >> text=Ce plantez în martie?')
    await page.waitForSelector('.said pre >> text=# nu e titlu')
    await page.locator('.said', { hasText: 'Mazăre' }).getByRole('button').click()
    await page.waitForURL(/Maz/)
    assert.match(disk('Notes/Mazăre.md'), /Din \[\[2026-03-01 Plan de grădină\|Plan de grădină\]\]/)
    await page.goto(server.url + '/setari')
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('text=Descarcă tot')])
    const all = unzipSync(readFileSync(await file.path()))
    assert.equal(strFromU8(all['Notes/Repetiție.md']), old)
    assert.ok(all[talk] && Object.keys(all).some((f) => f.startsWith('Files/')))
  },
  'conversațiile de pe calculator vin doar când le cer, apoi singure': async () => {
    const talks = () => readdirSync(path.join(vault, 'Chats')).filter((f) => f.startsWith('2026-02-03'))
    await page.goto(server.url + '/setari')
    await page.waitForSelector('text=Conversații de pe calculator')
    await page.waitForTimeout(1800)
    assert.equal(talks().length, 0, 'nu vin fără să le cer')
    await page.click('text=Adu mereu din Claude Code')
    await page.waitForSelector('.toast >> text=Am adus o conversație nouă.')
    assert.equal(talks().length, 1)
    writeFileSync(path.join(logs, 's2.jsonl'), said('user', 'Și trandafirii?') + said('assistant', 'În martie.'))
    await page.goto(server.url + '/conversatii')
    await page.waitForSelector('.rows >> text=Și trandafirii', { timeout: 6000 })
    await page.goto(server.url + '/setari')
  },
  'din documente, un wiki, care se poate anula': async () => {
    await page.click('.side >> text=Surse')
    await page.waitForSelector('.drop')
    await page.setInputFiles('input[aria-label="Documente"]', [{ name: 'Contract.pdf', mimeType: 'application/pdf', buffer: Buffer.from(pdf([['Chiria e 2400 de lei.'], ['Garantia: doua chirii.']])) }, { name: 'gol.txt', mimeType: 'text/plain', buffer: Buffer.from(' ') }])
    await page.waitForSelector('.toast.bad >> text=gol.txt: Documentul nu are text.')
    await page.waitForSelector('.src >> text=Contract.pdf')
    assert.match(disk('Sources/Contract.pdf.md'), /### Pagina 2\n\nGarantia/)
    assert.ok(has('Sources/Originals/Contract.pdf'))
    await page.waitForSelector('.where-to >> text=Textul ajunge la Anthropic')
    await page.fill('.ask textarea', 'doar sumele')
    await page.click('.ask >> text=Fă wiki-ul')
    await page.waitForSelector('.result >> text=2 pagini noi')
    await page.waitForSelector('.src >> text=2 pagini în wiki')
    assert.match(JSON.parse(readFileSync(claude.log, 'utf8')).prompt, /doar sumele[\s\S]*Garantia: doua chirii/)
    assert.equal(disk('Notes/Wiki/Chirie.md'), 'E 2400 de lei pe lună. Vezi [[Garanție]].\n\n## Surse\n\n- [[Contract.pdf]]\n')
    await page.click('.src >> text=Contract.pdf')
    await page.waitForSelector('.talk >> text=Chiria e 2400 de lei.')
    const [down] = await Promise.all([page.waitForEvent('download'), page.click('text=Descarcă originalul')])
    assert.equal(down.suggestedFilename(), 'Contract.pdf')
    await page.click('text=Tipărește și exportă')
    assert.match(String((await grab('txt')).data), /Chiria e 2400 de lei\./)
    await page.click('.chips >> text=Chirie')
    await page.waitForSelector('[data-ready] .ProseMirror >> text=E 2400')
    await page.goto(server.url + '/surse')
    await page.click('.passes >> text=Anulează')
    await page.waitForSelector('.toast >> text=Totul e ca înainte.')
    assert.ok(!has('Notes/Wiki/Chirie.md'))
    await page.waitForSelector('.src >> text=nou')
    await page.goto(server.url + '/setari')
  },
  'seara: culorile se schimbă și rămân așa': async () => {
    const paper = () => page.evaluate(() => getComputedStyle(document.querySelector('.main')).backgroundColor)
    const day = await paper()
    await page.click('.options >> text=Întunecat')
    await until('fundalul e închis', async () => (await paper()) !== day)
    await page.reload()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark')
    await page.click('.options >> text=Automat')
  },
  'adresă greșită: pagină pe înțeles, cu 404': async () => {
    const r = await page.goto(server.url + '/nu-exista')
    assert.equal(r.status(), 404)
    await page.click('text=Deschide Thinkfold')
    await page.waitForSelector('.home-page')
  },
  'pe telefon ajung oriunde': async () => {
    await page.setViewportSize({ width: 375, height: 812 })
    for (const [text, url] of [['Harta', /harta/], ['Setări', /setari/], ['Planșe', /planse/]]) {
      await page.click('text=Mai mult')
      await page.click(`.places >> text=${text}`)
      await page.waitForURL(url)
    }
    for (const u of ['/acasa', '/notite', '/de-facut', '/zile', '/setari', '/gunoi', '/conversatii', '/surse', '/harta']) {
      await page.goto(server.url + u)
      await page.waitForTimeout(250)
      assert.ok(await page.evaluate(() => [document.documentElement, ...document.querySelectorAll('.main, .page')].every((e) => e.scrollWidth <= e.clientWidth)), u + ' iese în lateral')
    }
    await page.click('.plus')
    await page.waitForSelector('.layer input')
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 1440, height: 900 })
  },
  'fereastra dă focusul înapoi, iar serverul căzut se spune': async () => {
    await page.goto(server.url + '/notite')
    await page.locator('.side .new').focus()
    await page.keyboard.press('Enter')
    await page.waitForSelector('.layer input')
    await page.keyboard.press('Escape')
    await until('focusul e pe Nou', () => page.evaluate(() => document.activeElement.classList.contains('new')))
    await page.route('**/api/**', (r) => r.abort())
    await page.reload()
    await page.waitForSelector('.gone >> text=nu răspunde')
    await page.unroute('**/api/**')
  },
  'pe telefon, un cuvânt lung nu lățește pagina, iar uneltele planșei rămân pe ecran': async () => {
    const word = 'lungime'.repeat(14)
    put('Notes/Cuvânt.md', `${word}\n\n#${word}\n`)
    put('Boards/Goală.excalidraw', JSON.stringify({ type: 'excalidraw', version: 2, elements: [], appState: {}, files: {} }))
    await page.setViewportSize({ width: 390, height: 844 })
    await note('Cuvânt')
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.page')].every((e) => e.scrollWidth <= e.clientWidth)), 'notița iese în lateral')
    await page.goto(server.url + '/planse/' + encodeURI('Boards/Goală.excalidraw'))
    await page.waitForSelector('.board .put')
    const out = await page.evaluate(() => [...document.querySelectorAll('.board .App-toolbar, .board .put')].filter((e) => { const r = e.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth }).length)
    assert.equal(out, 0, 'uneltele ies din ecran')
    await page.setViewportSize({ width: 1440, height: 900 })
    rmSync(path.join(vault, 'Boards/Goală.excalidraw'))
    rmSync(path.join(vault, 'Notes/Cuvânt.md'))
  },
  'harta: ținuturi, zoom, zbor la un dosar și la o notiță': async () => {
    for (const [dir, names] of [['Grădină', ['Via', 'Roșii', 'Compost', 'Răsaduri', 'Gard', 'Udat', 'Meri', 'Pruni']], ['Bucătărie', ['Zacuscă', 'Borș', 'Cozonac', 'Murături', 'Dulceață', 'Sarmale', 'Plăcintă', 'Aluat']]]) {
      mkdirSync(path.join(vault, 'Notes', dir), { recursive: true })
      names.forEach((n, i) => put(`Notes/${dir}/${n}.md`, `Despre ${n}. Vezi [[${names[(i + 1) % names.length]}]].\n`))
    }
    const before = disk('Notes/Grădină/Via.md')
    await page.goto(server.url + '/harta')
    await page.waitForSelector('.map canvas[data-layout]')
    const level = () => page.getAttribute('.map', 'data-level')
    const spot = async (name) => {
      const c = await page.locator('.map canvas').boundingBox()
      const p = await page.evaluate((n) => document.querySelector('.map canvas').spot(n), name)
      return [c.x + p.x, c.y + p.y]
    }
    await until('Grădină e pe hartă', () => page.evaluate(() => document.querySelector('.map canvas').spot('Grădină')))
    for (let i = 0; i < 4; i++) await page.click('.zoom [aria-label="Micșorează"]')
    await until('de departe se văd ținuturile', async () => (await level()) === 'departe')
    await page.mouse.click(...await spot('Grădină'))
    await until('am zburat în Grădină', async () => (await page.getAttribute('.map', 'data-where')) === 'Grădină')
    assert.match(await page.textContent('.map-way'), /Tot.*Grădină/)
    await page.locator('.map canvas').focus()
    await page.keyboard.press('Escape')
    await until('Escape cuprinde iar tot', async () => (await page.getAttribute('.map', 'data-where')) === '')
    // Derularea mărește, și cu rotița, și cu două degete pe trackpad: multe evenimente mici, apoi inerția.
    const zoomed = (dy, times) => page.evaluate(async ([dy, times]) => {
      const c = document.querySelector('.map canvas'), r = c.getBoundingClientRect()
      const wide = () => c.spot('Bucătărie').x - c.spot('Grădină').x
      const from = wide()
      for (let i = 0; i < times; i++) { c.dispatchEvent(new WheelEvent('wheel', { deltaY: dy, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, bubbles: true, cancelable: true })); await new Promise((ok) => setTimeout(ok, 12)) }
      await new Promise((ok) => setTimeout(ok, 500))
      return wide() / from
    }, [dy, times])
    const slow = await zoomed(-8, 20)
    assert.ok(slow > 1.1 && slow < 1.8, `derulare ușoară: ${slow}`)
    const flick = await zoomed(-180, 12)
    assert.ok(flick > 1.5 && flick < 4, `gest scurt cu inerție: ${flick}`)
    assert.ok(await zoomed(180, 40) < 0.5, 'înapoi')
    await page.locator('.map canvas').focus()
    await page.keyboard.press('0')
    await page.fill('.map-find input', 'compost')
    await page.keyboard.press('Enter')
    await until('căutarea duce aproape', async () => (await level()) === 'fise')
    await page.waitForTimeout(1300)
    await page.mouse.click(...await spot('Compost'))
    await page.waitForURL(/Compost/)
    assert.equal(disk('Notes/Grădină/Via.md'), before)
  },
  'altă pagină web nu poate citi notițele': async () => {
    const r = await fetch(server.url + '/api/vault', { headers: { origin: 'https://exemplu.ro', 'sec-fetch-site': 'cross-site' } })
    assert.equal(r.status, 403)
  },
}

let bad = 0
for (const [name, run] of Object.entries(PART === 1 ? first : second)) {
  try { await run(); console.log('✓', name) } catch (e) {
    bad++
    console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    '))
    if (process.env.SHOTS) await page.screenshot({ path: path.join(process.env.SHOTS, `esec-${PART}-${bad}.png`) })
  }
}
if (problems.length) { bad++; console.log('✗ probleme în pagină:\n   ', [...new Set(problems)].join('\n    ')) }
await b.close()
await server.stop()
for (const d of [vault, home]) rmSync(d, { recursive: true, force: true })
console.log(bad ? `Partea ${PART}: ${bad} probleme` : `Partea ${PART}: totul merge.`)
process.exit(bad ? 1 : 0)
