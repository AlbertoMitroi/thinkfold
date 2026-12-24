// Desenul hărții: ținuturi în lume, etichete și fișe pe ecran, la mărime citibilă.
import { pieces, plain, type Item } from '../core/doc'
import type { Edge } from '../core/graph'
import { CARDS, CELL, type Cam, NAMES, type Placed, type Region, Room, bundles, count, hash, openness, paths, smooth, strongest } from '../core/regions'
import { oval } from './ink'
import { lines, shade } from './links'
import { label } from './vault'

export interface Dot { path: string; x: number; y: number; way: Region[]; deg: number; city: boolean; seed: number }
export interface Land { region: Region; parent: Land | null; color: string; blob: Path2D; /** Cât se întinde conturul în fiecare direcție. */ reach: number[]; /** Calculate la fiecare cadru. */ vis: number; open: number; on: boolean }
export interface Scene {
  root: Region
  dots: Dot[]
  by: Map<string, Dot>
  lands: Land[]
  land: Map<string, Land>
  near: Map<string, string[]>
  links: { parent: string; a: string; b: string; n: number; max: number }[]
  box: [number, number, number, number]
}

const COLORS = ['--note', '--me', '--board', '--talk', '--day']
const BY_KIND: Record<string, string> = { days: '--day', talks: '--talk', sources: '--source' }

/** Conturul unui ținut: urmează ce are înăuntru, cu o mână puțin nesigură. */
function blob(r: Region, members: [number, number, number][], seed: number) {
  const n = 40
  const reach = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2
    const [u, v] = [Math.cos(a), Math.sin(a)]
    let far = 0
    for (const [x, y, rad] of members) far = Math.max(far, (x - r.x) * u + (y - r.y) * v + rad)
    return Math.max(r.r * 0.62, Math.min(r.r * 1.02, far))
  })
  let s = seed
  const j = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.045
  const pts = reach.map((h, i) => {
    const soft = (reach[(i + n - 1) % n] + h * 2 + reach[(i + 1) % n]) / 4
    const a = (i / n) * Math.PI * 2
    const k = soft * (1 + j())
    return [r.x + Math.cos(a) * k, r.y + Math.sin(a) * k]
  })
  const path = new Path2D()
  path.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2)
  pts.forEach(([x, y], i) => { const [a, b] = pts[(i + 1) % n]; path.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2) })
  path.closePath()
  return { path, reach }
}

export function scene(root: Region, edges: Edge[], placed: Placed): Scene {
  const way = paths(root)
  const near = new Map<string, string[]>()
  for (const e of edges)
    for (const [a, b] of [[e.a, e.b], [e.b, e.a]]) {
      const l = near.get(a)
      if (l) l.push(b)
      else near.set(a, [b])
    }
  const dots: Dot[] = [...placed.at].map(([path, p]) => ({ path, x: p.x, y: p.y, way: way.get(path)!, deg: near.get(path)?.length ?? 0, city: false, seed: parseInt(hash(path), 36) % 9973 + 1 }))
  dots.sort((a, b) => b.deg - a.deg || (a.path < b.path ? -1 : 1))
  // Orașele: cele mai legate trei din fiecare ținut.
  const taken = new Map<Region, number>()
  for (const d of dots) {
    const home = d.way[d.way.length - 1]
    const n = taken.get(home) ?? 0
    d.city = home === root || (n < 3 && d.deg > 1)
    taken.set(home, n + 1)
  }
  const by = new Map(dots.map((d) => [d.path, d]))
  const lands: Land[] = []
  const land = new Map<string, Land>()
  const walk = (r: Region, parent: Land | null, color: string) => {
    const members: [number, number, number][] = [
      ...r.regions.map((c) => [c.x, c.y, c.r + 18] as [number, number, number]),
      ...r.notes.map((p) => [by.get(p)!.x, by.get(p)!.y, CELL + 34] as [number, number, number]),
    ]
    const seed = (parseInt(hash(r.id), 36) % 99991) + 1
    const { path, reach } = blob(r, members, seed)
    const l: Land = { region: r, parent, color, blob: path, reach, vis: 1, open: 1, on: true }
    lands.push(l)
    land.set(r.id, l)
    for (const c of r.regions) walk(c, l, color)
  }
  let next = 0
  for (const r of root.regions) walk(r, null, BY_KIND[r.kind] ?? COLORS[next++ % COLORS.length])
  const raw = strongest(bundles(edges, way))
  const max = new Map<string, number>()
  for (const b of raw) max.set(b.parent, Math.max(max.get(b.parent) ?? 1, b.n))
  const xs: number[] = [], ys: number[] = []
  for (const r of root.regions) { xs.push(r.x - r.r, r.x + r.r); ys.push(r.y - r.r, r.y + r.r) }
  for (const n of root.notes) { const d = by.get(n)!; xs.push(d.x - CELL, d.x + CELL); ys.push(d.y - CELL * 0.5, d.y + CELL * 0.5) }
  const box: Scene['box'] = xs.length ? [xs.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b)), ys.reduce((a, b) => Math.max(a, b))] : [0, 0, 0, 0]
  return { root, dots, by, lands, land, near, links: raw.map((b) => ({ ...b, max: max.get(b.parent)! })), box }
}

