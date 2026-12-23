// Un folder de notițe de probă: node tests/sample.mjs <folder>
import { mkdirSync, utimesSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const INK = '#14243a', BLUE = '#1450b8', RED = '#cc2222', GREEN = '#0f7a3a', SOFT = '#4b6470'
let n = 0
const el = (type, x, y, width, height, more = {}) => ({
  id: 'e' + ++n, type, x, y, width, height, angle: 0, strokeColor: INK, backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid',
  roughness: 1, opacity: 100, seed: n * 7919, version: 1, versionNonce: n, isDeleted: false, groupIds: [], frameId: null, index: null, roundness: null, boundElements: [], updated: 1, link: null, locked: false, ...more,
})
const line = (pts, strokeColor, more = {}) => {
  const [x, y] = pts[0]
  const points = pts.map((p) => [p[0] - x, p[1] - y])
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1])
  return el('line', x, y, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), { points, strokeColor, roundness: { type: 2 }, ...more })
}
const text = (t, x, y, strokeColor, fontSize = 24, more = {}) => el('text', x, y, t.length * fontSize * 0.52, fontSize * 1.25, { text: t, originalText: t, fontSize, fontFamily: 5, textAlign: 'left', verticalAlign: 'top', containerId: null, autoResize: true, lineHeight: 1.25, strokeColor, ...more })
const box = (t, x, y, w, h, backgroundColor) => {
  const b = el('rectangle', x, y, w, h, { backgroundColor, roundness: { type: 3 } })
  const l = text(t, x + w / 2 - t.length * 5.6, y + h / 2 - 14, INK, 22, { containerId: b.id, textAlign: 'center', verticalAlign: 'middle' })
  b.boundElements = [{ type: 'text', id: l.id }]
  return [b, l]
}
const board = (elements) => JSON.stringify({ type: 'excalidraw', version: 2, source: 'thinkfold', elements, appState: { viewBackgroundColor: '#fffdf9' }, files: {} }, null, 2)
const fall = (x0, y0, w, h, k) => Array.from({ length: 9 }, (_, i) => [x0 + (w * i) / 8, y0 + h * (1 - Math.exp((-k * i) / 8))])

const curve = board([
  line([[60, 20], [60, 330], [760, 330]], INK, { roundness: null }),
  line(fall(64, 60, 660, 215, 5), RED, { strokeWidth: 4 }),
  line(fall(200, 60, 200, 110, 1.4), GREEN, { strokeWidth: 4 }),
  line(fall(400, 60, 330, 80, 1.2), GREEN, { strokeWidth: 4 }),
  line([[200, 60], [200, 222]], GREEN, { strokeStyle: 'dotted' }),
  line([[400, 60], [400, 142]], GREEN, { strokeStyle: 'dotted' }),
  text('cât ții minte', 74, 6, SOFT, 20), text('repetiție', 250, 10, BLUE, 26), text('cu recapitulare', 540, 62, GREEN, 26), text('fără recapitulare', 510, 286, RED, 26), text('timp', 712, 340, SOFT, 20),
])
const trip = board([
  ...box('Tokyo', 0, 40, 150, 80, '#ffe9ab'), ...box('Kyoto', 260, 0, 150, 80, '#d5f2df'), ...box('Osaka', 520, 60, 150, 80, '#cfe3ff'),
  el('arrow', 160, 74, 90, 26, { points: [[0, 0], [90, -26]], endArrowhead: 'arrow', startArrowhead: null, startBinding: null, endBinding: null, elbowed: false, roundness: { type: 2 } }),
  el('arrow', 420, 46, 90, 40, { points: [[0, 0], [90, 40]], endArrowhead: 'arrow', startArrowhead: null, startBinding: null, endBinding: null, elbowed: false, roundness: { type: 2 } }),
  text('[[Drum prin Japonia]]', 210, 150, BLUE, 22),
])

const FILES = {
  'Planșe/Curba uitării.excalidraw': curve,
  'Planșe/Traseu Japonia.excalidraw': trip,
  'Notițe/Somn.md': 'Noaptea, creierul așază ce a învățat ziua. Vezi [[De ce uităm]] și [[Atenție]].\n',
  'Notițe/Atenție.md': 'Ce nu ai observat nu ai ce să ții minte. Un singur lucru odată.\n',
  'Notițe/Repetiție.md': 'Revii la o idee exact când începi să o uiți. La fel înveți și [[Acorduri la chitară]].\n',
  'Notițe/Acorduri la chitară.md': '- [ ] Trecerea de la Sol la Do, cinci minute\n- [x] Mi minor\n\nMerge doar cu [[Repetiție|repetiție zilnică]].\n',
  'Notițe/Pâine cu maia.md': 'Aluatul stă peste noapte la rece, apoi intră în cuptorul încins.\n\n1. Hrănește maiaua\n2. Amestecă\n3. Lasă peste noapte\n',
  'Notițe/Drum prin Japonia.md': 'Primăvara, cu trenul, dintr-un oraș în altul.\n\n![[Traseu Japonia.excalidraw]]\n\n- [ ] Întreabă de abonamentul de tren\n',
  'Notițe/Weekend la munte.md': 'Mergem cu trenul. Vezi [[Ce luăm în rucsac]].\n\n- [ ] Rezervă cabana\n- [ ] Verifică vremea\n',
  'Notițe/De ce uităm.md': 'Uităm cel mai mult **imediat după** ce am învățat ceva. Fiecare [[Repetiție|repetiție]] făcută la timp ne ajută să ținem minte mai mult.\n\n![[Curba uitării.excalidraw]]\n\nContează și [[Somn|somnul]], și cât de atenți am fost de la început: [[Atenție]].\n',
}

export function sample(dir) {
  let at = Date.now() / 1000 - 3600 * 26
  for (const [name, body] of Object.entries(FILES)) {
    const f = path.join(dir, name)
    mkdirSync(path.dirname(f), { recursive: true })
    writeFileSync(f, body)
    utimesSync(f, at, at)
    at += 3600 * 2.6
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) sample(process.argv[2])
