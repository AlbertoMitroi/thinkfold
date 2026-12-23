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
  expect(dirOf('Notițe/A.md')).toBe('')
  expect(dirOf('Planșe/P.excalidraw')).toBe('')
  expect(dirOf('Zile/2026-12-23.md')).toBe('')
  expect(dirOf('Conversații/x/y.md')).toBe('')
  expect(dirOf('Notițe/Finance/1 Baza/Stock.md')).toBe('Notițe/Finance/1 Baza')
  expect(dirOf('Proiecte/Casă.md')).toBe('Proiecte')
  expect(trail('Notițe/Finance/1 Baza')).toEqual(['Notițe/Finance', 'Notițe/Finance/1 Baza'])
  expect(dirLabel('Notițe/Finance/1 Baza')).toBe('Finance / 1 Baza')
  expect(moved('Notițe/A/B/c.md', 'Notițe/A', 'Notițe/Z')).toBe('Notițe/Z/B/c.md')
  expect(moved('Notițe/AB/c.md', 'Notițe/A', 'Notițe/Z')).toBe('Notițe/AB/c.md')
})

it('arborele: numere în ordine, fixata prima, dosare goale, numărători cu tot ce e înăuntru', () => {
  const item = (p: string, text = '') => about(p, text, 1)
  const root = tree([
    item('Notițe/F/10 Altele/x.md'), item('Notițe/F/2 Opțiuni/Put.md'), item('Notițe/F/2 Opțiuni/Call.md'), item('Notițe/F/2 Opțiuni/P.excalidraw', '{}'), item('Notițe/F/Zero.md', '---\nfixat: true\n---\n'), item('Notițe/F/Glosar.md'),
    item('Notițe/Liberă.md'), item('Planșe/L.excalidraw', '{}'), item('Zile/2026-12-23.md'),
  ], ['Notițe/F', 'Notițe/F/2 Opțiuni', 'Notițe/F/10 Altele', 'Notițe/Gol'])
  expect(root.dirs.map((d) => d.name)).toEqual(['F', 'Gol'])
  expect(root.items.map((i) => i.name)).toEqual(['Liberă'])
  const f = find(root, 'Notițe/F')!
  expect(f.dirs.map((d) => d.name)).toEqual(['2 Opțiuni', '10 Altele'])
  expect(f.items.map((i) => i.name)).toEqual(['Zero', 'Glosar'])
  expect([f.notes, f.boards]).toEqual([5, 1])
  expect(flat(root).map((x) => x.deep)).toEqual([0, 1, 1, 0])
  expect(find(root, 'Notițe/Nu')).toBeUndefined()
})

it('dosare pe disc: gol, în alt dosar, fără dubluri și fără nume rele', async () => {
  expect(await v.addDir('Finance')).toEqual({ path: 'Notițe/Finance' })
  expect(await v.addDir('1 Baza', 'Notițe/Finance')).toEqual({ path: 'Notițe/Finance/1 Baza' })
  expect((await v.dirs()).sort()).toEqual(['Notițe/Finance', 'Notițe/Finance/1 Baza'])
  await expect(v.addDir('finance')).rejects.toMatchObject({ status: 409 })
  for (const n of ['', '.ascuns', 'a/b', '..']) await expect(v.addDir(n)).rejects.toMatchObject({ status: 400 })
  await expect(v.addDir('x', 'Notițe/Nu există')).rejects.toMatchObject({ status: 404 })
  for (const p of ['../afara', 'Notițe/../..', '.trash', 'Zile', 'Notițe']) await expect(v.addDir('x', p)).rejects.toMatchObject({ status: 400 })
})

