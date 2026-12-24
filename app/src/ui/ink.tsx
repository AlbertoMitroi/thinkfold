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

const HALF = 'M34 16.2A9.4 9.4 0 0 0 15.22 15.62A9.4 9.4 0 0 0 8.82 31.3A9.4 9.4 0 0 0 14.34 47.56A11 11 0 0 0 28.46 56.31L34 54.59', PAGE = 'L55.61 47.89A3.4 3.4 0 0 0 58 44.64V11.57A3.4 3.4 0 0 0 53.59 8.33L34 14.4Z', FOLD = 'M34 14.4V54.59'

/**
 * Simbolul: o foaie îndoită, cu o jumătate de creier și una de pagină. Același desen ca în `icons/thinkfold.svg`; `src/app/icon.svg` e cel mic, fără cută și rânduri.
 * Cuta e făcută din arce tangente și stă la aceeași distanță de îndoitură și de marginea creierului. Culorile sunt fixe: pe bara de seară conturul se pierde în fundal și rămân creierul galben și pagina albă.
 */
export function Emblem({ width }: { width: number }) {
  return <svg width={width} height={(width * 56) / 58} viewBox="3 4 58 56" aria-hidden="true"><Sign /></svg>
}

/** Desenul simbolului, pentru un SVG care îl conține deja. Ocupă de la 4 la 60, pe ambele axe. */
export function Sign() {
  return (
    <>
      <path d={HALF + 'Z'} fill="#f3bd3d" />
      <path d={FOLD + PAGE} fill="#fffefb" />
      <g fill="none" stroke="#14243a" strokeWidth="4" strokeLinecap="round">
        <path d={HALF + PAGE + FOLD} />
        <path d="M26.49 24.8V26A6.2 6.2 0 0 1 17 31.26M23.58 31.26A9 9 0 0 0 19.34 38.89" strokeWidth="3.2" />
        <path d="M39.4 28.42L52.6 24.33M39.4 37.22L47.58 34.68" strokeWidth="2.4" />
      </g>
    </>
  )
}

export function Logo({ size = 34, line = true }: { size?: number; line?: boolean }) {
  return (
    <span className="logo" style={{ fontSize: size }}>
      <Emblem width={size * 1.07} />
      <Under color="var(--sun)" on={line} seed={4} flat>thinkfold</Under>
    </span>
  )
}

/** Text subliniat cu markerul. `flat` e linia aproape dreaptă de sub siglă. */
export function Under({ children, color = 'var(--marker)', seed = 3, on = true, flat = false }: { children: ReactNode; color?: string; seed?: number; on?: boolean; flat?: boolean }) {
  return (
    <span className="under">
      {children}
      {on && (
        <svg viewBox="0 0 300 16" preserveAspectRatio="none" aria-hidden="true">
          <path d={flat ? ink([[4, 8.8], [150, 7.4], [296, 7.8]], seed, .4) : ink([[4, 11], [110, 6], [210, 5], [296, 8]], seed, 1)} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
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
