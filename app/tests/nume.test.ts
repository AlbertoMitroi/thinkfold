/** Numele de pe disc sunt în engleză. Folderele făcute înainte, cu nume românești, merg mai departe fără să fie redenumite. */
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { speak } from '../src/core/lang'
import { FOLDERS, isOld, originals, settle } from '../src/core/names'
import { Vault } from '../src/server/vault'

let dir: string
const bytes = (s: string) => new TextEncoder().encode(s)
const put = async (rel: string, text: string) => { await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true }); await fs.writeFile(path.join(dir, rel), text) }
const get = (rel: string) => fs.readFile(path.join(dir, rel), 'utf8')
/** Tot ce e pe disc, cu diacriticele scrise la fel pe orice sistem. */
const all = async () => ((await fs.readdir(dir, { recursive: true, withFileTypes: true })).filter((f) => f.isFile()).map((f) => path.relative(dir, path.join(f.parentPath, f.name)).replaceAll('\\', '/').normalize('NFC'))).filter((f) => !f.startsWith('.') && f !== 'AGENTS.md').sort()

const DOC = '---\ndocument: "Contract.pdf"\nadus: 2026-01-02\npagini: 3\n---\n\nChiria e 2400.\n'
const TALK = '---\nid: "s1"\nsursa: claude-code\nproiect: "gradina"\nde_la: 2026-02-03T10:00:00Z\npana_la: 2026-02-03T10:05:00Z\ntags: ["conversație"]\n---\n\n## Eu\n\nCând tai via?\n'
const OLD = {
  'Notițe/Idee.md': '---\nfixat: true\n---\n\nVezi [[Contract.pdf]].\n', 'Notițe/Casă/Plan.md': 'x\n', 'Zile/2026-01-01.md': '- a\n',
  'Planșe/Schiță.excalidraw': '{"type":"excalidraw","elements":[]}', 'Surse/Contract.pdf.md': DOC, 'Surse/Originale/Contract.pdf': 'pdf', 'Conversații/2026-02-03 Via.md': TALK,
  'Calendar/Chirie.md': '---\nfel: plata\nzi: 2026-01-05\nrepeta: lunar\nsuma: 2400\nmoneda: RON\nplatit: [2026-01-05]\n---\n',
}

beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')) })
afterEach(async () => { settle([]); speak('ro'); await fs.rm(dir, { recursive: true, force: true }) })

