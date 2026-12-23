/** Ce a găsit vânătoarea de buguri în partea fără interfață. */
import { spawn } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, promises as fs, readFileSync, statSync, writeFileSync, readdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { nameProblem } from '../src/core/doc'
import { fit } from '../src/core/import'
import { speak, t } from '../src/core/lang'
import { byDocument, findNote } from '../src/server/find'
import { api, body, pathOf } from '../src/server/store'
import { Vault } from '../src/server/vault'

vi.mock('server-only', () => ({}))

let dir: string
let v: Vault
const old = { ...process.env }
const at = (...p: string[]) => path.join(dir, ...p)
const put = (rel: string, text: string) => { mkdirSync(path.dirname(at(rel)), { recursive: true }); writeFileSync(at(rel), text) }
const get = (rel: string) => readFileSync(at(rel), 'utf8')
const bytes = (s: string) => new TextEncoder().encode(s)
const lone = /[\ud800-\udbff](?![\udc00-\udfff])/
/** Drepturile pe fișiere înseamnă altceva pe Windows, iar pentru root nu înseamnă nimic. */
const rights = process.platform !== 'win32' && process.getuid?.() !== 0

beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-'))
  Object.assign(process.env, { THINKFOLD_HOME: dir + '-acasa', THINKFOLD_VAULT: dir, THINKFOLD_LANG: 'ro' })
  delete process.env.THINKFOLD_LOCK
  speak('ro')
  v = new Vault(dir)
})
afterEach(async () => { process.env = { ...old }; speak('ro'); await fs.rm(dir, { recursive: true, force: true }) })

describe('mai mulți scriu deodată', () => {
  it('două instanțe pe același folder, ca aplicația și serverul MCP, nu pierd niciun rând', async () => {
    await v.create('Jurnal', 'note', 'început\n')
    const all = [v, new Vault(dir), new Vault(dir), new Vault(dir)]
    await Promise.all(Array.from({ length: 40 }, (_, i) => all[i % 4].append('Notițe/Jurnal.md', `rând ${i}.`)))
    const text = get('Notițe/Jurnal.md')
    for (let i = 0; i < 40; i++) expect(text).toContain(`rând ${i}.`)
    expect(existsSync(at('.thinkfold/lock'))).toBe(false)
  })
  it('un zăvor rămas de la un program omorât nu blochează scrierea', async () => {
    await v.create('A', 'note', 'unu\n')
    const dead = spawn(process.execPath, ['-e', ''])
    await new Promise((ok) => dead.on('exit', ok))
    put('.thinkfold/lock', String(dead.pid))
    await v.append('Notițe/A.md', 'doi')
    expect(get('Notițe/A.md')).toBe('unu\n\ndoi\n')
  })
  it('zăvorul uitat îl scoate unul singur, chiar dacă îl văd mai mulți deodată', async () => {
    await v.create('A', 'note', 'unu\n')
    const dead = spawn(process.execPath, ['-e', ''])
    await new Promise((ok) => dead.on('exit', ok))
    for (let n = 0; n < 12; n++) {
      put('.thinkfold/lock', String(dead.pid))
      await Promise.all(Array.from({ length: 10 }, (_, i) => new Vault(dir).append('Notițe/A.md', `rând ${n}.${i};`)))
    }
    const text = get('Notițe/A.md')
    for (let n = 0; n < 12; n++) for (let i = 0; i < 10; i++) expect(text).toContain(`rând ${n}.${i};`)
    expect(readdirSync(at('.thinkfold')).filter((f) => f.startsWith('lock'))).toEqual([])
  })
})

describe.skipIf(!rights)('drepturi pe fișiere', () => {
  it('o notiță închisă pentru alții rămâne închisă după salvare', async () => {
    put('Notițe/A.md', 'unu\n')
    chmodSync(at('Notițe/A.md'), 0o600)
    await v.append('Notițe/A.md', 'doi')
    expect(statSync(at('Notițe/A.md')).mode & 0o777).toBe(0o600)
  })
  it('o notiță doar pentru citire nu se rescrie', async () => {
    put('Notițe/A.md', 'unu\n')
    chmodSync(at('Notițe/A.md'), 0o400)
    await expect(v.append('Notițe/A.md', 'doi')).rejects.toMatchObject({ status: 403 })
    expect(get('Notițe/A.md')).toBe('unu\n')
  })
  it('un subfolder închis nu ascunde restul, dar oprește arhiva', async () => {
    put('Notițe/A.md', 'unu')
    put('Notițe/Închis/B.md', 'doi')
    chmodSync(at('Notițe/Închis'), 0)
    try {
      expect((await v.list()).map((i) => i.name)).toEqual(['A'])
      expect(await v.dirs()).toEqual(['Notițe/Închis'])
      await expect(v.everything()).rejects.toMatchObject({ code: 'EACCES' })
    } finally { chmodSync(at('Notițe/Închis'), 0o755) }
  })
  it('o legătură într-un fișier în care nu se poate scrie nu le lasă vechi și pe celelalte', async () => {
    put('Notițe/A.md', 'x')
    put('Notițe/B.md', '[[A]]')
    put('Notițe/C.md', '[[A]]')
    chmodSync(at('Notițe/B.md'), 0o400)
    const out = await v.rename('Notițe/A.md', 'Nou')
    expect(out).toMatchObject({ changed: 1, left: ['Notițe/B.md'] })
    expect(get('Notițe/C.md')).toBe('[[Nou]]')
  })
})

