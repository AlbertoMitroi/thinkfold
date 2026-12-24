// Harta pe niveluri, ca pe Google Maps: ținuturi (dosare și teme), orașe (notițe), apoi fișe. Doar calcule, fără browser.
import { locale, many, t } from './lang'
import { type SimulationLinkDatum, type SimulationNodeDatum, forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
import { FOLDERS } from './doc'
import type { Edge } from './graph'
import { byName, dirName, dirOf, trail } from './tree'

export interface Info { path: string; name: string; tags: string[]; talk?: { project: string } }
export type RegionKind = 'root' | 'dir' | 'theme' | 'part' | 'days' | 'talks' | 'sources'
export interface Region {
  id: string
  name: string
  kind: RegionKind
  regions: Region[]
  /** Notițele care stau direct aici. */
  notes: string[]
  /** Câte sunt aici și mai jos. */
  size: number
  /** Puse de `layout`: centrul în lume și raza cercului în care încape tot. */
  x: number
  y: number
  r: number
}

/** Sub atâtea, totul încape pe un ecran: nu facem ținuturi degeaba. */
const FLAT = 10
/** Peste atâtea notițe libere într-un loc, le împărțim pe teme. */
const BIG = 26

const make = (id: string, name: string, kind: RegionKind): Region => ({ id, name, kind, regions: [], notes: [], size: 0, x: 0, y: 0, r: 0 })

/** Comunități după legături (Louvain), determinist: aceeași intrare, același răspuns. */
export function communities(ids: string[], edges: Edge[]): string[][] {
  const names = [...ids].sort()
  const index = new Map(names.map((p, i) => [p, i]))
  let adj: Map<number, number>[] = names.map(() => new Map())
  let self: number[] = names.map(() => 0)
  let members: number[][] = names.map((_, i) => [i])
  for (const e of edges) {
    const a = index.get(e.a), b = index.get(e.b)
    if (a === undefined || b === undefined || a === b) continue
    adj[a].set(b, (adj[a].get(b) ?? 0) + 1)
    adj[b].set(a, (adj[b].get(a) ?? 0) + 1)
  }
  for (let level = 0; level < 6; level++) {
    const n = adj.length
    const k = adj.map((m, i) => [...m.values()].reduce((s, w) => s + w, 0) + 2 * self[i])
    const m2 = k.reduce((s, x) => s + x, 0)
    if (!m2) break
    const com = adj.map((_, i) => i)
    const tot = [...k]
    let any = false
    for (let pass = 0, moved = true; moved && pass < 12; pass++) {
      moved = false
      for (let i = 0; i < n; i++) {
        const near = new Map<number, number>()
        for (const [j, w] of adj[i]) near.set(com[j], (near.get(com[j]) ?? 0) + w)
        const own = com[i]
        tot[own] -= k[i]
        let best = own
        let gain = (near.get(own) ?? 0) - (tot[own] * k[i]) / m2
        for (const [c, w] of near) {
          const g = w - (tot[c] * k[i]) / m2
          if (g > gain + 1e-9) { best = c; gain = g }
        }
        tot[best] += k[i]
        if (best !== own) { com[i] = best; moved = true; any = true }
      }
    }
    if (!any) break
    const next = new Map<number, number>()
    for (const c of com) if (!next.has(c)) next.set(c, next.size)
    const na: Map<number, number>[] = [...next].map(() => new Map())
    const ns = [...next].map(() => 0)
    const nm: number[][] = [...next].map(() => [])
    for (let i = 0; i < n; i++) {
      const a = next.get(com[i])!
      nm[a].push(...members[i])
      ns[a] += self[i]
      for (const [j, w] of adj[i]) {
        const b = next.get(com[j])!
        if (a === b) { if (i < j) ns[a] += w } else na[a].set(b, (na[a].get(b) ?? 0) + w)
      }
    }
    adj = na
    self = ns
    members = nm
  }
  return members.map((m) => m.sort((a, b) => a - b).map((i) => names[i])).sort((a, b) => b.length - a.length || (a[0] < b[0] ? -1 : 1))
}

/** Numele unei teme: eticheta pe care o au cele mai multe, altfel notița cea mai legată. */
export function themeName(paths: string[], info: Map<string, Info>, degree: Map<string, number>, used: Set<string> = new Set()) {
  const tags = new Map<string, number>()
  for (const p of paths) for (const t of info.get(p)!.tags) tags.set(t, (tags.get(t) ?? 0) + 1)
  const [tag, n] = [...tags].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] ?? ['', 0]
  if (n >= 3 && n >= paths.length * 0.6) {
    const name = tag[0].toLocaleUpperCase(locale()) + tag.slice(1)
    if (!used.has(name)) return name
  }
  const sorted = [...paths].sort((a, b) => (degree.get(b) ?? 0) - (degree.get(a) ?? 0) || (a < b ? -1 : 1))
  const hub = sorted.find((p) => !used.has(info.get(p)!.name)) ?? sorted[0]
  return info.get(hub)!.name
}

