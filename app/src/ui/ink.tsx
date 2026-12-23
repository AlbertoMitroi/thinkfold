import type { ReactNode } from 'react'

/** Linii desenate de mână. Tremuratul e calculat din `seed`, deci arată la fel pe server și în browser. */
export type Pt = [number, number]

export function ink(points: Pt[], seed = 7, wobble = 1.1): string {
  let s = seed * 7919 + 13
  const j = (k: number) => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * k
  const f = (n: number) => n.toFixed(1)
  let d = `M${points[0].map(f)}`
  for (let i = 1; i < points.length; i++) {
    const [a, b] = points[i - 1]
    const [x, y] = points[i]
    const n = Math.max(1, Math.round(Math.hypot(x - a, y - b) / 45))
    for (let k = 1; k <= n; k++) {
      const m = (k - 0.5) / n
      const e = k / n
      const w = k === n ? 0 : wobble
      d += `Q${f(a + (x - a) * m + j(wobble * 1.6))},${f(b + (y - b) * m + j(wobble * 1.6))} ${f(a + (x - a) * e + j(w))},${f(b + (y - b) * e + j(w))}`
    }
  }
  return d
}

const N: Pt = [505, 22], A: Pt = [14, 128], F: Pt = [182, 178], K: Pt = [206, 292], G: Pt = [252, 206], D: Pt = [404, 300]
const fill = (...p: Pt[]) => `M${p.join('L')}Z`

export function Plane({ width, weight = 6 }: { width: number; weight?: number }) {
  const small = weight > 10
  return (
    <svg width={width} height={(width * 310) / 520} viewBox="0 0 520 310" aria-hidden="true" overflow="visible">
      <path d={fill(N, F, K, G)} fill="#6fb9d8" />
      <path d={fill(N, A, F)} fill="#f3fbfe" />
      <path d={fill(N, G, D)} fill="#e6f6fd" />
      <g fill="none" stroke="var(--ink)" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
        <path d={ink([N, A, F, N], 3)} />
        <path d={ink([F, K, G], 5)} />
        <path d={ink([N, G, D, N], 8)} />
        {!small && <path d={ink([K, G], 2)} />}
      </g>
    </svg>
  )
}

export function Logo({ size = 34, line = true }: { size?: number; line?: boolean }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <Plane width={size * 1.25} weight={24} />
      <Under color="var(--sun)" on={line} seed={4}>thinkfold</Under>
    </span>
  )
}

/** Text subliniat cu markerul. */
export function Under({ children, color = 'var(--marker)', seed = 3, on = true }: { children: ReactNode; color?: string; seed?: number; on?: boolean }) {
  return (
    <span className="under">
      {children}
      {on && (
        <svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
          <path d={ink([[4, 11], [110, 6], [210, 5], [296, 8]], seed, 1)} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
      )}
    </span>
  )
}

/** Cele trei liniuțe care dau viață unui titlu. */
export function Rays({ color = 'var(--sun)', turn = 0, size = 30 }: { color?: string; turn?: number; size?: number }) {
  return (
    <svg className="rays" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ transform: `rotate(${turn}deg)` }}>
      <path d="M8 24L13 6M17 27L30 14M20 34L37 30" fill="none" stroke={color} strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
}

export function oval(cx: number, cy: number, rx: number, ry: number, seed: number) {
  let s = seed * 104729 + 7
  const j = () => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * 0.055
  const p = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 - 2.2
    const k = 1 + j()
    return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k] as Pt
  })
  p[12] = [p[0][0] + 2, p[0][1] - 1.5]
  let d = `M${p[0].map((n) => n.toFixed(1))}`
  for (let i = 0; i < 12; i++) {
    const [a, b, c, e] = [p[i ? i - 1 : 11], p[i], p[i + 1], p[i > 10 ? 1 : i + 2]]
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map((n) => n.toFixed(1))}`
  }
  return d
}

/** Marginea ruptă a unei foi, pe lățimea paginii. */
export function Torn({ seed = 1, flip = false }: { seed?: number; flip?: boolean }) {
  let s = seed * 7331 + 5
  const j = (k: number) => ((s = (s * 16807) % 2147483647) / 2147483647 - 0.5) * k
  let y = 22
  let d = 'M0 60L0 22'
  for (let x = 8; x <= 1600; x += 8) {
    y = Math.max(8, Math.min(38, y + j(9)))
    d += `L${x} ${(y + j(4)).toFixed(1)}`
  }
  return (
    <svg className={flip ? 'torn flip' : 'torn'} viewBox="0 0 1600 58" preserveAspectRatio="none" aria-hidden="true">
      <path d={d + 'L1600 60Z'} fill="#e4dccb" transform="translate(0 -5)" />
      <path d={d + 'L1600 60Z'} fill="var(--paper)" />
    </svg>
  )
}
