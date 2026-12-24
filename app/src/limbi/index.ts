/** Dicționarul aplicației și al comenzii: `src/limbi/<cod>/aplicatie.json` și `unelte.json`, aduse doar când e nevoie de ele.
 *  Numele fișierelor stau scrise întregi: cu un nume liber, în pachet ar intra tot folderul, cu textele site-ului cu tot. */
import { type Dict, type Lang, learn, learned } from '../core/lang'
import { fake, type Source } from './pseudo'

const app = async (l: Lang): Promise<Dict> => (l === 'xx' ? fake((await import('./_sursa/aplicatie.json')).default as Record<string, Source>) : ((await import(`./${l}/aplicatie.json`)).default as Dict))
const tools = async (l: Lang): Promise<Dict> => (l === 'xx' ? fake((await import('./_sursa/unelte.json')).default as Record<string, Source>) : ((await import(`./${l}/unelte.json`)).default as Dict))

/** Aduce o limbă pentru aplicație și comandă. Româna și engleza sunt în cod, deci nu au ce aduce. */
export async function load(l: Lang): Promise<void> {
  if (l === 'ro' || l === 'en' || learned(l)) return
  learn(l, Object.assign({}, await app(l), await tools(l)) as Dict)
}