/** Bucăți după alfabet, când legăturile nu spun nimic. */
function parts(into: Region, paths: string[], info: Map<string, Info>) {
  const all = paths.map((p) => info.get(p)!).sort(byName)
  const per = Math.ceil(all.length / Math.ceil(all.length / 36))
  const letter = (i: Info) => [...i.name][0].toLocaleUpperCase(locale())
  for (let k = 0; k * per < all.length; k++) {
    const some = all.slice(k * per, (k + 1) * per)
    const [a, b] = [letter(some[0]), letter(some[some.length - 1])]
    const r = make(`${into.id}~${k}`, a === b ? `${into.name} · ${a}` : `${into.name} · ${a}-${b}`, 'part')
    r.notes = some.map((i) => i.path)
    into.regions.push(r)
  }
}

interface Ctx { info: Map<string, Info>; degree: Map<string, number>; edgesIn: (paths: string[]) => Edge[] }

/** Împarte notițele libere dintr-un loc în teme și întoarce ce rămâne direct acolo. */
function themes(into: Region, paths: string[], ctx: Ctx, deep = 0): string[] {
  const edges = ctx.edgesIn(paths)
  const all = communities(paths, edges)
  const big = all.filter((c) => c.length >= 4)
  const alone: string[] = []
  const home = new Map<string, number>()
  big.forEach((c, i) => c.forEach((p) => home.set(p, i)))
  // O grupă mică merge la tema de care se leagă cel mai mult.
  for (const small of all.filter((c) => c.length < 4)) {
    const votes = new Map<number, number>()
    const set = new Set(small)
    for (const e of edges) {
      const to = home.get(set.has(e.a) ? e.b : set.has(e.b) ? e.a : '')
      if (to !== undefined) votes.set(to, (votes.get(to) ?? 0) + 1)
    }
    const best = [...votes].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]
    if (best) big[best[0]].push(...small)
    else alone.push(...small)
  }
  if (big.length < 2 && alone.length < 6) {
    if (paths.length <= 60) return paths
    parts(into, paths, ctx.info)
    return []
  }
  const used = new Set<string>([into.name])
  for (const c of big) {
    const name = themeName(c, ctx.info, ctx.degree, used)
    used.add(name)
    const r = make(`${into.id}~${[...c].sort()[0]}`, name, 'theme')
    into.regions.push(r)
    r.notes = c.length > 60 && deep < 2 ? themes(r, c, ctx, deep + 1) : c
    if (r.notes.length > 90) { parts(r, r.notes, ctx.info); r.notes = [] }
  }
  if (alone.length < 6) return alone
  const r = make(`${into.id}~singure`, t('Fără legături', 'No links'), 'theme')
  into.regions.push(r)
  if (alone.length > 60) parts(r, alone, ctx.info)
  else r.notes = alone
  return []
}

const month = (n: number) => (n >= 1 && n <= 12 ? new Date(2000, n - 1, 1).toLocaleDateString(locale(), { month: 'long' }).replace(/^./, (c) => c.toLocaleUpperCase(locale())) : '')
const apartKinds = () => [
  { folder: FOLDERS.day, kind: 'days', name: t('Zile', 'Days'), by: (i: Info) => i.path.slice(FOLDERS.day.length + 1, FOLDERS.day.length + 8), title: (k: string) => `${month(Number(k.slice(5)))} ${k.slice(0, 4)}`.trim() },
  { folder: FOLDERS.talk, kind: 'talks', name: t('Conversații', 'Chats'), by: (i: Info) => i.talk?.project ?? '', title: (k: string) => k.split('/').filter(Boolean).pop() ?? t('Altele', 'Other') },
  { folder: FOLDERS.source, kind: 'sources', name: t('Surse', 'Sources'), by: () => '', title: () => '' },
] as const

