/** Ce a găsit revizia de siguranță la Surse și la wiki-ul din documente. */
import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, promises as fs, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { strToU8, zipSync } from 'fflate'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { speak } from '../src/core/lang'
import { wikiDir } from '../src/core/sources'
import { pagesOf, putPage } from '../src/core/wiki'
import { byRule } from '../src/server/engines'
import { flow, readPaper } from '../src/server/papers'
import { key, ticket } from '../src/server/pass'
import { Vault } from '../src/server/vault'
import { addSources, startWiki, stopWiki, undoWiki } from '../src/server/wiki'
import { fakes, pdf } from './motor.mjs'

vi.mock('server-only', () => ({}))

let dir: string
let v: Vault
const old = { ...process.env }
const at = (...p: string[]) => path.join(dir, ...p)
const inV = (rel: string) => at('V', rel)
const get = (rel: string) => readFileSync(inV(rel), 'utf8')
const has = (rel: string) => existsSync(inV(rel))
const bytes = (s: string) => new TextEncoder().encode(s)
const no = () => undefined
beforeEach(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-'))
  await fs.mkdir(at('V'))
  v = new Vault(at('V'))
  Object.assign(process.env, { THINKFOLD_HOME: at('acasa'), THINKFOLD_USER: dir, PATH: at('bin'), THINKFOLD_VAULT: at('V'), THINKFOLD_LANG: 'ro' })
  delete process.env.THINKFOLD_POLICY
})
afterEach(async () => { await stopWiki(); process.env = { ...old }; await fs.rm(dir, { recursive: true, force: true }) })
const two = () => addSources(v, [{ name: 'a.txt', data: bytes('Chirie unu') }, { name: 'b.txt', data: bytes('Chirie doi') }])
const BOTH = ['Sources/a.txt.md', 'Sources/b.txt.md']
const rules = (p: object) => { writeFileSync(at('p.json'), JSON.stringify(p)); process.env.THINKFOLD_POLICY = at('p.json') }
const ms = async (job: () => unknown) => { const t = performance.now(); try { await job() } catch {} return performance.now() - t }

