import { describe, expect, it } from 'vitest'
import { type Info, type Placed, type Region, Room, type Spots, bundles, communities, count, flight, group, layout, level, openness, paths, strongest, themeName, where } from '../src/core/regions'
import type { Edge } from '../src/core/graph'

const note = (path: string, tags: string[] = []): Info => ({ path, name: path.slice(path.lastIndexOf('/') + 1).replace('.md', ''), tags })
const many = (dir: string, n: number, tag?: string) => Array.from({ length: n }, (_, i) => note(`${dir}/n${String(i).padStart(3, '0')}.md`, tag ? [tag] : []))
/** Fiecare cu fiecare: o grupă strânsă. */
const clique = (items: Info[]): Edge[] => items.flatMap((a, i) => items.slice(i + 1).map((b) => ({ a: a.path, b: b.path })))
const run = (root: Region, edges: Edge[], old?: Spots, tall?: boolean): Placed => {
  const work = layout(root, edges, old, tall)
  for (;;) { const s = work.next(); if (s.done) return s.value }
}
const all = (r: Region): string[] => [...r.notes, ...r.regions.flatMap(all)]

describe('teme din legături', () => {
  const a = many('Notițe', 16), b = many('Notițe/X', 16)
  const edges = [...clique(a), ...clique(b), { a: a[0].path, b: b[0].path }]
  it('desparte două grupe legate între ele printr-un fir', () => {
    const found = communities([...a, ...b].map((i) => i.path), edges)
    expect(found.map((c) => c.length)).toEqual([16, 16])
  })
  it('dă același răspuns în orice ordine', () => {
    const ids = [...a, ...b].map((i) => i.path)
    expect(communities([...ids].reverse(), [...edges].reverse())).toEqual(communities(ids, edges))
  })
  it('numește tema după eticheta comună, altfel după notița cea mai legată', () => {
    const info = new Map(many('Notițe', 4, 'gătit').map((i) => [i.path, i]))
    expect(themeName([...info.keys()], info, new Map())).toBe('Gătit')
    const plain = new Map(many('Notițe', 4).map((i) => [i.path, i]))
    expect(themeName([...plain.keys()], plain, new Map([['Notițe/n002.md', 5]]))).toBe('n002')
  })
})

describe('arborele de ținuturi', () => {
  it('lasă o hartă mică fără ținuturi', () => {
    const root = group(many('Notițe/Finance', 6), [])
    expect(root.regions).toEqual([])
    expect(root.notes).toHaveLength(6)
  })
  it('urmează dosarele adevărate și strânge ce nu stă în dosare după fel', () => {
    const items = [...many('Notițe/Finance/1 Baza', 8), ...many('Notițe/Finance/2 Opțiuni', 8), note('Zile/2026-03-01.md'), note('Conversații/a.md'), note('Surse/carte.md'), note('Notițe/liberă.md')]
    const root = group(items, [])
    expect(root.regions.map((r) => r.name)).toEqual(['Conversații', 'Finance', 'Surse', 'Zile'])
    expect(root.regions[1].regions.map((r) => r.name)).toEqual(['1 Baza', '2 Opțiuni'])
    expect(root.regions[1].size).toBe(16)
    expect(root.notes).toEqual(['Notițe/liberă.md'])
    expect(all(root)).toHaveLength(items.length)
  })
  it('face teme într-un dosar prea plin, fără să piardă vreo notiță', () => {
    const a = many('Notițe/Mare', 20, 'somn'), b = many('Notițe/Mare', 40, 'pâine').slice(20)
    const root = group([...a, ...b], [...clique(a), ...clique(b)])
    expect(root.regions[0].regions.map((r) => r.name).sort()).toEqual(['Pâine', 'Somn'])
    expect(new Set(all(root)).size).toBe(40)
  })
  it('împarte pe litere ce nu are legături', () => {
    const root = group(many('Notițe', 200), [])
    const parts = paths(root)
    expect(parts.size).toBe(200)
    expect(Math.max(...[...parts.values()].map((w) => w[w.length - 1].notes.length))).toBeLessThanOrEqual(90)
  })
})