/** Arborele de ținuturi: dosarele adevărate, apoi teme din legături unde e aglomerat. */
export function group(items: Info[], edges: Edge[]): Region {
  const APART = apartKinds()
  const root = make('', t('Tot', 'Everything'), 'root')
  const sorted = [...items].sort((a, b) => (a.path < b.path ? -1 : 1))
  const info = new Map(sorted.map((i) => [i.path, i]))
  const degree = new Map<string, number>()
  const adj = new Map<string, string[]>()
  for (const e of edges)
    for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) {
      degree.set(a, (degree.get(a) ?? 0) + 1)
      const near = adj.get(a)
      if (near) near.push(b)
      else adj.set(a, [b])
    }
  const ctx: Ctx = {
    info, degree,
    edgesIn: (paths) => {
      const set = new Set(paths)
      return paths.flatMap((a) => (adj.get(a) ?? []).filter((b) => a < b && set.has(b)).map((b) => ({ a, b })))
    },
  }
  const finish = () => {
    const count = (r: Region): number => (r.size = r.notes.length + r.regions.reduce((s, c) => s + count(c), 0))
    count(root)
    return root
  }
  if (sorted.length <= FLAT) { root.notes = sorted.map((i) => i.path); return finish() }

  const loose: string[] = []
  const dirs = new Map<string, Region>()
  const at = (dir: string): Region => {
    let r = dirs.get(dir)
    if (!r) {
      dirs.set(dir, (r = make(dir, dirName(dir), 'dir')))
      const up = dirOf(dir)
      ;(up ? at(up) : root).regions.push(r)
    }
    return r
  }
  const apart = new Map<string, Info[]>()
  for (const i of sorted) {
    const top = i.path.slice(0, i.path.indexOf('/'))
    if (APART.some((a) => a.folder === top)) {
      const list = apart.get(top)
      if (list) list.push(i)
      else apart.set(top, [i])
      continue
    }
    const dir = dirOf(i.path)
    if (dir) { trail(dir).forEach(at); at(dir).notes.push(i.path) }
    else loose.push(i.path)
  }
  for (const r of dirs.values()) if (r.notes.length > BIG) r.notes = themes(r, r.notes, ctx)
  const folded = dirs.size > 0 || apart.size > 0
  root.notes = loose.length > BIG || (folded && loose.length > FLAT) ? themes(root, loose, ctx) : loose
  if (root.notes.length > BIG && (folded || root.regions.length)) {
    const r = make('~libere', t('Fără dosar', 'No folder'), 'theme')
    r.notes = root.notes
    root.notes = []
    root.regions.push(r)
  }
  for (const a of APART) {
    const list = apart.get(a.folder)
    if (!list) continue
    const r = make(a.folder, a.name, a.kind)
    root.regions.push(r)
    const by = new Map<string, Info[]>()
    for (const i of list) by.set(a.by(i), [...(by.get(a.by(i)) ?? []), i])
    if (list.length > 40 && by.size > 1)
      for (const [k, some] of [...by].sort()) {
        const c = make(`${r.id}~${k}`, a.title(k), a.kind)
        r.regions.push(c)
        if (some.length > 60) parts(c, some.map((i) => i.path), info)
        else c.notes = some.map((i) => i.path)
      }
    else if (list.length > 60) parts(r, list.map((i) => i.path), info)
    else r.notes = list.map((i) => i.path)
  }
  root.regions.sort((a, b) => (a.id < b.id ? -1 : 1))
  return finish()
}

/** Drumul fiecărei notițe: ținuturile prin care treci de la rădăcină până la ea. */
export function paths(root: Region) {
  const out = new Map<string, Region[]>()
  const walk = (r: Region, way: Region[]) => {
    const here = [...way, r]
    for (const n of r.notes) out.set(n, here)
    for (const c of r.regions) walk(c, here)
  }
  walk(root, [])
  return out
}