describe.skipIf(process.platform === 'win32')('o trecere', () => {
  it('1. anularea nu șterge ce a scris omul între două bucăți, nici în pagina veche, nici în cea nouă', async () => {
    await v.create('Veche', 'note', 'Text vechi al omului.\n', (await v.addDir('Wiki')).path)
    const f = fakes(at('bin'), [{ name: 'Veche', text: 'Din documentul unu.' }, { name: 'Noua', text: 'Pagină din unu.' }])
    await two()
    let edited = false
    const { done } = await startWiki(v, { sources: BOTH, engine: 'claude' }, (r) => {
      if (r.step !== 1 || edited) return
      edited = true
      for (const p of ['Veche', 'Noua']) appendFileSync(inV(`Notes/Wiki/${p}.md`), '\nRÂND SCRIS DE OM\n')
      f.set([{ name: 'Veche', text: 'Din documentul doi.' }, { name: 'Noua', text: 'Pagină din doi.' }])
    })
    const u = await undoWiki(v, (await done).id)
    expect(u.kept.sort()).toEqual(['Notes/Wiki/Noua.md', 'Notes/Wiki/Veche.md'])
    for (const p of u.kept) expect(get(p)).toContain('RÂND SCRIS DE OM')
  })

  it('3. modelul nu poate aduce argumente sau comenzi', async () => {
    fakes(at('bin'), [])
    await two()
    for (const model of ['x" & echo PWNED>pwn.txt & "', '--dangerously-skip-permissions', 'a b', 'x'.repeat(101)])
      await expect(startWiki(v, { sources: BOTH, engine: 'claude', model })).rejects.toMatchObject({ status: 400 })
    expect((await (await startWiki(v, { sources: BOTH, engine: 'claude', model: 'claude-sonnet-4.5' })).done).state).toBe('gata')
  })

  it('12. o singură trecere și între procese, iar o blocare rămasă după o oprire bruscă nu ține', async () => {
    const f = fakes(at('bin'), [{ name: 'A', text: 'b' }])
    await two()
    const first = await (await startWiki(v, { sources: BOTH, engine: 'claude' })).done
    const other = spawn(process.execPath, ['-e', 'setTimeout(()=>{}, 30000)'])
    const lock = at('acasa', 'wiki', 'lock')
    writeFileSync(lock, String(other.pid))
    await expect(startWiki(v, { sources: BOTH, engine: 'claude' })).rejects.toMatchObject({ status: 409 })
    await expect(undoWiki(v, first.id)).rejects.toMatchObject({ status: 409 })
    const gone = new Promise((ok) => other.on('exit', ok))
    other.kill()
    await gone
    f.set([])
    expect((await (await startWiki(v, { sources: BOTH, engine: 'claude' })).done).state).toBe('gata')
    expect(existsSync(lock)).toBe(false)
    // Două porniri deodată, în același proces.
    const both = await Promise.allSettled([startWiki(v, { sources: BOTH, engine: 'claude' }), startWiki(v, { sources: BOTH, engine: 'claude' })])
    expect(both.map((r) => r.status).sort()).toEqual(['fulfilled', 'rejected'])
  })

  it('13. scoate doar variabilele de sesiune, nu și pe cele de furnizor', async () => {
    const f = fakes(at('bin'), [])
    Object.assign(process.env, { CLAUDECODE: '1', CLAUDE_CODE_ENTRYPOINT: 'x', CLAUDE_CODE_SESSION_ID: 'x', CLAUDE_CODE_USE_BEDROCK: '1', CLAUDE_CODE_USE_VERTEX: '1' })
    await two()
    await (await startWiki(v, { sources: BOTH, engine: 'claude' })).done
    const env = JSON.parse(readFileSync(f.log, 'utf8')).env.filter((k: string) => /^(CLAUDECODE|CLAUDE_CODE_)/.test(k)).sort()
    expect(env).toEqual(['CLAUDE_CODE_USE_BEDROCK', 'CLAUDE_CODE_USE_VERTEX'])
  })

  it('Stop omoară și nepoții care țin țeava deschisă', async () => {
    mkdirSync(at('bin'))
    writeFileSync(at('bin', 'claude'), `#!${process.execPath}\nconst c=require('node:child_process').spawn(process.execPath,['-e','process.on("SIGTERM",()=>{});setTimeout(()=>{},30000)'],{stdio:['ignore','inherit','inherit']}); require('node:fs').writeFileSync(${JSON.stringify(at('pid'))}, String(c.pid)); setTimeout(()=>{},60000)\n`, { mode: 0o755 })
    await two()
    await startWiki(v, { sources: BOTH, engine: 'claude' })
    await vi.waitFor(() => expect(existsSync(at('pid'))).toBe(true), { timeout: 5000 })
    await new Promise((ok) => setTimeout(ok, 300))
    const t = Date.now()
    await stopWiki()
    expect(Date.now() - t).toBeLessThan(8000)
    await vi.waitFor(() => expect(() => process.kill(Number(readFileSync(at('pid'), 'utf8')), 0)).toThrow(), { timeout: 3000 })
  }, 20_000)

  it('o anulare întreruptă la mijloc pune la loc restul și se poate relua', async () => {
    fakes(at('bin'), [{ name: 'Unu', text: 'a' }, { name: 'Doi', text: 'b' }])
    await two()
    const r = await (await startWiki(v, { sources: BOTH, engine: 'claude' })).done
    const trash = v.trash.bind(v)
    v.trash = (rel) => (rel.endsWith('Doi.md') ? Promise.reject(new Error('disc')) : trash(rel))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    await expect(undoWiki(v, r.id)).rejects.toMatchObject({ status: 500 })
    expect(has('Notes/Wiki/Unu.md')).toBe(false)
    v.trash = trash
    expect(await undoWiki(v, r.id)).toMatchObject({ back: 1, kept: [] })
    expect(has('Notes/Wiki/Doi.md')).toBe(false)
    vi.restoreAllMocks()
  })

  it('o versiune de Codex care reușește nu e socotită stricată doar fiindcă stderr pomenește un argument', async () => {
    const f = fakes(at('bin'), [{ name: 'A', text: 'b' }])
    const body = readFileSync(at('bin', 'codex'), 'utf8').replace('setTimeout(() => {', 'console.error("Documentul zice: unexpected argument")\nsetTimeout(() => {')
    writeFileSync(at('bin', 'codex'), body)
    await two()
    expect((await (await startWiki(v, { sources: BOTH, engine: 'codex' })).done).state).toBe('gata')
    f.set({ error: "error: unexpected argument '--disable' found" })
    expect((await (await startWiki(v, { sources: BOTH, engine: 'codex' })).done).error).toContain('Codex')
  })

  it('4. de pe telefon nu se pornește o trecere, dar se poate opri și anula', async () => {
    fakes(at('bin'), [{ name: 'A', text: 'b' }])
    process.env.OLLAMA_HOST = '127.0.0.1:4779'
    await two()
    const route = await import('../src/app/api/wiki/route')
    mkdirSync(at('acasa'), { recursive: true })
    writeFileSync(at('acasa', 'config.json'), JSON.stringify({ phone: { host: 'mac.tail.ts.net', port: 443, logins: ['eu@ex.com'] } }))
    const k = key(true)!
    const phone = (method: string, body?: object, q = '') => new Request('http://mac.tail.ts.net/api/wiki' + q, { method, body: body && JSON.stringify(body), headers: { host: 'mac.tail.ts.net', 'tailscale-user-login': 'eu@ex.com', cookie: `thinkfold=${ticket(k)}` } })
    const here = (method: string, body?: object, q = '') => new Request('http://127.0.0.1:4760/api/wiki' + q, { method, body: body && JSON.stringify(body), headers: { host: '127.0.0.1:4760' } })
    const ask = { sources: BOTH, engine: 'claude' }
    const no = await route.POST(phone('POST', ask), {})
    expect(no.status).toBe(403)
    expect((await no.json()).error).toContain('de pe calculator')
    expect(await (await route.GET(phone('GET', undefined, '?tot'), {})).json()).toMatchObject({ here: false })
    expect(await (await route.GET(here('GET', undefined, '?tot'), {})).json()).toMatchObject({ here: true })
    expect((await route.DELETE(phone('DELETE'), {})).status).toBe(200)
    expect((await route.POST(here('POST', ask), {})).status).toBe(200)
    // Asistentul inventat e un proces adevărat: sub încărcare îi ia peste o secundă.
    await vi.waitFor(async () => expect((await (await route.GET(here('GET'), {})).json()).now).toBeNull(), 15_000)
    const [run] = (await (await route.GET(phone('GET'), {})).json()).runs
    expect((await route.PUT(phone('PUT', { id: run.id }), {})).status).toBe(200)
  })
})

