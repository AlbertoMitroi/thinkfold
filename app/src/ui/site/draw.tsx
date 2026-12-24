import type { ReactNode } from 'react'
import { Label } from '../fit'
import { type Pt, ink, oval } from '../ink'

/** Piesele din care sunt făcute desenele paginilor publice. */
export const HUE = { blue: '#cfe3ff', green: '#d5f2df', yellow: '#ffe9ab', violet: '#e6dcfb', red: '#fbd5cd', white: '#fffef9' }

export function Box({ x, y, w, h, fill, text, seed, size, turn }: { x: number; y: number; w: number; h: number; fill: string; text?: string; seed: number; size?: number; turn?: number }) {
  const body = (
    <>
      <path d={ink([[x, y], [x + w, y + 2], [x + w - 2, y + h], [x + 1, y + h - 1], [x, y]] as Pt[], seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      {text && <Label x={x + w / 2} y={y + h / 2 + 6} textAnchor="middle" fontSize={size} max={w - 10}>{text}</Label>}
    </>
  )
  return turn ? <g transform={`rotate(${turn} ${x + w / 2} ${y + h / 2})`}>{body}</g> : body
}
export const Arrow = ({ d, tip = '' }: { d: string; tip?: string }) => <path d={d + tip} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
export const Line = ({ p, seed = 2, color = 'var(--ink)', width = 2.2 }: { p: Pt[]; seed?: number; color?: string; width?: number }) => <path d={ink(p, seed)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
export function Bubble({ x, y, rx, ry, fill, text, seed, size = 18 }: { x: number; y: number; rx: number; ry: number; fill: string; text: string; seed: number; size?: number }) {
  return <g><path d={oval(x, y, rx, ry, seed)} fill={fill} stroke="var(--ink)" strokeWidth="2.2" /><Label x={x} y={y + size / 3} textAnchor="middle" fontSize={size} max={rx * 1.7}>{text}</Label></g>
}
/** O foaie cu rânduri scrise. */
export function Sheet({ x, y, w, h, lines, seed, turn = 0, title }: { x: number; y: number; w: number; h: number; lines: number[]; seed: number; turn?: number; title?: string }) {
  const top = title ? 44 : 24
  return (
    <g transform={`rotate(${turn} ${x + w / 2} ${y + h / 2})`}>
      <path d={ink([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], seed)} fill={HUE.white} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" />
      {title && <Label x={x + 14} y={y + 28} fontSize="18" max={w - 24}>{title}</Label>}
      {lines.map((k, i) => <Line key={i} p={[[x + 14, y + top + i * 17], [x + 14 + (w - 28) * k, y + top + i * 17]]} seed={i + seed} color="#8fa4bb" width={2.6} />)}
    </g>
  )
}
export const Art = ({ children, box = '0 0 400 260' }: { children: ReactNode; box?: string }) => <svg className="art drawn" viewBox={box} aria-hidden="true">{children}</svg>