export interface Bundle { parent: string; a: string; b: string; n: number }
/** Legăturile dintre ținuturi, adunate într-o singură linie între frați. `a` și `b` sunt id-ul unui ținut sau calea unei notițe. */
export function bundles(edges: Edge[], way: Map<string, Region[]>): Bundle[] {
  const out = new Map<string, Bundle>()
  for (const e of edges) {
    const x = way.get(e.a), y = way.get(e.b)
    if (!x || !y) continue
    let i = 0
    while (i < x.length && i < y.length && x[i] === y[i]) i++
    if (!x[i] && !y[i]) continue
    const [a, b] = [x[i]?.id ?? e.a, y[i]?.id ?? e.b].sort()
    const parent = x[i - 1].id
    const k = parent + '\n' + a + '\n' + b
    const had = out.get(k)
    if (had) had.n++
    else out.set(k, { parent, a, b, n: 1 })
  }
  return [...out.values()]
}

/** Doar legăturile care spun ceva: cele mai tari două ale fiecăruia, ca liniile să nu ajungă ghem. */
export function strongest(list: Bundle[], each = 2): Bundle[] {
  const has = new Map<string, number>()
  return [...list].sort((a, b) => b.n - a.n || (a.a + a.b < b.a + b.b ? -1 : 1)).filter((l) => {
    const x = l.parent + '\n' + l.a, y = l.parent + '\n' + l.b
    const a = has.get(x) ?? 0, b = has.get(y) ?? 0
    if (a >= each && b >= each) return false
    has.set(x, a + 1)
    has.set(y, b + 1)
    return true
  })
}

/** Număr scurt, ca să nu ținem nume de notițe în memoria browserului. */
export function hash(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return (h >>> 0).toString(36)
}

export type Spots = Record<string, [number, number]>
export interface Placed {
  /** Unde stă fiecare notiță, în lume. */
  at: Map<string, { x: number; y: number }>
  /** Pozițiile față de ținutul părinte, de ținut minte pentru data viitoare. */
  spots: Spots
}
interface Dot extends SimulationNodeDatum { key: string; id: string; rad: number; x: number; y: number }

/** Cât loc ține o notiță: mai lată decât înaltă, ca numele ei. */
export const CELL = 82
const SQUASH = 0.66
const PAD = 58

/**
 * Așază arborele de jos în sus, cu opriri dese, ca să nu înghețe pagina.
 * Ce avea deja un loc rămâne acolo, deci o notiță nouă nu răstoarnă harta.
 */
