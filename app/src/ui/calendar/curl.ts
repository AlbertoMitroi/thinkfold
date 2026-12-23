// Foaia trasă de colțul din dreapta jos: unde e îndoitura, ce rămâne pe loc și ce formă are limba ridicată.
// Modelul e un sul: ce trece de linia de îndoire se înfășoară pe un cilindru de rază `r` și vine înapoi pe dos.
export type Pt = [x: number, y: number]

/** Raza colțurilor de jos ale foii. Aceeași ca în `calendar.css`. */
export const ROUND = 30
export function pageShape(w: number, h: number): Pt[] {
  const arc = (cx: number, cy: number, from: number) => Array.from({ length: 7 }, (_, i): Pt => {
    const a = from + (i / 6) * (Math.PI / 2)
    return [cx + ROUND * Math.cos(a), cy + ROUND * Math.sin(a)]
  })
  return [[0, 0], [w, 0], ...arc(w - ROUND, h - ROUND, 0), ...arc(ROUND, h - ROUND, Math.PI / 2)]
}

const dot = (p: Pt, n: Pt) => p[0] * n[0] + p[1] * n[1]
/** Partea unui poligon convex de o parte a dreptei `p·n = c`. */
function half(poly: Pt[], n: Pt, c: number, side: 1 | -1) {
  const out: Pt[] = []
  poly.forEach((a, i) => {
    const b = poly[(i + 1) % poly.length]
    const [da, db] = [side * (dot(a, n) - c), side * (dot(b, n) - c)]
    if (da >= 0) out.push(a)
    if (da * db < 0) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]) }
  })
  return out
}
/** Între ce distanțe de la `o`, pe direcția `n`, taie dreapta un poligon convex. */
function span(poly: Pt[], o: Pt, n: Pt): [number, number] | null {
  let lo = Infinity, hi = -Infinity
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length]
    const e: Pt = [q[0] - p[0], q[1] - p[1]]
    const den = n[0] * e[1] - n[1] * e[0]
    if (Math.abs(den) < 1e-9) return
    const at = ((p[0] - o[0]) * n[1] - (p[1] - o[1]) * n[0]) / den
    if (at < -1e-6 || at > 1 + 1e-6) return
    const v = ((p[0] - o[0]) * e[1] - (p[1] - o[1]) * e[0]) / den
    lo = Math.min(lo, v)
    hi = Math.max(hi, v)
  })
  return hi >= lo ? [lo, hi] : null
}

export interface Peel {
  /** Direcția dinspre deget spre colț. */
  n: Pt
  /** Un punct de pe linia de îndoire. */
  at: Pt
  r: number
  /** Cât s-a tras. */
  length: number
  kept: Pt[]
  lifted: Pt[]
  flap: Pt[]
}
export function peel(w: number, h: number, x: number, y: number): Peel | null {
  const length = Math.hypot(w - x, h - y)
  if (length < 2) return null
  const n: Pt = [(w - x) / length, (h - y) / length]
  const r = Math.min(34, Math.max(4, length / 7))
  // Colțul ajunge exact sub deget după ce trece peste sul.
  const deep = (length + Math.PI * r) / 2
  const at: Pt = [w - deep * n[0], h - deep * n[1]]
  const c = dot(at, n)
  const shape = pageShape(w, h)
  const lifted = half(shape, n, c, 1)
  if (lifted.length < 3) return null
  const u: Pt = [-n[1], n[0]]
  const across = lifted.map((p) => (p[0] - at[0]) * u[0] + (p[1] - at[1]) * u[1])
  const [lo, hi] = [Math.min(...across), Math.max(...across)]
  const crest = Math.PI * r / 2
  const shown = (v: number) => (v <= Math.PI * r ? r * Math.sin(v / r) : Math.PI * r - v)
  const far: Pt[] = [], near: Pt[] = []
  for (let i = 0; i <= 56; i++) {
    const s = lo + (hi - lo) * Math.min(Math.max(i / 56, 1e-4), 1 - 1e-4)
    const o: Pt = [at[0] + s * u[0], at[1] + s * u[1]]
    const hit = span(lifted, o, n)
    if (!hit) continue
    const [a, b] = hit
    const max = b >= crest ? (a <= crest ? r : shown(a)) : shown(b)
    const min = Math.min(shown(a), shown(b))
    far.push([o[0] + max * n[0], o[1] + max * n[1]])
    near.push([o[0] + min * n[0], o[1] + min * n[1]])
  }
  return { n, at, r, length, kept: half(shape, n, c, -1), lifted, flap: [...far, ...near.reverse()] }
}

