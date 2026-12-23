import { FOLDERS, type Item, key } from './doc'
import { dirName, inDir } from './tree'

/** Ce știu despre surse și pagina din aplicație, și serverul. Fără nimic care atinge fișierele. */
export const ACCEPT = ['.pdf', '.docx', '.pptx', '.html', '.htm', '.md', '.markdown', '.txt', '.csv']
export const isPaper = (name: string) => /\.(pdf|docx|pptx|html?)$/i.test(name)

/** Paginile făcute din documente stau aici, dacă omul nu are deja un dosar „Wiki”. */
export const wikiHome = () => `${FOLDERS.note}/Wiki`
export function wikiDir(dirs: string[], items: Item[] = []) {
  const ours = dirs.find((d) => d.toLowerCase() === wikiHome().toLowerCase())
  if (ours) return ours
  // Mutat de om în alt dosar: un „Wiki” în care fiecare pagină are legătură spre un document. Un dosar „wiki” al omului nu e al nostru.
  const papers = new Set(items.filter((i) => i.source).map((i) => key(i.name)))
  return dirs.find((d) => { const inside = dirName(d).toLowerCase() === 'wiki' ? items.filter((i) => i.kind === 'note' && inDir(i.path, d)) : []; return inside.length > 0 && inside.every((i) => i.links.some((l) => papers.has(key(l)))) })
}
/** Fișierele pe care asistenții de programare le citesc ca instrucțiuni. Nici un asistent, nici un import nu le poate face. */
export const isOrders = (name: string) => /^(claude|agents|gemini)(\.(local|override))?$/i.test(name.trim())
/** Paginile de wiki care vin dintr-o sursă. */
export const pagesFrom = (items: Item[], dir: string | undefined, source: Pick<Item, 'name'>) => (dir ? items.filter((i) => i.kind === 'note' && inDir(i.path, dir) && i.links.some((l) => key(l) === key(source.name))) : [])

/** Cât încape într-o cerere, în caractere: o bucată de document, paginile înrudite și lista de nume. */
export const ROOM = { big: { part: 60_000, near: 40_000, names: 400, pages: 12 }, small: { part: 8_000, near: 5_000, names: 60, pages: 4 } }
export type Room = keyof typeof ROOM
export const callsFor = (chars: number, room: Room) => Math.max(1, Math.ceil(chars / ROOM[room].part))

/** Taie un text lung la capăt de pagină sau de paragraf. */
export function split(text: string, size: number): string[] {
  const out: string[] = []
  let rest = text.trim()
  while (rest.length > size) {
    const head = rest.slice(0, size)
    const at = [head.lastIndexOf('\n### '), head.lastIndexOf('\n\n'), head.lastIndexOf('\n'), head.lastIndexOf(' ')].find((i) => i > size * 0.6) ?? size
    out.push(rest.slice(0, at).trim())
    rest = rest.slice(at).trim()
  }
  return [...out, rest].filter(Boolean)
}