it('mutarea păstrează textul și legăturile', async () => {
  await put('Notițe/Call.md', 'Vezi [[Put]]'); await put('Notițe/Put.md', '[[Call]] ![[Desen.excalidraw]]'); await put('Planșe/Desen.excalidraw', '{"elements":[]}')
  await v.addDir('Opțiuni')
  expect(await v.place('Notițe/Put.md', 'Notițe/Opțiuni')).toEqual({ path: 'Notițe/Opțiuni/Put.md' })
  expect(await v.place('Planșe/Desen.excalidraw', 'Notițe/Opțiuni')).toEqual({ path: 'Notițe/Opțiuni/Desen.excalidraw' })
  expect(await get('Notițe/Opțiuni/Put.md')).toBe('[[Call]] ![[Desen.excalidraw]]')
  expect(await get('Notițe/Call.md')).toBe('Vezi [[Put]]')
  expect(await v.rename('Notițe/Opțiuni/Put.md', 'Put option')).toEqual({ path: 'Notițe/Opțiuni/Put option.md', changed: 1 })
  expect((await v.place('Notițe/Opțiuni/Desen.excalidraw', '')).path).toBe('Planșe/Desen.excalidraw')
  await expect(v.create('call', 'note', '', 'Notițe/Opțiuni')).rejects.toMatchObject({ status: 409 })
  expect((await v.create('Strike', 'note', 'x', 'Notițe/Opțiuni')).path).toBe('Notițe/Opțiuni/Strike.md')
})

it('nu acoperă un fișier cu același nume și nu mută zilele', async () => {
  await put('Notițe/A.md', 'unu'); await put('Notițe/D/A.md', 'doi'); await put('Zile/2026-12-23.md', 'azi')
  await expect(v.place('Notițe/A.md', 'Notițe/D')).rejects.toMatchObject({ status: 409 })
  expect([await get('Notițe/A.md'), await get('Notițe/D/A.md')]).toEqual(['unu', 'doi'])
  await expect(v.place('Zile/2026-12-23.md', 'Notițe/D')).rejects.toMatchObject({ status: 400 })
})

it('dosarul se mută cu tot ce e în el, dar nu în el însuși', async () => {
  await put('Notițe/A/B/x.md', 'x'); await put('Notițe/A/tabel.csv', '1,2'); await put('Notițe/C/B/y.md')
  expect((await v.renameDir('Notițe/A', 'a')).path).toBe('Notițe/a')
  expect((await v.renameDir('Notițe/a', 'Alfa')).path).toBe('Notițe/Alfa')
  expect([await get('Notițe/Alfa/B/x.md'), await get('Notițe/Alfa/tabel.csv')]).toEqual(['x', '1,2'])
  await expect(v.placeDir('Notițe/Alfa', 'Notițe/Alfa/B')).rejects.toMatchObject({ status: 400 })
  await expect(v.placeDir('Notițe/Alfa/B', 'Notițe/C')).rejects.toMatchObject({ status: 409 })
  expect((await v.placeDir('Notițe/Alfa', 'Notițe/C')).path).toBe('Notițe/C/Alfa')
  expect((await v.placeDir('Notițe/C/Alfa/B', '')).path).toBe('Notițe/B')
})

it('dosarul șters ajunge la gunoi și se poate pune la loc exact cum era', async () => {
  await put('Notițe/F/S/x.md', 'x'); await put('Notițe/F/y.md', 'y'); await put('Notițe/F/.DS_Store'); await put('Notițe/Alta.md', 'z')
  const out = await v.dropDir('Notițe/F')
  expect(out.gone).toBe(true)
  expect(await has('Notițe/F')).toBe(false)
  expect((await v.list()).map((i) => i.name)).toEqual(['Alta'])
  for (const t of out.trashed) await v.restore(t)
  expect([await get('Notițe/F/S/x.md'), await get('Notițe/F/y.md')]).toEqual(['x', 'y'])
})

it('fișierele pe care nu le cunoaște rămân pe loc când șterg dosarul', async () => {
  await put('Notițe/F/x.md', 'x'); await put('Notițe/F/acte/contract.pdf', 'pdf'); await put('Notițe/F/gol/.DS_Store')
  expect(await v.dropDir('Notițe/F')).toMatchObject({ gone: false })
  expect(await get('Notițe/F/acte/contract.pdf')).toBe('pdf')
  expect(await v.dirs()).toEqual(['Notițe/F', 'Notițe/F/acte'])
})

it('rezumatul sare peste liniile de tabel', () => {
  expect(about('Notițe/T.md', 'Idei:\n\n| Idee | Cost |\n| --- | :--: |\n| Call | 5 |\n\n---\n\nGata - da', 1).excerpt).toBe('Idei: Idee Cost Call 5 Gata - da')
})
