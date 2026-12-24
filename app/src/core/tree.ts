import { locale } from './lang'
import { FOLDERS, type Item } from './doc'

/** Aici ajung lucrurile puse nicăieri anume. Orice folder din ele, sau de lângă ele, e un dosar. */
const loose = (dir: string) => dir === FOLDERS.note || dir === FOLDERS.board
/** Ce ține aplicația separat: zile, imagini, conversații, documente, calendar. */
const apart = (path: string) => (['day', 'file', 'talk', 'source', 'calendar'] as const).some((p) => FOLDERS[p] === path.split('/')[0])

const parent = (path: string) => path.slice(0, Math.max(0, path.lastIndexOf('/')))
export const isDir = (dir: string) => !!dir && !loose(dir) && !apart(dir)
/** Dosarul în care stă un fișier sau alt dosar. Gol dacă stă liber. */
export const dirOf = (path: string) => (isDir(parent(path)) ? parent(path) : '')
export const dirName = (dir: string) => dir.slice(dir.lastIndexOf('/') + 1)
/** Drumul până la un dosar, de sus în jos, cu el cu tot. */
export const trail = (dir: string): string[] => (dir ? [...trail(dirOf(dir)), dir] : [])
export const inDir = (path: string, dir: string) => !dir || path.startsWith(dir + '/')
/** „Finance / Opțiuni”, pentru oameni. */
export const dirLabel = (dir: string) => trail(dir).map(dirName).join(' / ')
/** Un fișier care poate sta într-un dosar. Zilele, conversațiile și sursele au locul lor. */
export const movable = (path: string) => !apart(path)
/** Calea după ce s-a mutat un fișier sau un dosar cu tot ce e în el. */
export const moved = (path: string, from: string, to: string) => (path === from ? to : path.startsWith(from + '/') ? to + path.slice(from.length) : path)

const orders: Partial<Record<string, Intl.Collator>> = {}
/** Ordinea alfabetică a limbii de acum. */
const order = () => (orders[locale()] ??= new Intl.Collator(locale(), { numeric: true, sensitivity: 'base' }))
/** „2 Opțiuni” stă înainte de „10 Altele”. */
export const byName = (a: { name: string }, b: { name: string }) => order().compare(a.name, b.name)

export interface Dir { path: string; name: string; dirs: Dir[]; items: Item[]; /** Câte sunt în el și în dosarele lui. */ notes: number; boards: number }

/** Arborele de dosare. Rădăcina ține ce stă liber: doar notițe, fiindcă planșele libere au pagina lor. */
export function tree(items: Item[], dirs: string[]): Dir {
  const all = new Map<string, Dir>()
  const at = (path: string): Dir => {
    let d = all.get(path)
    if (!d) {
      all.set(path, (d = { path, name: dirName(path), dirs: [], items: [], notes: 0, boards: 0 }))
      if (path) at(dirOf(path)).dirs.push(d)
    }
    return d
  }
  const root = at('')
  for (const d of dirs) at(d)
  for (const i of items) {
    if (!movable(i.path)) continue
    const dir = dirOf(i.path)
    if (dir || i.kind === 'note') at(dir).items.push(i)
  }
  const settle = (d: Dir) => {
    d.dirs.sort(byName)
    d.items.sort((a, b) => Number(b.pinned) - Number(a.pinned) || byName(a, b))
    d.notes = d.items.filter((i) => i.kind === 'note').length
    d.boards = d.items.length - d.notes
    for (const c of d.dirs) { settle(c); d.notes += c.notes; d.boards += c.boards }
  }
  settle(root)
  return root
}
export const find = (root: Dir, path: string): Dir | undefined => trail(path).reduce<Dir | undefined>((d, p) => d?.dirs.find((c) => c.path === p), root)
/** Toate dosarele, unul sub altul, cu adâncimea lor. */
export const flat = (d: Dir, deep = 0): { dir: Dir; deep: number }[] => d.dirs.flatMap((c) => [{ dir: c, deep }, ...flat(c, deep + 1)])
