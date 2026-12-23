import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe as group, expect, it } from 'vitest'
import { check, describe, setFront } from '../src/core/doc'
import { plan, relink } from '../src/core/import'
import { claudeCode, codex, exported, hush, talkNote } from '../src/core/talks'
import { Vault } from '../src/server/vault'

const feed = (r: { push(l: string): void; done(): any }, rows: object[]) => { rows.forEach((o) => r.push(JSON.stringify(o))); return r.done() }
const u = (text: string, more = {}) => ({ type: 'user', timestamp: '2026-12-23T10:00:00Z', cwd: '/x/pâine/.claude/worktrees/w1', turnOrigin: 'human', message: { content: text }, ...more })
const a = (text: string) => ({ type: 'assistant', timestamp: '2026-12-23T10:01:00Z', message: { content: [{ type: 'thinking', thinking: 'ascuns' }, { type: 'text', text }] } })

group('etichete, sarcini, antet', () => {
  it('etichetele vin din antet și din text, nu din cod, titluri sau culori', () => {
    const t = '---\ntags: [Rețete, vară]\n---\n# Titlu\n\n#retete și #casă/grădină, dar nu x#y, #123, #ff8800\n`#cod`\n'
    expect(describe('Notițe/A.md', t, 0).tags).toEqual(['Rețete', 'vară', 'casă/grădină'])
  })
  it('bifează rândul potrivit, și dacă s-a mutat', () => {
    const t = 'x\n- [ ] unu **tare**\r\n  * [ ] doi\n`- [ ] unu tare`'
    expect(check(t, { at: 1, text: 'unu tare' }, true)).toBe(t.replace('[ ] unu **', '[x] unu **'))
    expect(check(t, { at: 0, text: 'doi' }, true)).toBe(t.replace('* [ ]', '* [x]'))
    expect(check(t, { at: 1, text: 'trei' }, true)).toBeNull()
    expect(check(check(t, { at: 1, text: 'unu tare' }, true)!, { at: 1, text: 'unu tare' }, false)).toBe(t)
  })
  it('antetul se schimbă fără să atingă restul', () => {
    expect(setFront('text\n', 'fixat', 'true')).toBe('---\nfixat: true\n---\n\ntext\n')
    expect(setFront('---\nfixat: true\n---\n\ntext\n', 'fixat', null)).toBe('text\n')
    const t = '---\naliases: ["a: b"] # notă\n---\ntext'
    expect(setFront(setFront(t, 'fixat', 'true'), 'fixat', null)).toBe(t)
  })
})

