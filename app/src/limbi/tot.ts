/** Toate părțile unei limbi, pentru site și demo. Aplicația și comanda folosesc `load` din `index.ts`, ca pachetul să rămână mic. */
import { type Dict, type Lang, learn } from '../core/lang'
import { fake, type Source } from './pseudo'

export const PARTS = ['aplicatie', 'unelte', 'site', 'articole', 'istorie', 'demo'] as const
export type Part = (typeof PARTS)[number]

/** Dicționarul unei părți. Pentru `xx` se face pe loc din textele strânse în `_sursa`. */
export async function part(l: Lang, name: Part): Promise<Dict> {
  if (l !== 'xx') return (await import(`./${l}/${name}.json`)).default as Dict
  return fake((await import(`./_sursa/${name}.json`)).default as Record<string, Source>)
}

const done = new Set<string>()
export async function loadAll(l: Lang, parts: readonly Part[] = PARTS) {
  if (l === 'ro' || l === 'en' || done.has(l)) return
  learn(l, Object.assign({}, ...(await Promise.all(parts.map((p) => part(l, p))))) as Dict)
  done.add(l)
}
