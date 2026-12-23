import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { describe as about } from '../src/core/doc'
import { dirLabel, dirOf, find, flat, moved, trail, tree } from '../src/core/tree'
import { Vault } from '../src/server/vault'

let dir: string
let v: Vault
const put = async (rel: string, text = '') => {
  await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true })
  await fs.writeFile(path.join(dir, rel), text)
}
const get = (rel: string) => fs.readFile(path.join(dir, rel), 'utf8')
const has = (rel: string) => fs.stat(path.join(dir, rel)).then(() => true, () => false)
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')); v = new Vault(dir) })
afterEach(() => fs.rm(dir, { recursive: true, force: true }))

it('știe ce e dosar și ce nu', () => {
  expect(dirOf('Notes/A.md')).toBe('')
  expect(dirOf('Boards/P.excalidraw')).toBe('')
  expect(dirOf('Days/2026-12-23.md')).toBe('')
  expect(dirOf('Chats/x/y.md')).toBe('')
  expect(dirOf('Notes/Finance/1 Baza/Stock.md')).toBe('Notes/Finance/1 Baza')
  expect(dirOf('Proiecte/Casă.md')).toBe('Proiecte')
  expect(trail('Notes/Finance/1 Baza')).toEqual(['Notes/Finance', 'Notes/Finance/1 Baza'])
  expect(dirLabel('Notes/Finance/1 Baza')).toBe('Finance / 1 Baza')
  expect(moved('Notes/A/B/c.md', 'Notes/A', 'Notes/Z')).toBe('Notes/Z/B/c.md')
  expect(moved('Notes/AB/c.md', 'Notes/A', 'Notes/Z')).toBe('Notes/AB/c.md')
})

it('arborele: numere în ordine, fixata prima, dosare goale, numărători cu tot ce e înăuntru', () => {
  const item = (p: string, text = '') => about(p, text, 1)
  const root = tree([
    item('Notes/F/10 Altele/x.md'), item('Notes/F/2 Opțiuni/Put.md'), item('Notes/F/2 Opțiuni/Call.md'), item('Notes/F/2 Opțiuni/P.excalidraw', '{}'), item('Notes/F/Zero.md', '---\npinned: true\n---\n'), item('Notes/F/Glosar.md'),
    item('Notes/Liberă.md'), item('Boards/L.excalidraw', '{}'), item('Days/2026-12-23.md'),
  ], ['Notes/F', 'Notes/F/2 Opțiuni', 'Notes/F/10 Altele', 'Notes/Gol'])
  expect(root.dirs.map((d) => d.name)).toEqual(['F', 'Gol'])
  expect(root.items.map((i) => i.name)).toEqual(['Liberă'])
  const f = find(root, 'Notes/F')!
  expect(f.dirs.map((d) => d.name)).toEqual(['2 Opțiuni', '10 Altele'])
  expect(f.items.map((i) => i.name)).toEqual(['Zero', 'Glosar'])
  expect([f.notes, f.boards]).toEqual([5, 1])
  expect(flat(root).map((x) => x.deep)).toEqual([0, 1, 1, 0])
  expect(find(root, 'Notes/Nu')).toBeUndefined()
})

it('dosare pe disc: gol, în alt dosar, fără dubluri și fără nume rele', async () => {
  expect(await v.addDir('Finance')).toEqual({ path: 'Notes/Finance' })
  expect(await v.addDir('1 Baza', 'Notes/Finance')).toEqual({ path: 'Notes/Finance/1 Baza' })
  expect((await v.dirs()).sort()).toEqual(['Notes/Finance', 'Notes/Finance/1 Baza'])
  await expect(v.addDir('finance')).rejects.toMatchObject({ status: 409 })
  for (const n of ['', '.ascuns', 'a/b', '..']) await expect(v.addDir(n)).rejects.toMatchObject({ status: 400 })
  await expect(v.addDir('x', 'Notes/Nu există')).rejects.toMatchObject({ status: 404 })
  for (const p of ['../afara', 'Notes/../..', '.trash', 'Days', 'Notes']) await expect(v.addDir('x', p)).rejects.toMatchObject({ status: 400 })
})

