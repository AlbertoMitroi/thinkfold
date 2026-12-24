import { LANGS, type Lang, locale, t } from '../src/core/lang'
/** Ce s-a scris după `thinkfold`. Opțiunile fără valoare sunt știute dinainte, ca `--yes text` să nu înghită textul. */
const FLAGS = new Set(['json', 'yes', 'help', 'version', 'all', 'list', 'print', 'dry-run', 'read-only', 'write', 'no-open', 'no-service', 'no-shortcut', 'no-app', 'browser', 'undo', 'force', 'show', 'new', 'restart'])
const KNOWN = new Set([...FLAGS, 'lang', 'vault', 'port', 'connect', 'max', 'from', 'day', 'folder', 'to', 'out', 'with', 'model', 'note', 'every', 'kind', 'sum', 'currency', 'until', 'tag'])
export interface Args { words: string[]; on: (name: string) => boolean; get: (name: string) => string | undefined }
export class Usage extends Error {}
/** Un „da” scris în terminal: „d” și „y” merg mereu, iar în alte limbi și litera din întrebare („S/n” în spaniolă). */
export const agrees = (answer: string) => { const a = answer.trim().toLocaleLowerCase(locale()); return /^[dy]/.test(a) || a.startsWith(t('D/n', 'Y/n')[0].toLocaleLowerCase(locale())) }
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
/** Limba scrisă la întrebarea din `setup`: numărul din listă, codul sau începutul numelui, și fără semne („romana”). Fără răspuns, prima. */
export function language(answer: string, list: Lang[]): Lang | undefined {
  const a = plain(answer)
  if (!a) return list[0]
  if (/^\d+$/.test(a)) return list[Number(a) - 1]
  const named = list.filter((l) => plain(LANGS[l].name).startsWith(a))
  return list.find((l) => l === a) ?? (named.length === 1 ? named[0] : undefined)
}

export function parse(argv: string[]): Args {
  const words: string[] = []
  const opts = new Map<string, string>()
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--') { words.push(...argv.slice(i + 1)); break }
    if (a === '-y' || a === '-h' || a === '-v') { opts.set({ y: 'yes', h: 'help', v: 'version' }[a[1] as 'y' | 'h' | 'v'], ''); continue }
    if (!a.startsWith('--')) { words.push(a); continue }
    const [name, ...rest] = a.slice(2).split('=')
    if (!KNOWN.has(name)) throw new Usage(t('Nu știu opțiunea --{name}.', 'I don’t know the option --{name}.', { name }))
    if (FLAGS.has(name)) { opts.set(name, ''); continue }
    const value = rest.length ? rest.join('=') : argv[++i]
    if (value === undefined || (!rest.length && value.startsWith('--'))) throw new Usage(t('Opțiunea --{name} cere o valoare.', 'The option --{name} needs a value.', { name }))
    opts.set(name, value)
  }
  return { words, on: (n) => opts.has(n), get: (n) => opts.get(n) }
}
