// Cele două planșe din exemple, cu textul în limba paginii. Aceleași desene ca în `tests/sample.mjs`.
import { t } from '../src/core/lang'
import { fit } from '../src/ui/fit'

const INK = '#14243a', BLUE = '#1450b8', RED = '#cc2222', GREEN = '#0f7a3a', SOFT = '#4b6470'
let n = 0
type Pt = [number, number]
type El = Record<string, any>
const el = (type: string, x: number, y: number, width: number, height: number, more: El = {}): El => ({
  id: 'e' + ++n, type, x, y, width, height, angle: 0, strokeColor: INK, backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid',
  roughness: 1, opacity: 100, seed: n * 7919, version: 1, versionNonce: n, isDeleted: false, groupIds: [], frameId: null, index: null, roundness: null, boundElements: [], updated: 1, link: null, locked: false, ...more,
})
const line = (pts: Pt[], strokeColor: string, more: El = {}) => {
  const [x, y] = pts[0]
  const points = pts.map((p) => [p[0] - x, p[1] - y])
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  return el('line', x, y, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), { points, strokeColor, roundness: { type: 2 }, ...more })
}
// O traducere mai lungă decât engleza primește litere mai mici, ca în desenele de pe site.
const text = (t: string, x: number, y: number, strokeColor: string, size = 24, more: El = {}, fontSize = fit(t, size).fontSize ?? size) => el('text', x, y, t.length * fontSize * 0.52, fontSize * 1.25, { text: t, originalText: t, fontSize, fontFamily: 5, textAlign: 'left', verticalAlign: 'top', containerId: null, autoResize: true, lineHeight: 1.25, strokeColor, ...more })
const box = (t: string, x: number, y: number, w: number, h: number, backgroundColor: string) => {
  const b = el('rectangle', x, y, w, h, { backgroundColor, roundness: { type: 3 } })
  const l = text(t, x + w / 2 - t.length * 5.6, y + h / 2 - 14, INK, 22, { containerId: b.id, textAlign: 'center', verticalAlign: 'middle' })
  b.boundElements = [{ type: 'text', id: l.id }]
  return [b, l]
}
const board = (elements: El[]) => JSON.stringify({ type: 'excalidraw', version: 2, source: 'thinkfold', elements, appState: { viewBackgroundColor: '#fffdf9' }, files: {} }, null, 2)
const fall = (x0: number, y0: number, w: number, h: number, k: number) => Array.from({ length: 9 }, (_, i): Pt => [x0 + (w * i) / 8, y0 + h * (1 - Math.exp((-k * i) / 8))])

export const curve = () => board([
  line([[60, 20], [60, 330], [760, 330]], INK, { roundness: null }),
  line(fall(64, 60, 660, 215, 5), RED, { strokeWidth: 4 }),
  line(fall(200, 60, 200, 110, 1.4), GREEN, { strokeWidth: 4 }),
  line(fall(400, 60, 330, 80, 1.2), GREEN, { strokeWidth: 4 }),
  line([[200, 60], [200, 222]], GREEN, { strokeStyle: 'dotted' }),
  line([[400, 60], [400, 142]], GREEN, { strokeStyle: 'dotted' }),
  text(t('cât ții minte', 'what you keep'), 74, 6, SOFT, 20), text(t('repetiție', 'review'), 250, 10, BLUE, 26), text(t('cu repetiție', 'with reviews'), 540, 62, GREEN, 26), text(t('fără repetiție', 'without reviews'), 510, 286, RED, 26), text(t('timp', 'time'), 712, 340, SOFT, 20),
])
export const trip = () => board([
  ...box(t('Tokyo', 'Tokyo'), 0, 40, 150, 80, '#ffe9ab'), ...box(t('Kyoto', 'Kyoto'), 260, 0, 150, 80, '#d5f2df'), ...box(t('Osaka', 'Osaka'), 520, 60, 150, 80, '#cfe3ff'),
  el('arrow', 160, 74, 90, 26, { points: [[0, 0], [90, -26]], endArrowhead: 'arrow', startArrowhead: null, startBinding: null, endBinding: null, elbowed: false, roundness: { type: 2 } }),
  el('arrow', 420, 46, 90, 40, { points: [[0, 0], [90, 40]], endArrowhead: 'arrow', startArrowhead: null, startBinding: null, endBinding: null, elbowed: false, roundness: { type: 2 } }),
  text(`[[${t('Drum prin Japonia', 'Trip through Japan')}]]`, 210, 150, BLUE, 22),
])