export interface Hit { x: number; y: number; w: number; h: number; path: string }
export interface View {
  cam: Cam
  w: number
  h: number
  dpr: number
  items: Map<string, Item>
  hot: string
  picked: string
  find: string
  /** Locurile ocupate de butoanele de peste hartă. */
  taken: [number, number, number, number][]
}

const HAND = '"Shantell Sans Variable", sans-serif'
const BRUSH = '"Caveat Brush", "Shantell Sans Variable", cursive'
const TEXT = '"Onest Variable", system-ui, sans-serif'

const sizes = new Map<string, number>()
export const forget = () => sizes.clear()
function wide(g: CanvasRenderingContext2D, font: string, text: string) {
  const k = font + text
  let w = sizes.get(k)
  if (w === undefined) {
    g.font = font
    if (sizes.size > 20000) sizes.clear()
    sizes.set(k, (w = g.measureText(text).width))
  }
  return w
}
/** Rânduri pe lățimea dată; ultimul primește … dacă mai era ceva. */
function wrap(g: CanvasRenderingContext2D, font: string, text: string, width: number, max: number) {
  const out: string[] = []
  let row = ''
  for (const word of pieces(text)) {
    const next = row ? row + word : word.trimStart()
    if (wide(g, font, next) <= width) { row = next; continue }
    if (row) out.push(row)
    row = word.trimStart()
    if (out.length === max) break
  }
  if (row && out.length < max) { out.push(row); row = '' }
  if (row && out.length) out[out.length - 1] = out[out.length - 1].replace(/[\s.,;:]+\S*$/, '') + '…'
  return out.map((r) => { let t = r; while (t.length > 2 && wide(g, font, t) > width) t = t.slice(0, -2) + '…'; return t })
}

const shapes = new Map<string, Path2D>()
function shape(key: string, make: () => string) {
  let p = shapes.get(key)
  if (!p) {
    if (shapes.size > 3000) shapes.clear()
    shapes.set(key, (p = new Path2D(make())))
  }
  return p
}

/** O foaie cu colțuri rotunde și margini puțin strâmbe. */
const sheet = (w: number, h: number, seed: number) => {
  const j = (i: number) => (((seed + 3) * (i + 7) * 37) % 29) / 14 - 1
  return `M13,${1 + j(0)}Q${w / 2},${j(1) * 2.2} ${w - 13},${1 + j(2)}Q${w},0 ${w - 1 + j(3)},13Q${w + j(4) * 2.2},${h / 2} ${w - 1 + j(5)},${h - 13}Q${w},${h} ${w - 13},${h - 1 + j(6)}Q${w / 2},${h + j(7) * 2.2} 13,${h - 1 + j(8)}Q0,${h} ${1 + j(9)},${h - 13}Q${j(10) * 2.2},${h / 2} ${1 + j(11)},13Q0,0 13,${1 + j(0)}Z`
}