group('conversații', () => {
  it('Claude Code: doar ce a scris omul și ce i s-a răspuns', () => {
    const c = feed(claudeCode('/p/abc.jsonl'), [
      u('Cum fac maia?<system-reminder>ascuns</system-reminder>'), a('Din făină.'), a('Și apă.'), u('automat', { turnOrigin: 'task_notification' }), u('meta', { isMeta: true }),
      { type: 'user', message: { content: [{ type: 'tool_result', content: 'zgomot' }] } }, { type: 'custom-title', customTitle: 'Maia: primii pași' },
    ])
    expect(c).toMatchObject({ id: 'abc', project: 'pâine', title: 'Maia: primii pași', turns: [{ who: 'eu', text: 'Cum fac maia?' }, { who: 'ai', text: 'Din făină.\n\nȘi apă.' }] })
    expect(feed(claudeCode('x.jsonl'), [a('singur')])).toBeNull()
  })
  it('Codex: sare peste ce pornesc scripturile', () => {
    const rows = (source: unknown) => [{ type: 'session_meta', payload: { id: 'c1', cwd: '/x/proiect', source } }, { type: 'response_item', payload: { type: 'message', role: 'user', content: [{ type: 'input_text', text: '# AGENTS.md instructions for x' }, { type: 'input_text', text: 'Salut' }] } }, { type: 'response_item', payload: { type: 'message', role: 'assistant', content: [{ type: 'output_text', text: 'Bună' }] } }]
    expect(feed(codex(new Map([['c1', 'Titlu']])), rows('vscode'))).toMatchObject({ title: 'Titlu', project: 'proiect', turns: [{ text: 'Salut' }, { text: 'Bună' }] })
    expect(feed(codex(), rows('exec'))).toBeNull()
    expect(feed(codex(), rows({ subagent: 'x' }))).toBeNull()
  })
  it('exportul ChatGPT urmează ramura afișată, exportul Claude rândurile', () => {
    const msg = (role: string, t: string) => ({ author: { role }, content: { content_type: 'text', parts: [t] }, create_time: 1766000000 })
    const [g, c] = exported([
      { id: 'g', title: 'T', current_node: '3', mapping: { 1: { message: msg('user', 'întrebare') }, 2: { parent: '1', message: msg('assistant', 'varianta veche') }, 3: { parent: '1', message: msg('assistant', 'varianta bună') } } },
      { uuid: 'k', name: 'N', chat_messages: [{ sender: 'human', text: 'a', created_at: '2026-01-02T00:00:00Z' }, { sender: 'assistant', content: [{ type: 'text', text: 'b' }] }] },
    ])
    expect(g.turns.map((t) => t.text)).toEqual(['întrebare', 'varianta bună'])
    expect(c).toMatchObject({ source: 'claude', turns: [{ who: 'eu' }, { who: 'ai' }] })
  })
  it('secretele nu ajung în notiță', () => {
    const s = ['sk-ant-api03-abcdefghijklmnop', 'ghp_abcdefghijklmnopqrstuv', 'postgres://ana:parola1@db', 'API_KEY=abc123def456', 'Authorization: Bearer abcdefghijklmnop1234']
    const { text, found } = hush(s.join('\n'))
    expect(found).toBe(5)
    for (const x of ['api03', 'ghp_', 'parola1', 'abc123def', 'abcdefghijklmnop1234']) expect(text).not.toContain(x)
    expect(hush('parola: o alege omul, token: nou').found).toBe(0)
  })
  it('notița nu strică antetul, titlurile și legăturile', () => {
    const n = talkNote({ id: 'x"y', source: 'claude', title: 'A/B: c?', project: 'Casa mea', turns: [{ who: 'eu', text: '# Mare\n[[Legătură]]', at: '2026-05-01T08:00:00Z' }] })
    expect(n.name).toBe('2026-05-01 A B c')
    expect(describe(`Conversații/${n.name}.md`, n.text, 0)).toMatchObject({ talk: { id: 'x"y', source: 'claude', project: 'Casa mea' }, tags: ['conversație', 'claude', 'Casa-mea'], links: [], todos: [] })
  })
})

