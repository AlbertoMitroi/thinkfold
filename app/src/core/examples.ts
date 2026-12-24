import { EXT } from './doc'
import { t } from './lang'

let n = 0
const el = (type: string, x: number, y: number, width: number, height: number, more: object = {}) => ({
  id: 'ex' + ++n, type, x, y, width, height, angle: 0, strokeColor: '#14243a', backgroundColor: 'transparent', fillStyle: 'solid', strokeWidth: 2, strokeStyle: 'solid', roughness: 1, opacity: 100,
  seed: n * 7919, version: 1, versionNonce: n, isDeleted: false, groupIds: [], frameId: null, index: null, roundness: null, boundElements: [], updated: 1, link: null, locked: false, ...more,
})
const box = (label: string, x: number, y: number, w: number, color: string) => {
  const b = el('rectangle', x, y, w, 76, { backgroundColor: color, roundness: { type: 3 } })
  const l = el('text', x + 20, y + 24, w - 40, 27, { text: label, originalText: label, fontSize: 22, fontFamily: 5, textAlign: 'center', verticalAlign: 'middle', containerId: b.id, autoResize: true, lineHeight: 1.25 })
  return [{ ...b, boundElements: [{ type: 'text', id: l.id }] }, l]
}
const arrow = (x: number, y: number, dx: number, dy: number) =>
  el('arrow', x, y, Math.abs(dx), Math.abs(dy), { points: [[0, 0], [dx, dy]], endArrowhead: 'arrow', startArrowhead: null, startBinding: null, endBinding: null, elbowed: false, roundness: { type: 2 } })

const board = () => JSON.stringify({
  type: 'excalidraw', version: 2, source: 'thinkfold', appState: { viewBackgroundColor: '#fffdf9' }, files: {},
  elements: [...box(t('Hrănește maiaua', 'Feed the starter'), 0, 0, 220, '#ffe9ab'), arrow(230, 38, 70, 0), ...box(t('Amestecă', 'Mix'), 310, 0, 170, '#d5f2df'), arrow(490, 38, 70, 0), ...box(t('Noaptea, la rece', 'Overnight, cold'), 570, 0, 220, '#e6dcfb'), arrow(680, 86, -120, 70), ...box(t('Cuptor încins', 'Hot oven'), 380, 166, 200, '#ffdccf')],
}, null, 2)

/** Câteva notițe legate între ele, pentru cine vrea să vadă cum arată Thinkfold folosit. Toate au eticheta #exemplu. */
export const examples = () => {
  const bread = t('Pâine cu maia', 'Sourdough bread'), learn = t('Cum ții minte ce înveți', 'Remembering what you learn'), guitar = t('Acorduri la chitară', 'Guitar chords')
  const trip = t('Weekend la munte', 'A weekend in the mountains'), steps = t('Pașii pentru pâine', 'Bread steps')
  return [
    { path: bread + EXT.note, text: t('Aluatul stă peste noapte la rece, apoi intră în cuptorul încins.\n\n![[{steps}.excalidraw]]\n\n- [ ] Hrănește maiaua\n- [ ] Cumpără făină integrală\n\nRăbdarea ajută și la [[{learn}|învățat]].\n\n#exemplu #rețete\n', 'The dough rests overnight in the fridge, then goes into a very hot oven.\n\n![[{steps}.excalidraw]]\n\n- [ ] Feed the starter\n- [ ] Buy whole wheat flour\n\nPatience helps with [[{learn}|learning]] too.\n\n#example #recipes\n', { steps, learn }) },
    { path: learn + EXT.note, text: t('Uiți cel mai mult imediat după ce ai învățat. Când revii la o idee exact înainte să o uiți, rămâne.\n\nAșa merg și [[{guitar}|acordurile]], și limbile străine.\n\n#exemplu #învățat\n', 'You forget the most right after you learn something. Come back to an idea just before you lose it and it stays.\n\nThe same goes for [[{guitar}|chords]] and foreign languages.\n\n#example #learning\n', { guitar }) },
    { path: guitar + EXT.note, text: t('- [x] Mi minor\n- [ ] Trecerea de la Sol la Do, cinci minute pe zi\n\nPuțin și des, ca în [[{learn}]].\n\n#exemplu #muzică\n', '- [x] E minor\n- [ ] Switching from G to C, five minutes a day\n\nLittle and often, as in [[{learn}]].\n\n#example #music\n', { learn }) },
    { path: trip + EXT.note, text: t('Plecăm vineri după-amiază, cu trenul.\n\n- [ ] Rezervă cabana\n- [ ] Verifică vremea\n\nLuăm cu noi [[{bread}|pâinea de casă]].\n\n#exemplu #călătorii\n', 'We leave on Friday afternoon, by train.\n\n- [ ] Book the cabin\n- [ ] Check the weather\n\nWe are taking [[{bread}|home-made bread]] with us.\n\n#example #travel\n', { bread }) },
    { path: steps + EXT.board, text: board() },
  ]
}