export function* layout(root: Region, edges: Edge[], old: Spots = {}, tall = false): Generator<void, Placed> {
  const way = paths(root)
  const between = new Map<string, { a: string; b: string; n: number }[]>()
  for (const b of bundles(edges, way)) between.set(b.parent, [...(between.get(b.parent) ?? []), b])
  // Legăturile dintre notițele aceluiași ținut nu sunt adunate de nimeni.
  for (const e of edges) {
    const x = way.get(e.a), y = way.get(e.b)
    if (!x || !y || x[x.length - 1] !== y[y.length - 1]) continue
    const id = x[x.length - 1].id
    let list = between.get(id)
    if (!list) between.set(id, (list = []))
    list.push({ a: e.a, b: e.b, n: 1 })
  }
  const rel = new Map<string, { x: number; y: number }>()
  const spots: Spots = {}
  const order: Region[] = []
  const visit = (r: Region) => { r.regions.forEach(visit); order.push(r) }
  visit(root)

  for (const region of order) {
    // Numai notițe: le turtim, ca ținutul să fie lat. Cu subținuturi, totul sunt cercuri.
    const leaf = !region.regions.length
    const sq = leaf ? SQUASH : 1
    // Pe un ecran înalt, ținuturile mari se înșiră în jos. Au locurile lor, separat de cele pentru ecran lat.
    const upright = tall && !region.id
    const mark = upright ? 't' : ''
    const dots: Dot[] = [
      ...region.regions.map((c) => ({ key: mark + hash('r' + c.id), id: c.id, rad: c.r + 24, x: 0, y: 0 })),
      ...region.notes.map((p) => ({ key: mark + hash(p), id: p, rad: CELL, x: 0, y: 0 })),
    ]
    let known = 0
    for (const d of dots) {
      const was = old[d.key]
      if (was) { d.x = was[0]; d.y = was[1] / sq; known++ }
      else {
        const h = parseInt(hash(d.id), 36)
        const a = ((h % 3600) / 3600) * Math.PI * 2
        const far = d.rad * Math.sqrt(dots.length) * (0.35 + ((h >>> 12) % 100) / 200)
        d.x = Math.cos(a) * far
        d.y = Math.sin(a) * far
      }
    }
    if (dots.length === 1) { dots[0].x = 0; dots[0].y = 0 }
    if (dots.length > 1 && !(known === dots.length && !overlaps(dots))) {
      const by = new Map(dots.map((d) => [d.id, d]))
      const links: (SimulationLinkDatum<Dot> & { n: number })[] = []
      for (const l of between.get(region.id) ?? []) if (by.has(l.a) && by.has(l.b)) links.push({ source: by.get(l.a)!, target: by.get(l.b)!, n: l.n })
      const deg = new Map<Dot, number>()
      for (const l of links) for (const d of [l.source as Dot, l.target as Dot]) deg.set(d, (deg.get(d) ?? 0) + 1)
      const sim = forceSimulation(dots)
        .force('link', forceLink<Dot, SimulationLinkDatum<Dot> & { n: number }>(links)
          .distance((l) => (l.source as Dot).rad + (l.target as Dot).rad)
          .strength((l) => (leaf ? 0.45 : 0.25) / Math.max(1, Math.min(deg.get(l.source as Dot)!, deg.get(l.target as Dot)!))))
        .force('push', forceManyBody<Dot>().strength((d) => -d.rad * (leaf ? 2 : 0.6)).distanceMax(leaf ? 520 : 1600))
        .force('room', forceCollide<Dot>((d) => d.rad).iterations(leaf ? 2 : 4))
        .force('x', forceX<Dot>(0).strength(upright ? 0.3 : leaf ? 0.09 : 0.06))
        .force('y', forceY<Dot>(0).strength(upright ? 0.025 : leaf ? 0.09 : 0.12))
        .stop()
      // Cu locuri de dinainte doar le împrospătăm puțin.
      if (known > dots.length * 0.7) sim.alpha(0.06)
      const ticks = dots.length > 90 ? 100 : 180
      for (let i = 0; i < ticks && sim.alpha() > 0.002; i++) {
        sim.tick()
        if (i % 10 === 9) yield
      }
      for (let i = 0; i < 30 && overlaps(dots); i++) spread(dots)
    }
    const xs = dots.flatMap((d) => [d.x - d.rad, d.x + d.rad])
    const ys = dots.flatMap((d) => [(d.y - d.rad) * sq, (d.y + d.rad) * sq])
    const cx = dots.length ? (Math.min(...xs) + Math.max(...xs)) / 2 : 0
    const cy = dots.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : 0
    let r = 0
    for (const d of dots) {
      const x = d.x - cx, y = d.y * sq - cy
      r = Math.max(r, Math.hypot(x, y) + (leaf ? d.rad * 0.55 : d.rad - 24))
      rel.set(d.key, { x, y })
      spots[d.key] = [Math.round(d.x * 10) / 10, Math.round(d.y * sq * 10) / 10]
    }
    region.r = Math.max(120, r + PAD)
    yield
  }

  const at = new Map<string, { x: number; y: number }>()
  const key = (region: Region, id: string) => (tall && !region.id ? 't' : '') + hash(id)
  const settle = (region: Region, x: number, y: number) => {
    region.x = x
    region.y = y
    for (const c of region.regions) { const p = rel.get(key(region, 'r' + c.id))!; settle(c, x + p.x, y + p.y) }
    for (const n of region.notes) { const p = rel.get(key(region, n))!; at.set(n, { x: x + p.x, y: y + p.y }) }
  }
  settle(root, 0, 0)
  return { at, spots }
}

function overlaps(dots: Dot[]) {
  if (dots.length > 140) return false
  for (let i = 0; i < dots.length; i++)
    for (let j = i + 1; j < dots.length; j++)
      if (Math.hypot(dots[i].x - dots[j].x, dots[i].y - dots[j].y) < (dots[i].rad + dots[j].rad) * 0.93) return true
  return false
}
function spread(dots: Dot[]) {
  for (let i = 0; i < dots.length; i++)
    for (let j = i + 1; j < dots.length; j++) {
      const a = dots[i], b = dots[j]
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 0.01
      const push = (a.rad + b.rad - d) / 2
      if (push <= 0) continue
      const x = ((b.x - a.x) / d || 1) * push, y = ((b.y - a.y) / d) * push
      a.x -= x; a.y -= y; b.x += x; b.y += y
    }
}