describe('linii adunate', () => {
  const a = many('Notițe/A', 8), b = many('Notițe/B', 8)
  const edges = [...clique(a), { a: a[0].path, b: b[0].path }, { a: a[1].path, b: b[1].path }]
  const root = group([...a, ...b], edges)
  it('face o singură linie între două ținuturi, cât legăturile dintre ele', () => {
    expect(bundles(edges, paths(root))).toEqual([{ parent: '', a: 'Notițe/A', b: 'Notițe/B', n: 2 }])
  })
  it('păstrează doar cele mai tari legături', () => {
    const star = ['b', 'c', 'd', 'e'].flatMap((x, i) => ['b', 'c', 'd', 'e'].slice(i + 1).map((y) => ({ parent: '', a: x, b: y, n: 1 })))
    expect(strongest(star, 1).length).toBeLessThan(star.length)
  })
})

describe('așezarea', () => {
  const items = [...many('Notițe/A', 14), ...many('Notițe/B', 9), note('Notițe/liberă.md')]
  const edges = clique(items.slice(0, 5))
  const root = group(items, edges)
  const first = run(root, edges)
  it('e aceeași la fiecare deschidere', () => {
    expect([...run(group(items, edges), edges).at]).toEqual([...first.at])
  })
  it('ține notițele în ținutul lor, iar ținuturile nu se calcă', () => {
    for (const r of root.regions) for (const n of r.notes) expect(Math.hypot(first.at.get(n)!.x - r.x, first.at.get(n)!.y - r.y)).toBeLessThan(r.r)
    const [a, b] = root.regions
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(a.r + b.r - 1)
  })
  it('nu răstoarnă tot când apare o notiță', () => {
    const more = [...items, note('Notițe/A/nouă.md')]
    const next = run(group(more, edges), edges, first.spots)
    // Față de ținutul lor, cele vechi abia se mișcă.
    const rel = (p: Placed, n: string) => [p.at.get(n)!.x - p.at.get(items[0].path)!.x, p.at.get(n)!.y - p.at.get(items[0].path)!.y]
    const moved = items.slice(1, 14).map((i) => Math.hypot(rel(next, i.path)[0] - rel(first, i.path)[0], rel(next, i.path)[1] - rel(first, i.path)[1]))
    expect(moved.reduce((a, b) => a + b) / moved.length).toBeLessThan(40)
  })
  it('pe un ecran înalt se întinde în jos', () => {
    const tall = run(group(items, edges), edges, {}, true)
    const size = (p: Placed) => { const v = [...p.at.values()]; return (Math.max(...v.map((d) => d.y)) - Math.min(...v.map((d) => d.y))) / (Math.max(...v.map((d) => d.x)) - Math.min(...v.map((d) => d.x))) }
    expect(size(tall)).toBeGreaterThan(size(first))
  })
})

describe('niveluri și etichete', () => {
  it('deschide un ținut când e destul de mare pe ecran sau când ești foarte aproape', () => {
    expect(openness(300, 0.2, 900)).toBe(0)
    expect(openness(300, 1, 900)).toBe(1)
    expect(openness(50, 2, 900)).toBe(1)
  })
  it('spune nivelul și unde ești', () => {
    const a = many('Notițe/A', 8), b = many('Notițe/B', 8)
    const root = group([...a, ...b], [])
    run(root, [])
    const r = root.regions[0]
    expect(level(root, 0.1, 900)).toBe('departe')
    expect(level(root, 1.2, 900)).toBe('aproape')
    expect(level(root, 2.5, 900)).toBe('fise')
    expect(where(root, r.x, r.y, 1.2, 900).map((x) => x.name)).toEqual(['A'])
    expect(where(root, r.x, r.y, 0.1, 900)).toEqual([])
  })
  it('nu pune două etichete una peste alta', () => {
    const room = new Room()
    expect(room.take(0, 0, 200, 20)).toBe(true)
    expect(room.take(190, 10, 50, 20)).toBe(false)
    expect(room.take(201, 0, 50, 20)).toBe(true)
  })
  it('zboară de unde ești până unde vrei', () => {
    const from = { x: 0, y: 0, k: 1 }, to = { x: 4000, y: 900, k: 2 }
    const way = flight(from, to, 1200)
    expect(way.at(0).x).toBeCloseTo(0, 3)
    expect(way.at(1)).toEqual(to)
    // La drum lung se ridică întâi.
    expect(way.at(0.5).k).toBeLessThan(1)
  })
  it('numără românește', () => {
    expect([1, 2, 19, 20, 101, 119, 120].map(count)).toEqual(['1 notiță', '2 notițe', '19 notițe', '20 de notițe', '101 notițe', '119 notițe', '120 de notițe'])
  })
})