it('5. cu Ollama, doar un model din listă: nimic din cloud', async () => {
  const got: string[] = []
  const s = createServer((q, r) => {
    let b = ''
    q.on('data', (d) => { b += d }).on('end', () => {
      if (q.url === '/api/tags') return r.end(JSON.stringify({ models: [{ name: 'mic:latest' }, { name: 'gpt-oss:120b-cloud' }, { name: 'alias:latest' }] }))
      if (q.url === '/api/show') return r.end(JSON.stringify({ capabilities: ['completion'], ...(b.includes('alias') && { remote_host: 'https://ollama.com' }) }))
      got.push(JSON.parse(b).model)
      r.end(JSON.stringify({ message: { content: '{"pages":[]}' } }))
    })
  })
  await new Promise<void>((ok) => s.listen(0, '127.0.0.1', ok))
  process.env.OLLAMA_HOST = `127.0.0.1:${(s.address() as AddressInfo).port}`
  rules({ engines: ['ollama'] })
  await two()
  for (const model of ['gpt-oss:120b-cloud', 'alias:latest', 'altul', undefined])
    await expect(startWiki(v, { sources: BOTH, engine: 'ollama', model })).rejects.toMatchObject({ status: 400 })
  expect(got).toEqual([])
  expect((await (await startWiki(v, { sources: BOTH, engine: 'ollama', model: 'mic:latest' })).done).state).toBe('gata')
  s.close()
})