describe('folder nou', () => {
  it.each(['ro', 'en'] as const)('nume englezești și în limba %s', async (l) => {
    speak(l)
    const v = new Vault(path.join(dir, 'nou'))
    await v.ready()
    dir = path.join(dir, 'nou')
    await v.create('Idee', 'note', 'x\n'); await v.create('Schiță', 'board'); await v.capture('2026-03-01', 'ceva')
    await v.addEntry('Chirie', { kind: 'payment', day: '2026-01-05', every: 'monthly', sum: 2400, currency: 'RON' })
    await v.keep({ id: 's1', source: 'claude', title: 'Via', project: '', turns: [{ who: 'eu', text: 'Când?', at: '2026-02-03T12:00:00.000Z' }] })
    await v.upload('a.png', bytes('x'))
    expect([...new Set((await all()).map((f) => f.split('/')[0]))]).toEqual(['Boards', 'Calendar', 'Chats', 'Days', 'Files', 'Notes'])
    const guide = await get('AGENTS.md')
    for (const n of ['Notes/', 'Days/', 'Boards/', 'Sources/Originals/', 'pinned: true', 'kind']) expect(guide).toContain(n)
    expect(guide).not.toMatch(/Notițe\/|Zile\/|Planșe\/|Surse\/|Fișiere\/|Conversații\/|fixat:|\bfel\\?`|in Romanian/)
  })
})

describe('folder vechi, cu nume românești', () => {
  let v: Vault
  beforeEach(async () => { for (const [p, text] of Object.entries(OLD)) await put(p, text); v = new Vault(dir); await v.ready() })

  it('se citește la fel, fără să se scrie nimic', async () => {
    const items = await v.list()
    const at = (p: string) => items.find((i) => i.path.normalize('NFC') === p)!
    expect(isOld()).toBe(true)
    expect(at('Notițe/Idee.md').pinned).toBe(true)
    expect(at('Surse/Contract.pdf.md').source).toMatchObject({ pages: 3 })
    expect(at('Conversații/2026-02-03 Via.md').talk).toMatchObject({ id: 's1', source: 'claude-code', project: 'gradina' })
    expect(at('Calendar/Chirie.md').cal).toMatchObject({ kind: 'payment', day: '2026-01-05', every: [1, 'm'], sum: 2400, currency: 'RON', paid: ['2026-01-05'], bad: [] })
    expect(originals()).toBe('Surse/Originale/')
    for (const [p, text] of Object.entries(OLD)) expect(await get(p), p).toBe(text)
    expect(await all()).toEqual(Object.keys(OLD).sort())
  })
  it('ce e nou intră în folderele lui, nu în altele englezești', async () => {
    await v.create('Nouă', 'note', 'x\n'); await v.create('Harta', 'board'); await v.capture('2026-03-01', 'ceva'); await v.upload('a.png', bytes('x'))
    await v.keep({ id: 's2', source: 'claude', title: 'Alta', project: '', turns: [{ who: 'eu', text: 'Când?', at: '2026-02-03T12:00:00.000Z' }] })
    await v.bring([{ path: 'Factura.docx.md', data: bytes('x') }])
    expect([...new Set((await all()).map((f) => f.split('/')[0]))].sort()).toEqual(['Calendar', 'Conversații', 'Fișiere', 'Notițe', 'Planșe', 'Surse', 'Zile'])
  })
  it('un câmp vechi pe care îl schimb nu rămâne scris de două ori', async () => {
    await v.pin('Notițe/Idee.md', false)
    expect(await get('Notițe/Idee.md')).not.toMatch(/fixat|pinned/)
    await v.pin('Notițe/Idee.md', true)
    expect((await get('Notițe/Idee.md')).match(/fixat|pinned/g)).toEqual(['pinned'])
    await v.tick('Calendar/Chirie.md', '2026-02-05', true)
    const text = await get('Calendar/Chirie.md')
    expect(text.match(/^(paid|platit):/gm)).toHaveLength(1)
    expect(text).toContain('[2026-01-05, 2026-02-05]')
    expect((await v.list()).find((i) => i.path === 'Calendar/Chirie.md')!.cal).toMatchObject({ kind: 'payment', sum: 2400, paid: ['2026-01-05', '2026-02-05'], bad: [] })
  })
  it('o conversație veche se aduce la zi în fișierul ei', async () => {
    const got = await v.keep({ id: 's1', source: 'claude-code', title: 'Via', project: 'gradina', turns: [{ who: 'eu', text: 'Când tai via?', at: '2026-02-03T10:00:00.000Z' }, { who: 'ai', text: 'Iarna.', at: '2026-02-03T10:05:00.000Z' }] })
    expect(got.path.startsWith('Conversații/')).toBe(true)
    expect((await v.list()).filter((i) => i.talk)).toHaveLength(1)
  })
})

describe('ce fel de folder e', () => {
  it('un dosar rătăcit nu schimbă felul', () => {
    settle(['Notes', 'Days', 'Notițe']); expect(FOLDERS.note).toBe('Notes')
    settle(['Notițe', 'Zile', 'Notes']); expect(FOLDERS.note).toBe('Notițe')
    settle(['Notițe'.normalize('NFD')]); expect(FOLDERS.note).toBe('Notițe')
    settle(['Calendar', 'Acte']); expect(FOLDERS.note).toBe('Notes')
  })
  it('un folder care apare după pornire, ca un disc extern', async () => {
    const late = path.join(dir, 'disc')
    const v = new Vault(late)
    expect(isOld()).toBe(false)
    await fs.mkdir(path.join(late, 'Notițe'), { recursive: true })
    await v.ready()
    expect(isOld()).toBe(true)
  })
})

describe('copii aduse', () => {
  it('o copie veche, într-un folder nou, ajunge în folderele lui', async () => {
    const v = new Vault(dir); await v.ready()
    await v.bring(Object.entries(OLD).map(([p, text]) => ({ path: 'copie/' + p, data: bytes(text) })))
    expect(await all()).toEqual(['Boards/Schiță.excalidraw', 'Calendar/Chirie.md', 'Chats/2026-02-03 Via.md', 'Days/2026-01-01.md', 'Notes/Casă/Plan.md', 'Notes/Idee.md', 'Sources/Contract.pdf.md', 'Sources/Originals/Contract.pdf'])
    const items = await v.list()
    expect(items.find((i) => i.path === 'Notes/Idee.md')!.pinned).toBe(true)
    expect(items.find((i) => i.cal)!.cal).toMatchObject({ kind: 'payment', sum: 2400, bad: [] })
  })
  it('un dosar „Sources” din alt program rămâne dosar de notițe', async () => {
    const v = new Vault(dir); await v.ready()
    await v.bring([{ path: 'Obsidian/Sources/Carte.md', data: bytes('o carte\n') }, { path: 'Obsidian/Altele/B.md', data: bytes('b\n') }])
    const items = await v.list()
    expect(items.every((i) => i.path.startsWith('Notes/')), items.map((i) => i.path).join()).toBe(true)
    expect(items.some((i) => i.source)).toBe(false)
  })
})