export const smooth = (v: number, from: number, to: number) => {
  const t = Math.max(0, Math.min(1, (v - from) / (to - from)))
  return t * t * (3 - 2 * t)
}
/** De la ce mărime pe ecran se deschide un ținut: cât ocupă din latura mică a ferestrei. */
export const OPEN = [0.25, 0.36] as const
export const openness = (r: number, k: number, side: number) => {
  const s = Math.min(side, 760)
  // Foarte aproape, totul e deschis, oricât de mic ar fi ținutul.
  return Math.max(smooth(r * k, s * OPEN[0], s * OPEN[1]), smooth(k, 1.15, 1.75))
}
/** Pragurile de mărire: toate numele, apoi fișele. */
export const NAMES = 0.95
export const CARDS = 1.9

export type Level = 'departe' | 'mijloc' | 'aproape' | 'fise'
export function level(root: Region, k: number, side: number): Level {
  if (k >= CARDS) return 'fise'
  if (k >= NAMES) return 'aproape'
  return !root.regions.length || root.regions.some((r) => openness(r.r, k, side) >= 0.5) ? 'mijloc' : 'departe'
}

/** Unde ești: ținuturile deschise care cuprind mijlocul ecranului. */
export function where(root: Region, x: number, y: number, k: number, side: number): Region[] {
  const out: Region[] = []
  let at: Region | undefined = root
  while (at) {
    at = at.regions.find((c) => Math.hypot(c.x - x, c.y - y) < c.r && openness(c.r, k, side) >= 0.5)
    if (at) out.push(at)
  }
  return out
}

/** Etichetele nu se calcă: fiecare își rezervă locul, pe o grilă, și cine vine după ocolește. */
export class Room {
  private cells = new Map<number, [number, number, number, number][]>()
  private *keys(x: number, y: number, w: number, h: number) {
    for (let i = Math.floor(x / 128); i <= Math.floor((x + w) / 128); i++)
      for (let j = Math.floor(y / 128); j <= Math.floor((y + h) / 128); j++) yield i * 4096 + j
  }
  free(x: number, y: number, w: number, h: number) {
    for (const k of this.keys(x, y, w, h))
      for (const [a, b, c, d] of this.cells.get(k) ?? [])
        if (x < a + c && a < x + w && y < b + d && b < y + h) return false
    return true
  }
  keep(x: number, y: number, w: number, h: number) {
    for (const k of this.keys(x, y, w, h)) {
      const list = this.cells.get(k)
      if (list) list.push([x, y, w, h])
      else this.cells.set(k, [[x, y, w, h]])
    }
  }
  take(x: number, y: number, w: number, h: number) {
    if (!this.free(x, y, w, h)) return false
    this.keep(x, y, w, h)
    return true
  }
}

export interface Cam { x: number; y: number; k: number }
/** Zborul dintre două vederi, după van Wijk și Nuij: la drum lung te ridici, apoi cobori. */
export function flight(from: Cam, to: Cam, width: number): { ms: number; at(t: number): Cam } {
  const rho = 1.4
  const w0 = width / from.k, w1 = width / to.k
  const dx = to.x - from.x, dy = to.y - from.y
  const u = Math.hypot(dx, dy)
  if (u < 1) {
    const s = Math.abs(Math.log(w1 / w0)) / rho
    return { ms: Math.min(900, 220 + s * 260), at: (t) => (t >= 1 ? to : { x: from.x + dx * t, y: from.y + dy * t, k: from.k * Math.pow(to.k / from.k, t) }) }
  }
  const b = (w: number, sign: number) => (w1 * w1 - w0 * w0 + sign * rho ** 4 * u * u) / (2 * w * rho * rho * u)
  const r = (x: number) => Math.log(Math.sqrt(x * x + 1) - x)
  const r0 = r(b(w0, 1)), r1 = r(b(w1, -1))
  const S = (r1 - r0) / rho
  return {
    ms: Math.min(1100, 300 + S * 220),
    at(t) {
      if (t >= 1) return to
      const s = t * S
      const p = (w0 / (rho * rho * u)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0))
      return { x: from.x + p * dx, y: from.y + p * dy, k: width / ((w0 * Math.cosh(r0)) / Math.cosh(rho * s + r0)) }
    },
  }
}

export const count = (n: number) => many(n, '1 notiță', 'notițe', '1 note', 'notes')