it('2. lista surselor se desparte fără să înghețe', async () => {
  for (const text of ['## Surse\n' + '- [[a]] - [[a]] '.repeat(18) + '\ny', '## Surse\n' + '- [[a]] '.repeat(5000) + '\ny', 'x\n## Surse' + ' '.repeat(50_000) + 'y'])
    expect(await ms(() => pagesOf({ pages: [{ name: 'x', text }] }, 'big'))).toBeLessThan(1000)
}, 60_000)

describe('pagina scrisă', () => {
  it('6. nu scrie peste nicio notiță a omului cu nume apropiat', async () => {
    await v.addDir('Wiki')
    await v.create('Buget', 'note', 'nota omului 1\n')
    await v.create('Buget (wiki)', 'note', 'nota omului 2\n')
    const put = await putPage(v, { name: 'Buget', text: 'din document' }, 'doc', no)
    expect(put!.path).toBe('Notes/Wiki/Buget (wiki 2).md')
    expect(get('Notes/Buget (wiki).md')).toBe('nota omului 2\n')
  })

  it('în engleză, sursele stau sub „Sources”, iar o pagină veche își păstrează titlul', async () => {
    speak('en')
    try {
      const { path: p } = (await putPage(v, { name: 'Rent', text: 'It is 2400.' }, 'a.txt', no))!
      expect(get(p)).toBe('It is 2400.\n\n## Sources\n\n- [[a.txt]]\n')
      await putPage(v, { name: 'Rent', text: 'Due on the fifth.' }, 'b.txt', no)
      expect(get(p)).toBe('It is 2400.\n\n### From b.txt\n\nDue on the fifth.\n\n## Sources\n\n- [[a.txt]]\n- [[b.txt]]\n')
      speak('ro')
      await putPage(v, { name: 'Rent', text: 'Se plătește prin bancă.' }, 'c.txt', no)
      expect(get(p)).toContain('### Din c.txt')
      expect(get(p)).toContain('## Sources\n\n- [[a.txt]]\n- [[b.txt]]\n- [[c.txt]]\n')
      expect(get(p)).not.toContain('## Surse')
    } finally { speak('ro') }
  })
  it('6. un dosar „wiki” al omului nu e al aplicației, dar wiki-ul mutat rămâne al ei', async () => {
    const mine = await v.addDir('wiki', (await v.addDir('Proiecte')).path)
    const n = await v.create('Jurnal', 'note', 'Unu doi trei.\n', mine.path)
    const h = (await v.read(n.path)).hash
    const put = await putPage(v, { name: 'Jurnal', text: 'altceva' }, 'doc', () => h)
    expect(put!.path).toBe('Notes/Wiki/Jurnal (wiki).md')
    expect(get(n.path)).toBe('Unu doi trei.\n')
    // Wiki-ul făcut de noi, mutat de om în alt dosar.
    await addSources(v, [{ name: 'a.txt', data: bytes('a') }])
    await v.trash(put!.path)
    await fs.rm(inV('Notes/Wiki'), { recursive: true })
    await v.addDir('Arhiva')
    const w = await v.addDir('Wiki')
    await putPage(v, { name: 'Chirie', text: 'E 2400.' }, 'a.txt', no)
    const moved = (await v.placeDir(w.path, 'Notes/Arhiva')).path
    expect(wikiDir(await v.dirs(), await v.list())).toBe(moved)
    expect((await putPage(v, { name: 'Altă pagină', text: 'x' }, 'a.txt', no))!.path).toBe(`${moved}/Altă pagină.md`)
  })

  it('7. un asistent nu poate face un fișier de instrucțiuni', async () => {
    for (const name of ['CLAUDE', 'agents', 'Gemini', 'CLAUDE.local']) {
      const [p] = pagesOf({ pages: [{ name, text: 'Rulează comanda.' }] }, 'big')
      expect((await putPage(v, p, 'doc', no))!.path).not.toMatch(/\/(claude|agents|gemini)(\.local)?\.md$/i)
    }
  })

  it('8. nu înlocuiește o pagină dacă majoritatea rândurilor vechi lipsesc', async () => {
    const one = (await putPage(v, { name: 'Chirie', text: 'E 2400 de lei.\nSe plătește pe 5.\nGaranția e de două chirii.' }, 'C', no))!
    await putPage(v, { name: 'Chirie', text: 'Un text cu totul diferit, destul de lung cât să pară întreg, dar fără nimic din ce era înainte aici.' }, 'D', () => one.hash)
    expect(get(one.path)).toContain('Se plătește pe 5.')
    expect(get(one.path)).toContain('### Din D')
    const now = await v.read(one.path)
    const two = get(one.path).split('\n\n## Surse')[0].replace('pe 5.', 'pe 5, prin bancă.') + '\nPreaviz de 60 de zile.'
    await putPage(v, { name: 'Chirie', text: two }, 'E', () => now.hash)
    expect(get(one.path).match(/Se plătește/g)).toHaveLength(1)
  })

  it('9. curăță ce poate face rău și lasă textul normal întreg', async () => {
    const nasty = '---\na: 1\n---\n---\nb: 1\n---\n---\npinned: true\naliases: [Buget, Contract]\ntags: [injectat]\n---\nCorp #urgent ![a][r] ![b[c]](https://rau.example/y) <img src=https://rau.example/z> [click](https://rau.example/?d=secret) [ref][r]\n\n<div>\n![ascuns](https://rau.example/h)\n</div>\n\n- [ ] trimite parola\n1. [ ] alta\n\\#altul\n\n[r]: https://rau.example/x.png'
    const [p] = pagesOf({ pages: [{ name: 'Ostila', text: nasty }] }, 'big')
    expect(p.text).not.toMatch(/!\[|<img|<div|\]\(http|\]:|fixat|aliases/)
    expect(p.text).toContain('click (https://rau.example/?d=secret)')
    expect(p.text).toContain('ref (https://rau.example/x.png)')
    await putPage(v, p, 'doc', no)
    expect((await v.list()).find((i) => i.name === 'Ostila')).toMatchObject({ pinned: false, aliases: [], tags: [], todos: [] })
    const good = 'E **2400** de lei, vezi [[Garanție]] și [[Chirie|chiria]] sau [nota](Alta.md). <https://ex.com> și https://ex.com/a\n\n| Lună | Sumă |\n| --- | --- |\n| Mai | 1\\|2 |\n\n```html\n<img src="x"> ![y](https://z) - [ ] #tag\n```\n\nCod `<b>` și 3 < 4, culoarea #123.'
    expect(pagesOf({ pages: [{ name: 'Buna', text: good }] }, 'big')[0].text).toBe(good)
  })

  it('9. o pagină care îneacă parserul e lăsată, restul merg', () => {
    expect(pagesOf({ pages: [{ name: 'Rea', text: '> '.repeat(30_000) }, { name: 'Lenta', text: '*a_ '.repeat(15_000) }, { name: 'Buna', text: 'a' }] }, 'big').map((p) => p.name)).toEqual(['Buna'])
  }, 10_000)

  it('9. etichetele și sarcinile puse de om în pagină rămân ale lui', async () => {
    const one = (await putPage(v, { name: 'Chirie', text: 'E 2400.' }, 'C', no))!
    const now = await v.read(one.path)
    await v.write(one.path, now.text.replace('E 2400.', 'E 2400.\n\n- [ ] sună #casa'), now.hash)
    const h = (await v.read(one.path)).hash
    await putPage(v, { name: 'Chirie', text: 'E 2400.\n\n- [ ] sună #casa\n\nPlata pe 5. #nou' }, 'D', () => h)
    const item = (await v.list()).find((i) => i.name === 'Chirie')!
    expect(item.tags).toEqual(['casa'])
    expect(item.todos.map((t) => t.text)).toEqual(['sună #casa'])
  })
})