/** Foaia e prinsă sus, pe perforație: colțul nu poate ajunge mai departe de cât e hârtia. */
export function hold(w: number, h: number, x: number, y: number): Pt {
  const reach = (p: Pt, from: Pt, max: number): Pt => {
    const d = Math.hypot(p[0] - from[0], p[1] - from[1])
    return d <= max ? p : [from[0] + (p[0] - from[0]) * max / d, from[1] + (p[1] - from[1]) * max / d]
  }
  return reach(reach([x, y], [0, 0], Math.hypot(w, h)), [w, 0], h)
}

const poly = (points: Pt[], dx = 0, dy = 0) => `polygon(${points.map(([x, y]) => `${(x + dx).toFixed(1)}px ${(y + dy).toFixed(1)}px`).join(',')})`

export interface Parts { top: HTMLElement; shade: HTMLElement; curl: HTMLElement; flap: HTMLElement }
/** Pune pe pagină o îndoire. Scrie direct în stiluri: la 60 de cadre pe secundă React ar sta în drum. */
export function draw({ top, shade, curl, flap }: Parts, w: number, h: number, x: number, y: number) {
  const p = peel(w, h, x, y)
  if (!p) {
    top.style.clipPath = ''
    shade.style.display = curl.style.display = 'none'
    return
  }
  const [nx, ny] = p.n
  const deg = Math.atan2(nx, -ny) * 180 / Math.PI
  /** Unde cade linia de îndoire pe degradeul unei cutii care începe la `-pad`. */
  const zero = (bw: number, bh: number, padX: number, padY: number) =>
    (p.at[0] + padX - bw / 2) * nx + (p.at[1] + padY - bh / 2) * ny + (Math.abs(bw * nx) + Math.abs(bh * ny)) / 2
  const stops = (from: number, list: [color: string, at: number][]) => `linear-gradient(${deg.toFixed(2)}deg, ${list.map(([c, s]) => `var(${c}) ${(from + s).toFixed(1)}px`).join(', ')})`
  top.style.clipPath = poly(p.kept)
  shade.style.display = curl.style.display = ''
  shade.style.clipPath = poly(p.lifted)
  shade.style.backgroundImage = stops(zero(w, h, 0, 0), [['--curl-cast', 0], ['--curl-cast', p.r * 0.6], ['--curl-none', p.r * 2.6 + 14]])
  // Limba poate trece de marginile foii, deci cutia ei e mai mare cu 30% de fiecare parte.
  const [px, py] = [w * 0.3, h * 0.3]
  flap.style.clipPath = poly(p.flap, px, py)
  flap.style.backgroundImage = stops(zero(w * 1.6, h * 1.6, px, py), [['--curl-tip', -p.length], ['--curl-back', -p.r * 1.8], ['--curl-crease', -p.r * 0.2], ['--curl-shine', p.r * 0.35], ['--curl-side', p.r * 0.75], ['--curl-edge', p.r]])
  curl.style.filter = `drop-shadow(${(-nx * p.r * 0.35).toFixed(1)}px ${(-ny * p.r * 0.35 + 2).toFixed(1)}px ${(p.r * 0.45 + 3).toFixed(1)}px var(--curl-drop))`
}
