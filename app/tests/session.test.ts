import { expect, it, vi } from 'vitest'
import { DocSession, type SessionIO } from '../src/ui/session'

function world(text: string | null = 'a') {
  const disk = { text }
  const drafts = new Map<string, string>()
  const h = (t: string | null) => (t === null ? null : 'h:' + t)
  let down = false
  const io: SessionIO = {
    write: vi.fn(async (_p, t, base) => {
      await Promise.resolve()
      if (down) throw { status: 0 }
      if (h(disk.text) !== base) throw { status: 409, data: { current: disk.text === null ? null : { text: disk.text, hash: h(disk.text) } } }
      disk.text = t
      return { hash: h(t)! }
    }),
    draft: { get: (p) => drafts.get(p) ?? null, set: (p, v) => void drafts.set(p, v), drop: (p) => void drafts.delete(p) },
  }
  const doc = () => (disk.text === null ? null : { text: disk.text, hash: h(disk.text)! })
  const open = () => DocSession.open('N.md', doc(), io, () => {}, 5)
  return { disk, drafts, io, doc, open, down: (v: boolean) => { down = v } }
}

it('scrie ultima variantă, inclusiv ce apare în timpul salvării', async () => {
  const w = world()
  const { session } = w.open()
  session.set('b')
  const p = session.flush()
  session.set('c')
  await p
  expect([w.disk.text, session.state, w.drafts.size]).toEqual(['c', 'saved', 0])
})
it('creează la prima literă, nu la deschidere', async () => {
  const w = world(null)
  const { session } = w.open()
  await session.close()
  expect(w.io.write).not.toHaveBeenCalled()
})
it('cu serverul oprit păstrează ciorna și o recuperează la redeschidere', async () => {
  const w = world()
  w.down(true)
  const { session } = w.open()
  session.set('b')
  await session.close()
  expect([w.disk.text, session.state]).toEqual(['a', 'offline'])
  w.down(false)
  const again = w.open()
  expect(again.text).toBe('b')
  await again.session.flush()
  expect([w.disk.text, w.drafts.size]).toEqual(['b', 0])
})
it('o ciornă veche nu acoperă ce s-a schimbat pe disc', async () => {
  const w = world()
  w.drafts.set('N.md', JSON.stringify({ text: 'ciornă', base: 'h:vechi' }))
  const { session, text } = w.open()
  expect([text, session.state, session.other?.text]).toEqual(['ciornă', 'conflict', 'a'])
  await session.flush()
  expect(w.disk.text).toBe('a')
})
it('conflict: nu suprascrie singur, iar „păstrează varianta mea” scrie', async () => {
  const w = world()
  const { session } = w.open()
  w.disk.text = 'AI'
  session.set('eu')
  await session.flush()
  expect([w.disk.text, session.state, session.other?.text]).toEqual(['AI', 'conflict', 'AI'])
  session.set('eu 2')
  await session.keepMine()
  expect([w.disk.text, session.state]).toEqual(['eu 2', 'saved'])
})
it('schimbare din afară: o ia dacă nu ai scris nimic, altfel întreabă', async () => {
  const w = world()
  const { session } = w.open()
  expect(await session.remote(async () => w.doc())).toBe('same')
  w.disk.text = 'nou'
  expect(await session.remote(async () => w.doc())).toBe('take')
  session.set('eu')
  expect(await session.remote(async () => w.doc())).toBe('conflict')
  expect(w.disk.text).toBe('nou')
})
it('fișier dispărut cât e deschis: varianta mea păstrează textul, nu unul gol', async () => {
  const w = world('important')
  const { session } = w.open()
  w.disk.text = null
  expect(await session.remote(async () => w.doc())).toBe('conflict')
  await session.keepMine()
  expect(w.disk.text).toBe('important')
})