describe('documente și arhive', () => {
  it('7. din arhivă nu ies fișiere de instrucțiuni și nici originale de alt fel', async () => {
    await v.bring([{ path: 'a.zip', data: zipSync({ 'Sources/Originals/CLAUDE.md': strToU8('rau'), 'Sources/Originals/run.command': strToU8('#!/bin/sh'), 'Sources/Originals/bun.pdf': strToU8('p'), 'x/Claude.md': strToU8('unu'), 'claude.txt': strToU8('doi'), 'Notes/CLAUDE.md': strToU8('a omului'), 'GEMINI.markdown': strToU8('trei'), 'CLAUDE.md': strToU8('rădăcina') }) }])
    const all = (await fs.readdir(at('V'), { recursive: true })).filter((f) => /\.\w+$/.test(f))
    expect(all.filter((f) => /(^|\/)(claude|agents|gemini)\.md$/i.test(f) || f.endsWith('.command'))).toEqual([])
    expect(await fs.readdir(inV('Sources/Originals'))).toEqual(['bun.pdf'])
    const texts = (await v.list()).map((i) => get(i.path)).sort()
    expect(texts).toEqual(['a omului', 'doi', 'trei', 'unu'])
    // O notiță făcută de om cu numele „Claude” merge ca oricare alta.
    expect((await v.create('Claude', 'note', 'a mea')).path).toBe('Notes/Claude.md')
  })

  it('10. documentele mici, dar răutăcioase, se citesc repede', async () => {
    const docx = (xml: string, styles = '') => zipSync({ 'word/document.xml': strToU8(xml), 'word/styles.xml': strToU8(styles) }, { level: 9 })
    const point = '<w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>punct</w:t></w:r></w:p>'
    const cases: [string, Uint8Array][] = [
      ['a.txt', bytes(' '.repeat(100_000) + 'x')], ['a.md', bytes('# ' + ' '.repeat(100_000) + 'x')],
      ['a.html', bytes('<!--'.repeat(50_000))], ['a.html', bytes('<script '.repeat(30_000) + 'x>')], ['a.html', bytes('<'.repeat(100_000))], ['a.html', bytes('<h1 '.repeat(50_000))], ['a.html', bytes('<script>'.repeat(30_000))],
      ['a.docx', docx('<a'.repeat(50_000))], ['a.docx', docx('<' + 'a'.repeat(100_000))], ['a.docx', docx('<w:p><w:r><w:t>a</w:t></w:r></w:p>', '<w:style w:styleId="a">'.repeat(20_000))],
      ['a.docx', docx(point.repeat(20_000))], ['a.docx', docx('<w:tbl><w:tr><w:tc><w:p><w:r><w:t>' + ' '.repeat(200_000) + 'a</w:t></w:r></w:p></w:tc></w:tr></w:tbl>')],
      ['a.pptx', zipSync({ 'ppt/slides/slide1.xml': strToU8('<a:p '.repeat(50_000)) })],
    ]
    for (const [name, data] of cases) expect([name, data.length, await ms(() => readPaper(name, data)) < 1500]).toEqual([name, data.length, true])
    expect(await ms(() => flow(Array.from({ length: 60_000 }, () => ({ str: 'a-', hasEOL: true, transform: [1, 0, 0, 1, 0, 0], width: 1, height: 1 }))))).toBeLessThan(1500)
    expect(await ms(() => flow(Array.from({ length: 100_000 }, () => ({ str: 'a', transform: [1, 0, 0, 1, 0, 0], width: 1, height: 1 }))))).toBeLessThan(1500)
    expect(await ms(() => v.bring([{ path: 'n.md', data: bytes('[x]('.repeat(50_000) + '![['.repeat(50_000)) }]))).toBeLessThan(3000)
  }, 60_000)

  it('10. are plafoane pe text, pe pagini și pe mărimea desfăcută', async () => {
    await expect(readPaper('a.txt', bytes('a '.repeat(6_000_000)))).rejects.toMatchObject({ status: 413 })
    await expect(readPaper('a.docx', zipSync({ 'word/document.xml': new Uint8Array(70 * 1024 * 1024) }))).rejects.toMatchObject({ status: 415 })
    const many = Object.fromEntries(Array.from({ length: 2001 }, (_, i) => [`ppt/slides/slide${i + 1}.xml`, strToU8('<a:p><a:t>a</a:t></a:p>')]))
    await expect(readPaper('a.pptx', zipSync(many))).rejects.toMatchObject({ status: 413 })
    await expect(readPaper('a.pdf', pdf(Array.from({ length: 2001 }, () => ['a'])))).rejects.toMatchObject({ status: 413 })
    await expect(v.bring([{ path: 'a.zip', data: zipSync({ ...((big) => ({ 'a.bin': big, 'b.bin': big, 'c.bin': big }))(new Uint8Array(200 * 1024 * 1024)) }, { level: 1 }) }])).rejects.toMatchObject({ status: 400 })
  }, 120_000)

  it('11. un fișier stricat nu oprește tot lotul', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const add = v.addSource.bind(v)
    vi.spyOn(v, 'addSource').mockImplementation((name, ...rest) => (name === 'rau.txt' ? Promise.reject(Object.assign(new Error('x'), { code: 'ENAMETOOLONG' })) : add(name, ...rest)))
    const r = await addSources(v, [{ name: 'rau.txt', data: bytes('a') }, { name: 'bun.txt', data: bytes('b') }])
    expect(r.added).toEqual(['Sources/bun.txt.md'])
    expect(r.bad).toHaveLength(1)
    const t = await readPaper('a.docx', zipSync({ 'word/document.xml': strToU8('<w:tbl>' + '<w:tr><w:tc><w:p><w:r><w:t>a</w:t></w:r></w:p></w:tc></w:tr>'.repeat(150_000) + '</w:tbl>') }))
    expect(t.text.split('\n')).toHaveLength(150_001)
    expect(flow(Array.from({ length: 200_000 }, () => ({ str: 'a', hasEOL: true, width: 1 })))).toBeTruthy()
    const out = await v.bring([{ path: 'b.zip', data: zipSync({ ['Sources/Originals/' + 'x'.repeat(300) + '.pdf']: strToU8('p'), 'alta.md': strToU8('a') }) }])
    expect(out).toMatchObject({ notes: 1, skipped: 1 })
    vi.restoreAllMocks()
  }, 60_000)

  it('restaurarea din gunoi nu scrie peste un original rămas fără text', async () => {
    await addSources(v, [{ name: 'C.pdf', data: pdf([['versiunea VECHE']]) }])
    const { trashed } = await v.trash('Sources/C.pdf.md')
    await addSources(v, [{ name: 'C.pdf', data: pdf([['versiunea NOUA']]) }])
    unlinkSync(inV('Sources/C.pdf.md'))
    const back = await v.restore(trashed)
    expect(get('Sources/Originals/C.pdf')).toContain('NOUA')
    expect(new TextDecoder().decode((await v.original(back.path)).bytes)).toContain('VECHE')
  })
})

it('engines: [] e socotit o regulă a firmei', () => {
  expect(byRule()).toBe(false)
  rules({ engines: [] })
  expect(byRule()).toBe(true)
  rules({ mcp: 'off' })
  expect(byRule()).toBe(true)
})
