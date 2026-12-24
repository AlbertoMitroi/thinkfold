import type { ReactNode } from 'react'
import { ink, oval } from '../ink'
import type { Pt } from '../ink'
import type { SourceId } from './sources'
import { Label } from '../fit'

/** Ilustrațiile istoriei, desenate din cod: linii de marker, hașură și scris de mână mimat. */
const PAGE = '#fffdf6', EDGE = '#efe6d2', BLUE = '#cfe3ff', DEEP = '#9fc2ee', SUN = '#ffe9ab', LEAF = '#d5f2df', DARK = '#27415f'

const dice = (seed: number) => {
  let s = seed * 48271 + 11
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
const n = (v: number) => v.toFixed(1)

function Line({ p, s = 3, w = 2, c = 'var(--ink)' }: { p: Pt[]; s?: number; w?: number; c?: string }) {
  return <path d={ink(p, s, 0.8)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
}
function Poly({ p, f = PAGE, s = 3, w = 2.2 }: { p: Pt[]; f?: string; s?: number; w?: number }) {
  return <path d={ink([...p, p[0]], s, 0.8) + 'Z'} fill={f} stroke="var(--ink)" strokeWidth={w} strokeLinejoin="round" />
}
/** Hașură între două muchii. */
function Shade({ a, b, c, d, k = 9, s = 2, o = 0.5 }: { a: Pt; b: Pt; c: Pt; d: Pt; k?: number; s?: number; o?: number }) {
  const r = dice(s)
  let p = ''
  for (let i = 0; i < k; i++) {
    const t = (i + 0.5) / k
    const [from, to] = [mix(a, b, t), mix(d, c, t)]
    const [x, y] = mix(from, to, r() * 0.12)
    const [u, v] = mix(from, to, 0.6 + r() * 0.38)
    p += `M${n(x)} ${n(y)}L${n(u)} ${n(v)}`
  }
  return <path d={p} fill="none" stroke="var(--ink)" strokeWidth="1.1" strokeLinecap="round" opacity={o} />
}
/** Umbra de sub obiect. */
function Ground({ x, to, y, s = 4 }: { x: number; to: number; y: number; s?: number }) {
  const r = dice(s)
  let p = ''
  for (let i = x; i < to; i += 6) {
    const l = 7 + r() * 9
    p += `M${n(i + r() * 3)} ${n(y + r() * 3)}l${n(-l * 1.5)} ${n(l * 0.7)}`
  }
  return <path d={p} fill="none" stroke="var(--ink)" strokeWidth="1.1" strokeLinecap="round" opacity=".42" />
}
/** Rânduri care par scrise de mână. `tilt` e panta rândului. */
function Scrawl({ x, y, w, rows, gap = 13, s = 5, tilt = 0, c = 'var(--ink)' }: { x: number; y: number; w: number; rows: number; gap?: number; s?: number; tilt?: number; c?: string }) {
  const r = dice(s)
  let p = ''
  for (let i = 0; i < rows; i++) {
    const end = w * (i === rows - 1 ? 0.55 : 0.86 + r() * 0.14)
    let at = 0
    while (at < end - 6) {
      const word = Math.min(10 + r() * 20, end - at)
      p += `M${n(x + at)} ${n(y + i * gap + at * tilt)}`
      for (let k = 0; k < word; k += 6) p += `q${n(1 + r() * 1.5)} ${n(-2 - r() * 3.4)} 3 ${n(3 * tilt)}t3 ${n(3 * tilt)}`
      at += word + 5
    }
  }
  return <path d={p} fill="none" stroke={c} strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" opacity=".78" />
}
const Dot = ({ x, y, r = 6, f }: { x: number; y: number; r?: number; f: string }) => <path d={oval(x, y, r, r, Math.round(x))} fill={f} stroke="var(--ink)" strokeWidth="1.8" />
const T = ({ x, y, z = 16, a = 'middle', children }: { x: number; y: number; z?: number; a?: 'middle' | 'start'; children: ReactNode }) => <Label x={x} y={y} fontSize={z} textAnchor={a}>{children}</Label>
const Sparks = ({ x, y, turn = 0, c = 'var(--sun)' }: { x: number; y: number; turn?: number; c?: string }) => <path transform={`translate(${x} ${y}) rotate(${turn})`} d="M-15 -4L-21 -17M0 -8L1 -23M15 -4L23 -15" fill="none" stroke={c} strokeWidth="3" strokeLinecap="round" />

/** Un paralelipiped văzut din față, puțin de sus: cutii, cărți, pupitre. */
function Box({ x, y, w, h, dx, dy, f = PAGE, top = PAGE, side = EDGE, s = 3 }: { x: number; y: number; w: number; h: number; dx: number; dy: number; f?: string; top?: string; side?: string; s?: number }) {
  return (
    <>
      <Poly p={[[x + w, y], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + w, y + h]]} f={side} s={s} />
      <Shade a={[x + w + 2, y]} b={[x + w + dx, y - dy]} c={[x + w + dx, y + h - dy]} d={[x + w + 2, y + h]} k={Math.max(4, Math.round(dx / 5))} s={s + 1} />
      <Poly p={[[x, y], [x + dx, y - dy], [x + w + dx, y - dy], [x + w, y]]} f={top} s={s + 2} />
      <Poly p={[[x, y], [x + w, y], [x + w, y + h], [x, y + h]]} f={f} s={s + 4} />
    </>
  )
}

/** Carte deschisă; ce e pe pagini vine din afară. */
function Open({ cover = DEEP, mark = true, children }: { cover?: string; mark?: boolean; children: ReactNode }) {
  return (
    <>
      <Ground x={26} to={300} y={186} />
      <path d="M20 40C70 22 126 26 160 46C194 26 250 22 300 40L312 176C262 168 206 174 166 194L154 194C114 174 58 168 8 176Z" fill={cover} stroke="var(--ink)" strokeWidth="2.6" strokeLinejoin="round" />
      {[9, 6, 3].map((k) => <path key={k} d={`M${26 - k * 0.6} ${36 + k}L${18 - k * 0.6} ${164 + k}C70 ${154 + k} 122 ${160 + k} 160 ${180 + k}C198 ${160 + k} 250 ${154 + k} ${302 + k * 0.6} ${164 + k}L${294 + k * 0.6} ${36 + k}`} fill={EDGE} stroke="var(--ink)" strokeWidth="1.2" />)}
      <path d="M160 48C130 26 74 20 28 34L20 162C72 152 124 158 160 178Z" fill={PAGE} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M160 48C190 26 246 20 292 34L300 162C248 152 196 158 160 178Z" fill={PAGE} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" />
      <Shade a={[146, 42]} b={[159, 50]} c={[159, 174]} d={[146, 168]} k={5} o={0.35} /><Shade a={[161, 50]} b={[172, 43]} c={[172, 168]} d={[161, 174]} k={4} o={0.35} s={6} />
      {children}
      {mark && <path d="M156 176C160 190 158 200 152 212L162 206L169 215C172 202 170 190 164 176Z" fill="var(--sun)" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />}
    </>
  )
}

const Leaf = ({ x, y, turn, f = LEAF, z = 1 }: { x: number; y: number; turn: number; f?: string; z?: number }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${z})`}><path d="M0 0C6 -12 20 -14 30 -4C20 6 8 8 0 0Z" fill={f} stroke="var(--ink)" strokeWidth="1.6" strokeLinejoin="round" /><path d="M2 -1L22 -4" stroke="var(--ink)" strokeWidth="1" /></g>
)

const Commonplace = () => (
  <Open>
    <Scrawl x={42} y={56} w={92} rows={8} s={11} tilt={0.06} />
    <path d="M226 142C228 116 224 92 232 62" fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
    <Leaf x={227} y={120} turn={-32} /><Leaf x={226} y={112} turn={208} /><Leaf x={228} y={94} turn={-40} z={0.85} /><Leaf x={227} y={88} turn={214} z={0.85} />
    {[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`translate(232 56) rotate(${a})`} d="M0 0C-7 -7 -5 -16 0 -18C5 -16 7 -7 0 0Z" fill={SUN} stroke="var(--ink)" strokeWidth="1.5" />)}
    <circle cx="232" cy="56" r="3.6" fill="var(--ink)" />
    <Scrawl x={192} y={152} w={76} rows={1} s={4} tilt={-0.04} />
  </Open>
)

/** Indexul lui Locke: litera de început, apoi vocala. */
const Index = () => (
  <>
    <Ground x={40} to={300} y={190} />
    <Box x={34} y={148} w={206} h={36} dx={48} dy={26} f={DEEP} top="#b9d4f5" side={EDGE} s={6} />
    <Line p={[[50, 149], [50, 183]]} /><Line p={[[62, 149], [62, 183]]} />
    <g transform="rotate(-5 170 90)">
      <Poly p={[[74, 18], [262, 18], [262, 158], [74, 158]]} f={PAGE} s={9} />
      {[0, 1].map((col) => ['A', 'B', 'C'].map((letter, row) => {
        const [x, y] = [86 + col * 88, 30 + row * 41]
        return (
          <g key={`${col}${letter}`}>
            <path d={ink([[x, y], [x + 78, y], [x + 78, y + 35], [x, y + 35], [x, y]], 3 + row + col * 3, 0.5) + `M${x + 22} ${y}V${y + 35}M${x + 34} ${y}V${y + 35}` + [1, 2, 3, 4].map((k) => `M${x + 22} ${y + k * 7}H${x + 78}`).join('')} fill="none" stroke="var(--ink)" strokeWidth="1.1" />
            <T x={x + 11} y={y + 24} z={18}>{col ? ['D', 'E', 'F'][row] : letter}</T>
            {[...'aeiou'].map((v, k) => <T key={v} x={x + 28} y={y + 5.6 + k * 7} z={7}>{v}</T>)}
            <Scrawl x={x + 38} y={y + 6 + ((row * 2 + col) % 5) * 7} w={26} rows={1} s={row + col + 2} />
          </g>
        )
      }))}
    </g>
  </>
)

const SlipBox = () => (
  <>
    <Ground x={36} to={236} y={192} />
    <Poly p={[[34, 104], [118, 40], [256, 40], [176, 104]]} f={EDGE} s={4} />
    {Array.from({ length: 9 }, (_, i) => {
      const [x, y] = [112 - i * 9, 42 + i * 6.9]
      return <g key={i}><Poly p={[[x, y - 24 - (i % 3) * 3], [x + 134, y - 24 - (i % 3) * 3], [x + 134, y + 34], [x, y + 34]]} f={i % 4 === 1 ? SUN : i % 4 === 3 ? BLUE : PAGE} s={i + 2} w={1.8} /><Scrawl x={x + 10} y={y - 14 - (i % 3) * 3} w={58} rows={1} s={i + 3} /></g>
    })}
    <Poly p={[[176, 104], [256, 40], [256, 118], [176, 190]]} f={EDGE} s={7} /><Shade a={[178, 106]} b={[255, 44]} c={[255, 116]} d={[178, 188]} k={15} s={5} />
    <Poly p={[[34, 104], [176, 104], [176, 190], [34, 190]]} f={BLUE} s={5} />
    <Poly p={[[74, 126], [138, 126], [138, 152], [74, 152]]} s={2} w={1.8} /><T x={106} y={145} z={15}>1 – 9</T>
    <path d="M90 166C92 178 120 178 122 166" fill="none" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
    <g transform="rotate(9 262 172)"><Poly p={[[206, 138], [316, 138], [316, 206], [206, 206]]} s={12} /><T x={216} y={156} z={14} a="start">9/8a</T><Scrawl x={216} y={172} w={88} rows={3} gap={12} s={8} /></g>
  </>
)

/** Biroul lui Bush: două ecrane înclinate, o tastatură și manete. */
const Memex = () => (
  <>
    <Ground x={26} to={330} y={196} />
    <Box x={30} y={124} w={82} h={74} dx={16} dy={10} s={4} /><Box x={214} y={124} w={82} h={74} dx={22} dy={14} s={8} />
    {[36, 220].map((x) => [130, 163].map((y) => <g key={`${x}${y}`}><Poly p={[[x, y], [x + 70, y], [x + 70, y + 28], [x, y + 28]]} s={y - x} w={1.6} /><path d={`M${x + 26} ${y + 13}c2 7 16 7 18 0`} fill="none" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" /></g>))}
    <Shade a={[130, 130]} b={[212, 130]} c={[212, 158]} d={[130, 158]} k={13} o={0.35} />
    <Poly p={[[16, 112], [62, 78], [340, 78], [304, 112]]} f={BLUE} s={6} /><Poly p={[[16, 112], [304, 112], [304, 124], [16, 124]]} f={DEEP} s={3} /><Poly p={[[304, 112], [340, 78], [340, 90], [304, 124]]} f={EDGE} s={5} />
    {[[82, 3], [184, 7]].map(([x, s]) => <g key={x}><Poly p={[[x, 88], [x + 12, 16], [x + 102, 16], [x + 92, 88]]} f={DARK} s={s} /><Poly p={[[x + 9, 81], [x + 19, 23], [x + 94, 23], [x + 85, 81]]} s={s + 1} w={1.6} /></g>)}
    <Scrawl x={108} y={38} w={62} rows={4} gap={11} s={3} />
    <path d={ink([[222, 66], [240, 40], [262, 58], [254, 34]], 4, 0.6)} fill="none" stroke="var(--link)" strokeWidth="2" />
    {[[222, 66, SUN], [240, 40, BLUE], [262, 58, LEAF], [254, 34, SUN]].map(([x, y, f]) => <Dot key={`${x}`} x={x as number} y={y as number} r={4.5} f={f as string} />)}
    <Poly p={[[116, 104], [126, 93], [232, 93], [226, 104]]} s={2} w={1.6} /><path d="M126 101h96M130 97h92" stroke="var(--ink)" strokeWidth="2.4" strokeDasharray="4 3.4" />
    <path d="M296 104l8 -20M310 98l8 -20" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" /><circle cx="305" cy="82" r="4" fill="#f0705a" stroke="var(--ink)" strokeWidth="1.6" /><circle cx="319" cy="76" r="4" fill="var(--sun)" stroke="var(--ink)" strokeWidth="1.6" />
  </>
)

/** Un pupitru cu ecran rotund, ca la calculatoarele din jurul anului 1960. */
const Console = () => (
  <>
    <Ground x={56} to={282} y={194} />
    <Box x={78} y={36} w={150} h={112} dx={36} dy={22} f={BLUE} top="#e6f1ff" s={5} />
    <path d={oval(153, 90, 50, 46, 5)} fill={PAGE} stroke="var(--ink)" strokeWidth="2.2" /><path d={oval(153, 90, 41, 37, 8)} fill={DARK} stroke="var(--ink)" strokeWidth="2" />
    <path d="M126 100C134 70 142 70 150 92S168 112 180 78" fill="none" stroke="#bfe9ff" strokeWidth="2.4" strokeLinecap="round" /><circle cx="180" cy="78" r="4" fill="var(--sun)" />
    {[96, 211].map((x) => [54, 68].map((y) => <circle key={`${x}${y}`} cx={x} cy={y} r="3.4" fill={y > 60 ? '#fff' : 'var(--sun)'} stroke="var(--ink)" strokeWidth="1.5" />))}
    <Poly p={[[54, 186], [78, 148], [236, 148], [258, 186]]} s={7} /><Poly p={[[54, 186], [258, 186], [258, 196], [54, 196]]} f={EDGE} s={2} />
    <path d="M86 157H230M80 166H236M74 175H242" stroke="var(--ink)" strokeWidth="5.4" strokeDasharray="9 4.6" />
    <path d="M182 82L222 128C240 150 262 128 274 150" fill="none" stroke="var(--ink)" strokeWidth="1.8" /><path d="M181 80L206 109" stroke="var(--ink)" strokeWidth="7" strokeLinecap="round" /><path d="M183 82L205 108" stroke="var(--sun)" strokeWidth="3.4" strokeLinecap="round" />
  </>
)

/** Mouse-ul de lemn: un bloc, un buton roșu, două roți. */
const Mouse = () => (
  <>
    <Ground x={66} to={240} y={164} />
    <path d="M214 74C250 40 236 18 272 18S300 44 316 30" fill="none" stroke="var(--ink)" strokeWidth="5.6" strokeLinecap="round" /><path d="M214 74C250 40 236 18 272 18S300 44 316 30" fill="none" stroke={DEEP} strokeWidth="2" strokeLinecap="round" />
    <path d={oval(104, 158, 17, 12, 4)} fill={DARK} stroke="var(--ink)" strokeWidth="2" /><path d={oval(222, 132, 11, 15, 6)} fill={DARK} stroke="var(--ink)" strokeWidth="2" />
    <Box x={62} y={96} w={120} h={58} dx={58} dy={34} f="#f0d3a4" top="#f8e3bf" side="#dcb67f" s={6} />
    <path d="M70 110C96 104 140 116 176 108M70 126C104 118 136 134 176 124M70 142C100 136 146 148 176 140M96 88C124 80 160 84 196 74M120 74C150 68 176 72 214 68" fill="none" stroke="#a97b3f" strokeWidth="1.3" strokeLinecap="round" />
    <path d="M176 70v11c0 7 22 7 22 0v-11Z" fill="#f0705a" stroke="var(--ink)" strokeWidth="2" /><path d={oval(187, 70, 11, 5, 3)} fill="#f58d7a" stroke="var(--ink)" strokeWidth="1.8" />
  </>
)

const Extended = () => (
  <>
    <Open cover={SUN} mark={false}>
      <Scrawl x={42} y={56} w={92} rows={4} s={21} tilt={0.06} /><Scrawl x={40} y={116} w={92} rows={3} s={9} tilt={0.08} />
      <path d={ink([[230, 92], [196, 62]], 2) + ink([[230, 92], [270, 60]], 3) + ink([[230, 92], [196, 130]], 4) + ink([[230, 92], [272, 124]], 5)} fill="none" stroke="var(--ink)" strokeWidth="1.8" />
      {[[196, 62, 18, 10, LEAF], [270, 60, 17, 10, SUN], [196, 130, 18, 10, BLUE], [272, 124, 17, 10, LEAF], [230, 92, 23, 14, DEEP]].map(([x, y, a, b, f], i) => <path key={i} d={oval(x as number, y as number, a as number, b as number, i + 3)} fill={f as string} stroke="var(--ink)" strokeWidth="1.9" />)}
    </Open>
    <g transform="rotate(24 300 130)"><path d="M294 62h13v92l-6.500 17l-6.500 -17Z" fill="var(--marker)" stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" /><path d="M294 76h13M294 152h13M307 82h5v34" fill="none" stroke="var(--ink)" strokeWidth="1.8" /></g>
  </>
)

const Offload = () => (
  <>
    <Ground x={44} to={262} y={186} />
    <g transform="rotate(-13 100 130)"><Poly p={[[34, 82], [156, 82], [156, 176], [34, 176]]} f={BLUE} s={5} /><Scrawl x={48} y={104} w={92} rows={4} s={4} /></g>
    <g transform="rotate(10 236 128)"><Poly p={[[176, 76], [294, 76], [294, 170], [176, 170]]} f={LEAF} s={7} /><Scrawl x={226} y={98} w={58} rows={4} s={13} /></g>
    <g transform="rotate(-3 166 104)">
      <Poly p={[[102, 34], [230, 34], [230, 174], [102, 174]]} f={SUN} s={9} />
      <path d="M150 128C150 112 134 106 134 86C134 68 148 56 166 56S198 68 198 86C198 106 182 112 182 128Z" fill={PAGE} stroke="var(--ink)" strokeWidth="2.4" strokeLinejoin="round" /><path d="M151 136H181M153 144H179M160 152H172M158 126L154 94L166 102L178 94L174 126" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M126 60L118 54M120 88H110M206 60L214 54M212 88H222" stroke="var(--ink)" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  </>
)

const Checklist = () => (
  <>
    <Ground x={76} to={232} y={196} />
    <g transform="rotate(6 160 110)">
      <Poly p={[[92, 34], [236, 34], [236, 200], [92, 200]]} f={EDGE} s={3} /><Poly p={[[86, 28], [230, 28], [230, 194], [86, 194]]} s={8} />
      {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${98 + i * 15} 36C${91 + i * 15} 32 ${92 + i * 15} 14 ${99 + i * 15} 15S${104 + i * 15} 30 ${101 + i * 15} 34`} fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />)}
      {[58, 86, 114, 142, 170].map((y, i) => <g key={y}><Poly p={[[102, y - 8], [118, y - 8], [118, y + 8], [102, y + 8]]} f={i < 3 ? LEAF : '#fff'} s={i + 2} w={1.9} />{i < 3 && <path d={`M105 ${y}l5 6l11 -15`} fill="none" stroke="var(--ink)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />}<Scrawl x={130} y={y + 3} w={84 - i * 6} rows={1} s={i + 30} /></g>)}
    </g>
  </>
)

const Stack = () => (
  <>
    <Ground x={36} to={286} y={196} />
    <path d="M252 176C258 130 250 96 268 52" fill="none" stroke="var(--ink)" strokeWidth="2.2" strokeLinecap="round" />
    <Leaf x={256} y={130} turn={-20} z={1.25} /><Leaf x={256} y={118} turn={206} z={1.1} /><Leaf x={256} y={98} turn={-30} z={1.2} /><Leaf x={259} y={84} turn={212} z={1.05} /><Leaf x={266} y={58} turn={-70} z={1.15} />
    {([['Express', 40, 158, 178, '#e6dcfb'], ['Distill', 52, 122, 160, LEAF], ['Organize', 38, 86, 176, SUN], ['Capture', 54, 50, 152, BLUE]] as const).map(([t, x, y, w, f], i) => <g key={t}><Box x={x} y={y} w={w} h={36} dx={28} dy={18} f={f} top={f} s={i + 3} /><Line p={[[x + 12, y + 1], [x + 12, y + 35]]} w={1.5} /><Line p={[[x + w - 12, y + 1], [x + w - 12, y + 35]]} w={1.5} /><T x={x + w / 2} y={y + 25} z={20}>{t}</T></g>)}
  </>
)

const Laptop = () => (
  <>
    <Ground x={26} to={300} y={190} />
    <Poly p={[[62, 28], [234, 28], [234, 150], [62, 150]]} f={DARK} s={4} /><Poly p={[[71, 37], [225, 37], [225, 141], [71, 141]]} s={6} w={1.8} />
    <path d={ink([[148, 88], [102, 62]], 2) + ink([[148, 88], [98, 116]], 3) + ink([[148, 88], [198, 60]], 4) + ink([[148, 88], [200, 116]], 5) + ink([[198, 60], [200, 116]], 6)} fill="none" stroke="var(--ink)" strokeWidth="1.8" />
    {[[102, 62, BLUE], [98, 116, LEAF], [198, 60, LEAF], [200, 116, BLUE]].map(([x, y, f], i) => <g key={i}><Poly p={[[+x - 18, +y - 12], [+x + 18, +y - 12], [+x + 18, +y + 12], [+x - 18, +y + 12]]} f={f as string} s={i + 2} w={1.7} /><path d={`M${+x - 11} ${+y - 4}h22M${+x - 11} ${+y + 3}h14`} stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" /></g>)}
    <path d="M148 64C150 82 154 86 172 88C154 90 150 94 148 112C146 94 142 90 124 88C142 86 146 82 148 64Z" fill="var(--sun)" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
    <Poly p={[[62, 151], [234, 151], [262, 180], [34, 180]]} f={BLUE} s={5} /><Poly p={[[34, 180], [262, 180], [256, 188], [40, 188]]} f={DEEP} s={3} /><path d="M72 158H226M64 166H234" stroke="var(--ink)" strokeWidth="4" strokeDasharray="9 4" opacity=".8" />
    <path d="M308 152c18 -4 18 24 -2 22" fill="none" stroke="var(--ink)" strokeWidth="5" /><path d="M308 152c18 -4 18 24 -2 22" fill="none" stroke={PAGE} strokeWidth="1.6" /><path d="M272 142H310L307 188H275Z" fill={PAGE} stroke="var(--ink)" strokeWidth="2.2" strokeLinejoin="round" /><path d={oval(291, 142, 19, 5, 4)} fill="#c99a6b" stroke="var(--ink)" strokeWidth="2" />
    <path d="M284 130C278 120 290 116 284 104M298 130C292 120 304 116 298 104" fill="none" stroke="var(--ink)" strokeWidth="1.8" strokeLinecap="round" />
  </>
)

/** Doar pentru antet. */
const Slips = () => (
  <>
    <Ground x={50} to={286} y={176} />
    <g transform="rotate(9 160 110)"><Poly p={[[58, 60], [276, 60], [276, 172], [58, 172]]} f={BLUE} s={3} /></g>
    <g transform="rotate(3 160 110)"><Poly p={[[52, 58], [270, 58], [270, 170], [52, 170]]} f={EDGE} s={5} /></g>
    <g transform="rotate(-5 160 110)"><Poly p={[[46, 54], [266, 54], [266, 168], [46, 168]]} s={8} /><T x={62} y={82} z={21} a="start">9/8</T><Line p={[[60, 92], [252, 92]]} w={1.6} c="#e0634f" /><Scrawl x={62} y={110} w={184} rows={4} gap={14} s={17} /></g>
  </>
)
const Net = () => (
  <>
    <path d={ink([[166, 104], [72, 34]], 2) + ink([[166, 104], [50, 120]], 3) + ink([[166, 104], [84, 188]], 4) + ink([[166, 104], [178, 176]], 5) + ink([[166, 104], [284, 66]], 6) + ink([[166, 104], [276, 164]], 7) + ink([[166, 104], [206, 30], [236, 14]], 8) + ink([[284, 66], [276, 164]], 9) + ink([[84, 188], [178, 176]], 10)} fill="none" stroke="var(--ink)" strokeWidth="2.2" />
    {[[72, 34, 30, 20, PAGE], [50, 120, 22, 14, BLUE], [84, 188, 34, 20, PAGE], [284, 66, 28, 18, LEAF], [276, 164, 34, 20, PAGE], [166, 104, 48, 32, SUN]].map(([x, y, a, b, f], i) => <g key={i}><Poly p={[[+x - +a, +y - +b], [+x + +a, +y - +b], [+x + +a, +y + +b], [+x - +a, +y + +b]]} f={f as string} s={i + 2} w={2.4} /><path d={`M${+x - +a * 0.6} ${+y - 6}h${+a * 1.2}M${+x - +a * 0.6} ${+y + 2}h${+a * 1.2}M${+x - +a * 0.6} ${+y + 10}h${+a * 0.7}`} stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" /></g>)}
    <Dot x={206} y={30} f="var(--sun)" /><Dot x={236} y={14} f="var(--blue)" /><Dot x={178} y={176} f="var(--sun)" /><Dot x={281} y={116} f="var(--sun)" /><Dot x={108} y={112} f="var(--blue)" />
  </>
)

type Art = SourceId | 'slips' | 'net'
const DRAWN: Partial<Record<Art, () => ReactNode>> = { moss: Commonplace, locke: Index, luhmann: SlipBox, bush: Memex, licklider: Console, engelbart: Mouse, clark: Extended, risko: Offload, allen: Checklist, forte: Stack, karpathy: Laptop, slips: Slips, net: Net }

/** `spark` pune liniuțele de deasupra: x, y, rotire și, dacă e cazul, culoarea. */
export function Art({ of, spark }: { of: Art; spark?: [number, number, number, string?] }) {
  const Draw = DRAWN[of]
  return Draw ? <svg className="art" viewBox={of === 'bush' ? '0 0 350 220' : of === 'engelbart' ? '0 0 330 180' : '0 0 330 220'} aria-hidden="true"><Draw />{spark && <Sparks x={spark[0]} y={spark[1]} turn={spark[2]} c={spark[3]} />}</svg> : null
}