group('aduse în folder', () => {
  let dir: string
  let v: Vault
  beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')); v = new Vault(dir) })
  afterAll(() => fs.rm(dir, { recursive: true, force: true }))
  const talk = (...t: string[]) => ({ id: '1', source: 'claude' as const, title: 'Test', project: '', turns: t.map((text, i) => ({ who: i % 2 ? 'ai' as const : 'eu' as const, text, at: '2026-05-01T08:00:00Z' })) })

  it('o conversație se aduce la zi, nu se dublează și nu calcă peste ce ai scris', async () => {
    const { path: p, did } = await v.keep(talk('a'))
    expect([p, did]).toEqual(['Conversații/2026-05-01 Test.md', 'nouă'])
    expect((await v.keep(talk('a'))).did).toBe('neschimbată')
    expect((await v.keep(talk('a', 'b'))).did).toBe('adusă la zi')
    await v.append(p, 'nota mea')
    expect((await v.keep(talk('a', 'b', 'c'))).did).toBe('păstrată cum ai lăsat-o')
    expect(await fs.readFile(path.join(dir, p), 'utf8')).toContain('nota mea')
  })
  it('gunoiul: înapoi la loc, chiar dacă numele s-a ocupat; golit doar la cerere', async () => {
    await v.create('A', 'note', 'vechi'); await v.trash('Notițe/A.md'); await v.create('A', 'note', 'nou')
    const [b] = await v.bin()
    expect(b).toMatchObject({ path: '.trash/A.md', excerpt: 'vechi' })
    expect(await v.restore(b.path)).toEqual({ path: 'Notițe/A (restaurată).md' })
    const { trashed } = await v.trash('Conversații/2026-05-01 Test.md')
    expect(trashed).toBe('.trash/Conversații/2026-05-01 Test.md')
    expect((await v.restore(trashed)).path).toBe('Conversații/2026-05-01 Test.md')
    await v.trash('Notițe/A.md')
    await expect(v.purge('Notițe/A (restaurată).md')).rejects.toMatchObject({ status: 400 })
    await expect(v.purge('.trash/../Notițe/A (restaurată).md')).rejects.toMatchObject({ status: 400 })
    expect(await v.purge()).toEqual({ gone: 1 })
    expect(await v.bin()).toEqual([])
  })
  it('fixează și bifează în fișier', async () => {
    await v.create('S', 'note', '- [ ] lapte\n')
    await v.pin('Notițe/S.md', true)
    const it = (await v.list()).find((i) => i.name === 'S')!
    expect(it.pinned).toBe(true)
    await v.check(it.path, it.todos[0], true)
    await v.pin(it.path, false)
    expect(await fs.readFile(path.join(dir, it.path), 'utf8')).toBe('- [x] lapte\n')
    await expect(v.check(it.path, { at: 0, text: 'pâine' }, true)).rejects.toMatchObject({ status: 409 })
  })
  it('Obsidian și Notion: nume curate, legături și imagini reparate', () => {
    const f = (p: string, t = 'x') => ({ path: p, data: new TextEncoder().encode(t) })
    const got = plan([f('N/Plan 0123456789abcdef0123456789abcdef.md'), f('a/Idee.md'), f('b/Idee.md'), f('a/poză.png'), f('.obsidian/x.json'), f('tabel.csv'), f('P.excalidraw', '{}')])
    expect(got.docs.map((d) => d.name)).toEqual(['Plan', 'Idee', 'Idee 2', 'P'])
    expect([got.images.length, got.skipped]).toEqual([1, 1])
    const moved = new Map([['poză.png', 'Fișiere/poză-1.png']])
    expect(relink('![[a/poză.png|200]] ![x](../a/po%C8%9Bă.png) [Plan](N/Plan%200123456789abcdef0123456789abcdef.md) [vezi](Idee.md#a) [w](https://x.ro/a.md)', moved))
      .toBe(`![](${encodeURI('Fișiere/poză-1.png')}) ![x](../a/po%C8%9Bă.png) [[Plan]] [[Idee|vezi]] [w](https://x.ro/a.md)`)
  })
})

group('import și export', () => {
  let dir: string
  let v: Vault
  beforeAll(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')); v = new Vault(dir) })
  afterAll(() => fs.rm(dir, { recursive: true, force: true }))
  const bytes = (t: string) => new TextEncoder().encode(t)

  it('arhiva descărcată se poate aduce la loc, fără dubluri și fără să schimbe ce există', async () => {
    const { zipSync } = await import('fflate')
    await v.create('Unu', 'note', 'vezi [[Doi]]')
    const zip = zipSync(Object.fromEntries((await v.everything()).map((f) => [f.path, f.data])))
    expect(await v.bring([{ path: 'x.zip', data: zip }])).toMatchObject({ notes: 0, same: 1, renamed: [] })
    const got = await v.bring([{ path: 'Unu.md', data: bytes('altceva') }, { path: '2026-01-02.md', data: bytes('zi') }, { path: 'stricat.excalidraw', data: bytes('nu') }])
    expect(got).toMatchObject({ notes: 2, skipped: 1, renamed: ['Unu (import)'] })
    expect(await fs.readFile(path.join(dir, 'Notițe/Unu.md'), 'utf8')).toBe('vezi [[Doi]]')
    expect(await fs.readFile(path.join(dir, 'Zile/2026-01-02.md'), 'utf8')).toBe('zi')
    await expect(v.bring([{ path: 'rupt.zip', data: bytes('nu e zip') }])).rejects.toMatchObject({ status: 400 })
  })
  it('imaginile ajung în Fișiere și notița le găsește', async () => {
    await v.bring([{ path: 'v/Poze.md', data: bytes('![[pisica.png]]') }, { path: 'v/pisica.png', data: bytes('x') }])
    const text = await fs.readFile(path.join(dir, 'Notițe/Poze.md'), 'utf8')
    const at = decodeURI(text.match(/\((.+)\)/)![1])
    expect(await fs.readFile(path.join(dir, at), 'utf8')).toBe('x')
  })
})