it('mutarea păstrează textul și legăturile', async () => {
  await put('Notes/Call.md', 'Vezi [[Put]]'); await put('Notes/Put.md', '[[Call]] ![[Desen.excalidraw]]'); await put('Boards/Desen.excalidraw', '{"elements":[]}')
  await v.addDir('Opțiuni')
  expect(await v.place('Notes/Put.md', 'Notes/Opțiuni')).toEqual({ path: 'Notes/Opțiuni/Put.md' })
  expect(await v.place('Boards/Desen.excalidraw', 'Notes/Opțiuni')).toEqual({ path: 'Notes/Opțiuni/Desen.excalidraw' })
  expect(await get('Notes/Opțiuni/Put.md')).toBe('[[Call]] ![[Desen.excalidraw]]')
  expect(await get('Notes/Call.md')).toBe('Vezi [[Put]]')
  expect(await v.rename('Notes/Opțiuni/Put.md', 'Put option')).toEqual({ path: 'Notes/Opțiuni/Put option.md', changed: 1 })
  expect((await v.place('Notes/Opțiuni/Desen.excalidraw', '')).path).toBe('Boards/Desen.excalidraw')
  await expect(v.create('call', 'note', '', 'Notes/Opțiuni')).rejects.toMatchObject({ status: 409 })
  expect((await v.create('Strike', 'note', 'x', 'Notes/Opțiuni')).path).toBe('Notes/Opțiuni/Strike.md')
})

it('nu acoperă un fișier cu același nume și nu mută zilele', async () => {
  await put('Notes/A.md', 'unu'); await put('Notes/D/A.md', 'doi'); await put('Days/2026-12-23.md', 'azi')
  await expect(v.place('Notes/A.md', 'Notes/D')).rejects.toMatchObject({ status: 409 })
  expect([await get('Notes/A.md'), await get('Notes/D/A.md')]).toEqual(['unu', 'doi'])
  await expect(v.place('Days/2026-12-23.md', 'Notes/D')).rejects.toMatchObject({ status: 400 })
})

it('dosarul se mută cu tot ce e în el, dar nu în el însuși', async () => {
  await put('Notes/A/B/x.md', 'x'); await put('Notes/A/tabel.csv', '1,2'); await put('Notes/C/B/y.md')
  expect((await v.renameDir('Notes/A', 'a')).path).toBe('Notes/a')
  expect((await v.renameDir('Notes/a', 'Alfa')).path).toBe('Notes/Alfa')
  expect([await get('Notes/Alfa/B/x.md'), await get('Notes/Alfa/tabel.csv')]).toEqual(['x', '1,2'])
  await expect(v.placeDir('Notes/Alfa', 'Notes/Alfa/B')).rejects.toMatchObject({ status: 400 })
  await expect(v.placeDir('Notes/Alfa/B', 'Notes/C')).rejects.toMatchObject({ status: 409 })
  expect((await v.placeDir('Notes/Alfa', 'Notes/C')).path).toBe('Notes/C/Alfa')
  expect((await v.placeDir('Notes/C/Alfa/B', '')).path).toBe('Notes/B')
})

it('dosarul șters ajunge la gunoi și se poate pune la loc exact cum era', async () => {
  await put('Notes/F/S/x.md', 'x'); await put('Notes/F/y.md', 'y'); await put('Notes/F/.DS_Store'); await put('Notes/Alta.md', 'z')
  const out = await v.dropDir('Notes/F')
  expect(out.gone).toBe(true)
  expect(await has('Notes/F')).toBe(false)
  expect((await v.list()).map((i) => i.name)).toEqual(['Alta'])
  for (const t of out.trashed) await v.restore(t)
  expect([await get('Notes/F/S/x.md'), await get('Notes/F/y.md')]).toEqual(['x', 'y'])
})

it('fișierele pe care nu le cunoaște rămân pe loc când șterg dosarul', async () => {
  await put('Notes/F/x.md', 'x'); await put('Notes/F/acte/contract.pdf', 'pdf'); await put('Notes/F/gol/.DS_Store')
  expect(await v.dropDir('Notes/F')).toMatchObject({ gone: false })
  expect(await get('Notes/F/acte/contract.pdf')).toBe('pdf')
  expect(await v.dirs()).toEqual(['Notes/F', 'Notes/F/acte'])
})

it('rezumatul sare peste liniile de tabel', () => {
  expect(about('Notes/T.md', 'Idei:\n\n| Idee | Cost |\n| --- | :--: |\n| Call | 5 |\n\n---\n\nGata - da', 1).excerpt).toBe('Idei: Idee Cost Call 5 Gata - da')
})
