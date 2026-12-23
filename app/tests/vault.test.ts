import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { Vault } from '../src/server/vault'

let dir: string
let v: Vault
const put = async (rel: string, text: string) => {
  await fs.mkdir(path.dirname(path.join(dir, rel)), { recursive: true })
  await fs.writeFile(path.join(dir, rel), text)
}
const get = (rel: string) => fs.readFile(path.join(dir, rel), 'utf8')
beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')); v = new Vault(dir) })
afterEach(() => fs.rm(dir, { recursive: true, force: true }))

it('pregătește un folder nou o singură dată', async () => {
  const fresh = new Vault(path.join(dir, 'nou'))
  expect((await fresh.list()).map((i) => i.name)).toEqual(['Primii pași'])
  await fresh.trash('Notițe/Primii pași.md')
  expect(await fresh.list()).toEqual([])
})

it('salvează doar peste versiunea citită', async () => {
  await put('Notițe/A.md', 'unu')
  const { hash } = await v.read('Notițe/A.md')
  const next = await v.write('Notițe/A.md', 'doi', hash)
  await put('Notițe/A.md', 'din altă parte')
  await expect(v.write('Notițe/A.md', 'trei', next.hash)).rejects.toMatchObject({ status: 409, data: { current: { text: 'din altă parte' } } })
  expect(await get('Notițe/A.md')).toBe('din altă parte')
  await expect(v.write('Notițe/A.md', 'x', null)).rejects.toMatchObject({ status: 409 })
})

it('nu învie un fișier șters', async () => {
  await put('Notițe/A.md', 'unu')
  const { hash } = await v.read('Notițe/A.md')
  await v.trash('Notițe/A.md')
  await expect(v.write('Notițe/A.md', 'doi', hash)).rejects.toMatchObject({ status: 409, data: { current: null } })
  expect(await get('.trash/A.md')).toBe('unu')
})

it('două ștergeri cu același nume se păstrează amândouă', async () => {
  for (const t of ['1', '2']) { await put('Notițe/A.md', t); await v.trash('Notițe/A.md') }
  expect([await get('.trash/A.md'), await get('.trash/A 2.md')]).toEqual(['1', '2'])
})

it('nu iese din folder', async () => {
  for (const p of ['../x.md', 'a/../../x.md', '/etc/x.md', '.trash/x.md', 'a\\..\\x.md', 'x.sh', '']) await expect(v.read(p)).rejects.toMatchObject({ status: 400 })
  const out = await fs.mkdtemp(path.join(os.tmpdir(), 'afara-'))
  await fs.writeFile(path.join(out, 's.md'), 'secret')
  await fs.symlink(out, path.join(dir, 'link'))
  await expect(v.read('link/s.md')).rejects.toMatchObject({ status: 400 })
  await expect(v.write('link/nou.md', 'x', null)).rejects.toMatchObject({ status: 400 })
  await fs.rm(out, { recursive: true })
})

it('redenumirea repară legăturile și titlul', async () => {
  await put('Notițe/Somn.md', '---\naliases: [odihnă]\n---\n# Somn\n\nx')
  await put('Notițe/B.md', '[[Somn]] [[somn|a]] [[odihnă]] `[[Somn]]`')
  await put('Planșe/P.excalidraw', JSON.stringify({ elements: [{ type: 'text', text: '[[Somn]]', originalText: '[[Somn]]' }] }))
  expect(await v.rename('Notițe/Somn.md', 'Somn bun')).toEqual({ path: 'Notițe/Somn bun.md', changed: 2 })
  expect(await get('Notițe/Somn bun.md')).toContain('# Somn bun\n')
  expect(await get('Notițe/B.md')).toBe('[[Somn bun]] [[Somn bun|a]] [[odihnă]] `[[Somn]]`')
  expect(JSON.parse(await get('Planșe/P.excalidraw')).elements[0].text).toBe('[[Somn bun]]')
})

it('redenumirea nu acoperă alt fișier, dar permite altă scriere a aceluiași nume', async () => {
  await put('Notițe/A.md', 'a'); await put('Notițe/B.md', 'b')
  await expect(v.rename('Notițe/A.md', 'b')).rejects.toMatchObject({ status: 409 })
  expect((await v.rename('Notițe/A.md', 'a')).path).toBe('Notițe/a.md')
  expect(await get('Notițe/a.md')).toBe('a')
})

it('notițele rapide se adună într-o listă, și când vin deodată', async () => {
  await put('Zile/2026-12-23.md', 'Dimineață.\n')
  await Promise.all(['unu', 'doi\nrând', 'trei'].map((t) => v.capture('2026-12-23', t)))
  expect(await get('Zile/2026-12-23.md')).toBe('Dimineață.\n\n- unu\n- doi\n  rând\n- trei\n')
})

it('caută în text fără diacritice', async () => {
  await put('Notițe/Pâine.md', 'Maiaua crește peste noapte.')
  expect((await v.search('creste maiaua'))[0]).toMatchObject({ name: 'Pâine' })
  expect(await v.search('avion')).toEqual([])
  await v.create('Semne', 'note', 'Un început destul de lung ca să fie tăiat undeva pe la mijloc. Fiecare [[Pâine|coacere]] cere răbdare.\n\n- [x] Cumpără **sare**\n')
  expect((await v.search('coacere'))[0].snippet).toMatch(/^[a-zăâîșț. F]+coacere cere răbdare\. Cumpără sare$/i)
  expect((await v.search('coacere'))[0].snippet.startsWith('nceput')).toBe(false)
})

it('primește doar imagini', async () => {
  const { path: p } = await v.upload('../Poza mea.PNG', new Uint8Array([1, 2]))
  expect(p).toMatch(/^Fișiere\/Poza-mea-[0-9a-f]{8}\.png$/)
  expect((await v.image(p)).type).toBe('image/png')
  await expect(v.upload('x.svg', new Uint8Array())).rejects.toMatchObject({ status: 415 })
})

it('o notiță poate purta numele CLAUDE, iar o redenumire nu calcă peste alt fișier', async () => {
  await put('AGENTS.md', 'reguli')
  await put('Notițe/Plan.md', 'planul')
  await put('Notițe/Alta.md', 'alta')
  await v.rename('Notițe/Plan.md', 'CLAUDE')
  expect((await v.list()).map((i) => i.name).sort()).toEqual(['Alta', 'CLAUDE'])
  await expect(v.rename('Notițe/Alta.md', 'claude')).rejects.toMatchObject({ status: 409 })
  expect(await get('Notițe/CLAUDE.md')).toBe('planul')
  await v.rename('Notițe/Alta.md', 'ALTA')
  expect((await v.list()).map((i) => i.name).sort()).toEqual(['ALTA', 'CLAUDE'])
  await expect(v.addDir('node_modules')).rejects.toMatchObject({ status: 400 })
})