describe('nume', () => {
  it('redenumirea nu poate ascunde o notiță de la rădăcină', async () => {
    put('Radacina.md', 'x')
    await expect(v.rename('Radacina.md', 'CLAUDE')).rejects.toMatchObject({ status: 400 })
    expect(existsSync(at('Radacina.md'))).toBe(true)
  })
  it('încape și pe discurile care numără octeți', () => {
    expect(nameProblem('漢'.repeat(100))).toMatch(/prea lung/)
    expect(nameProblem('ă'.repeat(120))).toBeNull()
  })
  it('tăierea nu rupe un emoji în două', async () => {
    expect(fit('a'.repeat(119) + '😀')).toBe('a'.repeat(119))
    expect(nameProblem(fit('漢'.repeat(200)))).toBeNull()
    await v.bring([{ path: 'a'.repeat(119) + '😀.md', data: bytes('unu') }])
    put('Notițe/E.md', 'a' + '😀'.repeat(300))
    for (const i of await v.list()) { expect(i.name).not.toMatch(lone); expect(i.excerpt).not.toMatch(lone) }
    expect((await v.search('a'))[0].snippet).not.toMatch(lone)
  })
  it('o arhivă cu „./” în drumuri se aduce întreagă', async () => {
    expect(await v.bring([{ path: './sub/Idee.md', data: bytes('unu') }])).toMatchObject({ notes: 1 })
  })
})

it('arhiva cu tot, adusă înapoi într-un folder gol, își păstrează dosarele', async () => {
  put('Notițe/Bucătărie/Prăjituri/Tartă.md', '[[Cuptor]]')
  put('Notițe/Bucătărie/Plan.excalidraw', '{"elements":[]}')
  put('Planșe/Liber.excalidraw', '{"elements":[]}')
  put('Zile/2026-01-02.md', 'zi')
  put('Notițe/Cuptor.md', 'x')
  const all = await v.everything()
  const other = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-'))
  try {
    const back = new Vault(other)
    await back.bring([{ path: 'a.zip', data: zipSync(Object.fromEntries(all.map((f) => [f.path, f.data]))) }])
    expect((await back.list()).map((i) => i.path).sort()).toEqual((await v.list()).map((i) => i.path).sort())
  } finally { await fs.rm(other, { recursive: true, force: true }) }
})

it('același document nu vine de două ori după ce se schimbă limba', async () => {
  await v.addSource('Contract.pdf', '### Pagina 1\n\nChiria.\n\n### Pagina 2\n\nFără text pe pagina asta.', { day: '2026-01-01' })
  speak('en')
  expect(await v.addSource('Contract.pdf', '### Page 1\n\nChiria.\n\n### Page 2\n\nNo text on this page.', { day: '2026-01-02' })).toMatchObject({ same: true })
})

it('o zi care nu există nu primește pagină', async () => {
  for (const day of ['2026-13-99', '2026-02-30', '2026-1-1']) await expect(v.capture(day, 'x')).rejects.toMatchObject({ status: 400 })
  await expect(v.capture('2028-02-29', 'x')).resolves.toBeTruthy()
})

it('un document se găsește după numele lui, chiar dacă sursa se cheamă altfel', async () => {
  await v.create('contract', 'note', 'notița mea')
  const { path: p } = await v.addSource('contract.md', 'text', { day: '2026-01-01' })
  expect(p).toBe('Surse/contract (sursă).md')
  expect(byDocument(await v.list(), 'Contract').map((i) => i.path)).toEqual([p])
  await v.addSource('Act.pdf', 'text', { day: '2026-01-01' })
  expect((await findNote(v, 'act')).it.path).toBe('Surse/Act.pdf.md')
  await v.addSource('Act.docx', 'altul', { day: '2026-01-01' })
  await expect(findNote(v, 'act')).rejects.toMatchObject({ status: 409 })
})

describe('API', () => {
  const ask = (init?: RequestInit, lang = 'en') => new Request('http://127.0.0.1:4310/api/x', { method: 'POST', ...init, headers: { host: '127.0.0.1:4310', 'accept-language': lang } })
  beforeEach(() => { delete process.env.THINKFOLD_LANG })

  it('un corp greșit e cerere greșită, nu problemă de disc', async () => {
    const run = api(async (req) => body(req))
    for (const b of ['null', '[]', '5', '"x"', '{', '']) expect((await run(ask({ body: b }), {})).status).toBe(400)
  })
  it('numele cu „%” ajunge neschimbat la disc', async () => {
    expect(await pathOf({ params: Promise.resolve({ path: ['Notițe', '100% sigur %25.md'] }) })).toBe('Notițe/100% sigur %25.md')
  })
  it('greșelile discului au mesaj și cod, fără drumuri de pe calculator', async () => {
    for (const [code, status] of [['EACCES', 403], ['ENOSPC', 507], ['ENAMETOOLONG', 400], ['EISDIR', 409]] as const) {
      const res = await api(async () => { throw Object.assign(new Error(`${code}: ${dir}/x`), { code }) })(ask(), {})
      expect(res.status).toBe(status)
      expect(await res.text()).not.toContain(dir)
    }
  })
  it('două cereri deodată, în limbi diferite, își păstrează fiecare limba', async () => {
    const run = api(async () => { await new Promise((ok) => setTimeout(ok, 20)); return t('română', 'engleză') })
    const [ro, en] = await Promise.all([run(ask({}, 'ro'), {}), run(ask({}, 'en'), {})])
    expect(await ro.json()).toBe('română')
    expect(await en.json()).toBe('engleză')
  })
})