export function paint(g: CanvasRenderingContext2D, s: Scene, v: View, css: (name: string) => string): Hit[] {
  const { cam, w, h, dpr } = v
  const k = cam.k
  const side = Math.min(w, h)
  const ox = w / 2 - cam.x * k, oy = h / 2 - cam.y * k
  const sx = (x: number) => x * k + ox, sy = (y: number) => y * k + oy
  const seen = (x: number, y: number, r: number) => x + r > 0 && x - r < w && y + r > 0 && y - r < h
  const ink_ = css('--ink'), soft = css('--soft'), paper = css('--sheet'), card = css('--card'), link = css('--link'), shadow = css('--shade')
  const world = () => g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy)
  const screen = () => g.setTransform(dpr, 0, 0, dpr, 0, 0)
  screen()
  g.clearRect(0, 0, w, h)
  g.lineJoin = g.lineCap = 'round'

  // Cât de deschis e fiecare ținut și cât se vede, de sus în jos.
  for (const l of s.lands) {
    const r = l.region
    l.vis = l.parent ? (l.parent.on ? l.parent.vis * l.parent.open : 0) : 1
    l.open = openness(r.r, k, side)
    l.on = l.vis > 0.02 && seen(sx(r.x), sy(r.y), r.r * k + 24)
  }

  // Cât se vede o notiță: toate ținuturile de deasupra trebuie să fie deschise.
  const home = (d: Dot) => (d.way.length > 1 ? s.land.get(d.way[d.way.length - 1].id)! : null)
  const full = (d: Dot) => { const l = home(d); return l ? l.vis * l.open : 1 }
  const close = smooth(k, 0.75, 1.1)
  const found = v.find ? new Set(s.dots.filter((d) => { const it = v.items.get(d.path); return it && plain(it.name + ' ' + label(it)).includes(v.find) }).map((d) => d.path)) : null
  const hot = v.hot || ''
  const kin = hot ? new Set([hot, ...(s.near.get(hot) ?? [])]) : null
  const dim = (path: string) => (found ? (found.has(path) ? 1 : 0.2) : kin ? (kin.has(path) ? 1 : 0.28) : 1)

  const tint = (l: Land) => (l.parent ? 0.42 : 0.68 - 0.34 * l.open)
  /** Fundalul întreg al unui ținut, cu tot ce e sub el, ca liniile dintre ținuturi să nu se vadă prin el. */
  const ground = (l: Land, shape: Path2D, vis: number) => {
    if (l.parent) ground(l.parent, shape, vis)
    else { g.globalAlpha = vis; g.fillStyle = paper; g.fill(shape) }
    g.globalAlpha = vis * tint(l)
    g.fillStyle = css(l.color)
    g.fill(shape)
  }
  const land = (l: Land) => {
    const closed = 1 - l.open
    // Umbra dă puțină adâncime ținuturilor văzute de departe.
    if (!l.parent && closed > 0.02) {
      g.save()
      g.translate(0, 9 / k)
      g.globalAlpha = closed * 0.9
      g.fillStyle = shadow
      g.fill(l.blob)
      g.restore()
    }
    ground(l, l.blob, l.vis)
    g.globalAlpha = l.vis * (l.parent ? 0.55 : 0.82)
    g.strokeStyle = ink_
    g.lineWidth = (l.parent ? 1.3 : 2) / k
    g.stroke(l.blob)
    // Al doilea contur, ca țărmul desenat de două ori.
    if (!l.parent) {
      g.save()
      const r = l.region
      const grow = 1 + 7 / Math.max(40, r.r * k)
      g.translate(r.x, r.y)
      g.scale(grow, grow)
      g.translate(-r.x, -r.y)
      g.globalAlpha = 0.16 + 0.1 * closed
      g.lineWidth = 1.2 / k / grow
      g.stroke(l.blob)
      g.restore()
    }
  }
  const end = (id: string) => {
    const l = s.land.get(id)
    if (l) return { x: l.region.x, y: l.region.y, r: l.region.r, open: l.open }
    const d = s.by.get(id)!
    return { x: d.x, y: d.y, r: 0, open: 1 }
  }
  // Între ținuturi, o singură linie, cu atât mai groasă cu cât sunt mai multe legături. Trece pe sub ele, din mijloc în mijloc.
  const road = (b: Scene['links'][number]) => {
    const p = b.parent ? s.land.get(b.parent)! : null
    const vis = p ? p.vis * p.open : 1
    if (vis < 0.02) return
    const a = end(b.a), c = end(b.b)
    // Când ambele capete sunt mai mari decât ecranul, linia dintre ele nu mai arată nimic.
    const huge = a.r && c.r ? smooth(Math.min(a.r, c.r) * k, side * 0.55, side) : 0
    const fade = vis * (1 - Math.min(a.open, c.open) * close) * (1 - huge)
    if (fade < 0.02) return
    const dx = c.x - a.x, dy = c.y - a.y
    // O notiță fără dosar nu e un ținut: legătura ei rămâne subțire.
    const alone = !a.r || !c.r
    const weight = Math.sqrt(b.n / b.max)
    g.globalAlpha = fade * (alone ? 0.26 : 0.16 + 0.34 * weight) * (found || kin ? 0.35 : 1)
    g.strokeStyle = ink_
    g.lineWidth = (alone ? 1.35 : Math.min(11, 1.4 + Math.log2(1 + b.n) * 1.5) * (1 - 0.45 * Math.min(a.open, c.open))) / k
    g.beginPath()
    g.moveTo(a.x, a.y)
    g.quadraticCurveTo(a.x + dx / 2 + dy * 0.09, a.y + dy / 2 - dx * 0.09, c.x, c.y)
    g.stroke()
  }

  // Strat cu strat: întâi drumurile dintr-un ținut, apoi ținuturile din el, peste ele.
  world()
  const depth = (l: Land | null): number => (l ? 1 + depth(l.parent) : 0)
  const floors: Land[][] = []
  for (const l of s.lands) (floors[depth(l.parent)] ??= []).push(l)
  floors.forEach((lands, floor) => {
    for (const b of s.links) if (depth(b.parent ? s.land.get(b.parent)! : null) === floor) road(b)
    for (const l of lands) if (l.on) land(l)
  })
  g.strokeStyle = ink_

  // Legăturile dintre notițe: doar ce atinge ecranul, adunate într-un singur traseu pe transparență.
  const curve = (into: Path2D, a: Dot, b: Dot) => {
    into.moveTo(a.x, a.y)
    into.quadraticCurveTo((a.x + b.x) / 2 + (b.y - a.y) * 0.07, (a.y + b.y) / 2 - (b.x - a.x) * 0.07, b.x, b.y)
  }
  const onScreen = (d: Dot) => seen(sx(d.x), sy(d.y), 90)
  const drawn: [Dot, Dot, number][] = []
  for (const a of s.dots) {
    if (!onScreen(a)) continue
    const fa = full(a)
    if (fa < 0.05) continue
    for (const p of s.near.get(a.path) ?? []) {
      const b = s.by.get(p)!
      // Fiecare legătură o singură dată: de la capătul de pe ecran cu calea mai mică.
      if (a.path > p && onScreen(b)) continue
      const same = a.way[a.way.length - 1] === b.way[b.way.length - 1]
      // Legăturile dintre ținuturi sunt lungi: mai șterse, ca să nu acopere ce e aproape.
      const alpha = fa * full(b) * (same ? 1 : close * 0.5)
      if (alpha > 0.05) drawn.push([a, b, alpha])
    }
  }
  const base = (drawn.length < 60 ? 0.5 : drawn.length < 200 ? 0.3 : drawn.length < 900 ? 0.2 : 0.12) * (0.55 + 0.45 * close)
  const batch = new Map<number, Path2D>()
  const lit = new Path2D()
  for (const [a, b, alpha] of drawn) {
    if (hot && (a.path === hot || b.path === hot)) { curve(lit, a, b); continue }
    const step = Math.ceil(alpha * 8)
    let p = batch.get(step)
    if (!p) batch.set(step, (p = new Path2D()))
    curve(p, a, b)
  }
  g.lineWidth = 1.35 / k
  for (const [step, p] of batch) {
    g.globalAlpha = (step / 8) * base * (found || kin ? 0.3 : 1)
    g.stroke(p)
  }
  g.globalAlpha = 1
  g.strokeStyle = link
  g.lineWidth = 2.2 / k
  g.stroke(lit)

  // Punctele, grupate pe culoare și transparență.
  const points = new Map<string, Path2D>()
  const zoom = Math.max(0.45, Math.min(1, k * 1.3))
  const shown: Dot[] = []
  for (const d of s.dots) {
    if (!onScreen(d)) continue
    const l = home(d)
    const vis = l ? l.vis : 1
    if (vis < 0.02) continue
    const alpha = vis * (l ? 0.3 + 0.7 * l.open : 1) * dim(d.path)
    if (full(d) > 0.5) shown.push(d)
    const it = v.items.get(d.path)
    if (!it) continue
    const key = shade(it) + ' ' + Math.ceil(alpha * 10)
    let p = points.get(key)
    if (!p) points.set(key, (p = new Path2D()))
    const r = (Math.min(8, 3.4 + Math.sqrt(d.deg) * 0.7) * zoom) / k
    p.moveTo(d.x + r, d.y)
    p.arc(d.x, d.y, r, 0, Math.PI * 2)
  }
  for (const [key, p] of points) {
    const [color, step] = key.split(' ')
    g.globalAlpha = Number(step) / 10
    g.fillStyle = css(color)
    g.fill(p)
    g.strokeStyle = ink_
    g.lineWidth = 1.2 / k
    g.stroke(p)
  }

  screen()
  const room = new Room()
  for (const t of v.taken) room.keep(...t)
  const hits: Hit[] = []
  const done = new Set<string>()
  g.textAlign = 'center'
  g.textBaseline = 'middle'

  const write = (text: string, x: number, y: number, font: string, color: string, halo = 0) => {
    g.font = font
    if (halo) { g.strokeStyle = paper; g.lineWidth = halo; g.strokeText(text, x, y) }
    g.fillStyle = color
    g.fillText(text, x, y)
  }

  const note = (d: Dot, vis: number, faint: number, force: boolean) => {
    const alpha = vis * faint
    const it = v.items.get(d.path)
    if (!it || done.has(d.path)) return
    const x = sx(d.x), y = sy(d.y)
    const name = label(it)
    const chosen = d.path === v.picked || d.path === hot
    if (k >= CARDS) {
      const width = Math.min(236, w - 40)
      const head = wrap(g, `600 14.5px ${HAND}`, name, width - 28, 2)
      const body = it.excerpt ? wrap(g, `400 12.5px ${TEXT}`, it.excerpt, width - 28, 3) : []
      const tags = it.tags.length ? wrap(g, `500 12px ${TEXT}`, it.tags.slice(0, 4).map((t) => '#' + t).join('  '), width - 28, 1) : []
      const height = 18 + head.length * 19 + (body.length ? 6 + body.length * 17 : 0) + (tags.length ? 22 : 0) + 8
      const [x0, y0] = [x - width / 2, y - height / 2]
      if (room.free(x0 - 3, y0 - 3, width + 6, height + 6) || force) {
        const box = shape(`c${width} ${height} ${d.seed % 13}`, () => sheet(width, height, d.seed % 13))
        room.keep(x0, y0, width, height)
        g.save()
        g.translate(x0, y0)
        g.globalAlpha = alpha * 0.8
        g.fillStyle = shadow
        g.translate(3, 4)
        g.fill(box)
        g.translate(-3, -4)
        g.globalAlpha = vis
        g.fillStyle = card
        g.fill(box)
        g.globalAlpha = alpha
        g.fillStyle = css(shade(it))
        g.fillRect(10, 7, width - 20, 6)
        g.strokeStyle = chosen ? link : ink_
        g.lineWidth = chosen ? 2.6 : 1.6
        g.stroke(box)
        g.textAlign = 'left'
        let at = 28
        for (const t of head) { write(t, 14, at, `600 14.5px ${HAND}`, ink_); at += 19 }
        if (body.length) at += 5
        for (const t of body) { write(t, 14, at, `400 12.5px ${TEXT}`, soft); at += 17 }
        if (tags.length) write(tags[0], 14, at + 6, `500 12px ${TEXT}`, link)
        g.restore()
        hits.push({ x: x0, y: y0, w: width, h: height, path: d.path })
        done.add(d.path)
        return
      }
    }
    const size = k >= NAMES ? 13.5 : 12.5
    const font = `600 ${size}px ${HAND}`
    const text = lines(name, 15)
    const rx = Math.max(...text.map((t) => wide(g, font, t))) / 2 + 13
    const ry = text.length > 1 ? 21 : 14
    // Ovalul are burta lată: pentru loc folosim un dreptunghi puțin mai mic.
    if (!room.take(x - rx + 3, y - ry, rx * 2 - 6, ry * 2) && !force) return
    if (force) room.keep(x - rx, y - ry, rx * 2, ry * 2)
    const round = Math.round(rx / 3) * 3
    const pill = shape(`o${round} ${ry} ${d.seed % 17}`, () => oval(0, 0, round + 3, ry + 2, d.seed % 17 + 1))
    g.save()
    g.translate(x, y)
    g.globalAlpha = vis
    g.fillStyle = paper
    g.fill(pill)
    g.globalAlpha = alpha
    g.fillStyle = css(chosen ? '--me' : shade(it))
    g.fill(pill)
    g.strokeStyle = chosen ? link : ink_
    g.lineWidth = chosen ? 2.4 : 1.5
    g.stroke(pill)
    text.forEach((t, i) => write(t, 0, (i - (text.length - 1) / 2) * (size + 2) + 0.5, font, ink_))
    g.restore()
    hits.push({ x: x - rx, y: y - ry, w: rx * 2, h: ry * 2, path: d.path })
    done.add(d.path)
  }

  // Întâi ce e sub deget sau ales, apoi numele ținuturilor, apoi notițele.
  for (const p of [hot, v.picked]) { const d = p ? s.by.get(p) : undefined; if (d && full(d) > 0.3 && onScreen(d)) note(d, 1, 1, true) }

  const big = s.lands.filter((l) => l.on).sort((a, b) => Number(!!a.parent) - Number(!!b.parent) || b.region.size - a.region.size)
  for (const l of big) {
    const r = l.region
    const alpha = l.vis * (1 - smooth(l.open, 0.15, 0.85))
    if (alpha < 0.05) continue
    const R = r.r * k
    const size = Math.round(Math.max(17, Math.min(l.parent ? 26 : 38, R * 0.24)))
    const font = `400 ${size}px ${BRUSH}`
    const name = wrap(g, font, r.name, Math.max(96, R * 1.8), 2)
    const under = R > 40 ? count(r.size) : ''
    const tw = Math.max(...name.map((t) => wide(g, font, t)), under ? wide(g, `500 13px ${HAND}`, under) : 0) + 8
    const th = name.length * size * 1.02 + (under ? 19 : 0)
    const x = sx(r.x), y = sy(r.y)
    for (const off of [0, -0.45, 0.45]) {
      const top = y - th / 2 + off * R
      if (!room.take(x - tw / 2, top, tw, th)) continue
      g.globalAlpha = alpha * (found || kin ? 0.6 : 1)
      name.forEach((t, i) => write(t, x, top + size * (0.52 + i * 1.02), font, ink_, 4))
      if (under) write(under, x, top + th - 8, `500 13px ${HAND}`, soft, 4)
      break
    }
  }
  for (const l of big) {
    const r = l.region
    const alpha = l.vis * smooth(l.open, 0.4, 1)
    if (alpha < 0.05) continue
    const R = r.r * k
    const size = l.parent ? 19 : 25
    const font = `400 ${size}px ${BRUSH}`
    const name = wrap(g, font, r.name, Math.max(110, R * 1.5), 1)[0]
    const tw = wide(g, font, name) + 10
    const x = sx(r.x)
    // Conturul exact deasupra și dedesubtul mijlocului.
    const [a, b] = [sy(r.y - l.reach[30]), sy(r.y + l.reach[10])]
    for (const y of [a + size * 0.9, b - size * 0.8, a - size * 0.7, a + size * 2.4]) {
      if (y < 4 || y > h - 4 || !room.take(x - tw / 2, y - size / 2 - 2, tw, size + 4)) continue
      g.globalAlpha = alpha * 0.95
      write(name, x, y, font, ink_, 5)
      break
    }
  }

  // Ce stă liber nu își pune numele peste un ținut închis.
  for (const l of s.lands) {
    if (l.parent || !l.on || l.open > 0.5) continue
    const R = l.region.r * k * 0.8
    room.keep(sx(l.region.x) - R, sy(l.region.y) - R, R * 2, R * 2)
  }

  const all = !s.root.regions.length
  const order = found ? [...shown].sort((a, b) => Number(found.has(b.path)) - Number(found.has(a.path))) : shown
  let left = 700
  for (const d of order) {
    if (left <= 0) break
    if (!all && !d.city && k < 0.72 && !found?.has(d.path)) continue
    const x = sx(d.x), y = sy(d.y)
    // Ce e deja acoperit nu mai merită măsurat.
    if (x < -130 || x > w + 130 || y < -90 || y > h + 90 || !room.free(x - 8, y - 6, 16, 12)) continue
    left--
    note(d, full(d), dim(d.path), false)
  }
  g.globalAlpha = 1
  // Și punctele fără nume se pot apăsa.
  for (const d of shown) if (!done.has(d.path)) hits.push({ x: sx(d.x) - 10, y: sy(d.y) - 10, w: 20, h: 20, path: d.path })
  return hits
}
