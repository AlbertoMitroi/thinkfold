import { type Item, key, nameOf, plain } from './doc'

export type Resolve = (target: string) => Item | undefined

/** Leagă numele scris între [[ ]] de un fișier: întâi după nume, apoi după alias. */
export function resolver(items: Item[]): Resolve {
  const notes = new Map<string, Item>()
  const boards = new Map<string, Item>()
  const aliases = new Map<string, Item>()
  for (const it of [...items].sort((a, b) => a.path.localeCompare(b.path))) {
    const m = it.kind === 'note' ? notes : boards
    if (!m.has(key(it.name))) m.set(key(it.name), it)
    for (const a of it.aliases) if (!aliases.has(key(a))) aliases.set(key(a), it)
  }
  return (target) => {
    const t = target.split('#')[0].trim()
    const k = key(nameOf(t))
    if (/\.excalidraw$/i.test(t)) return boards.get(k)
    return notes.get(k) ?? boards.get(k) ?? aliases.get(k)
  }
}

export interface Edge { a: string; b: string }

export function edgesOf(items: Item[], resolve = resolver(items)): Edge[] {
  const seen = new Set<string>()
  const out: Edge[] = []
  for (const it of items)
    for (const l of it.links) {
      const to = resolve(l)
      if (!to || to.path === it.path) continue
      const [a, b] = [it.path, to.path].sort()
      if (seen.has(a + '\n' + b)) continue
      seen.add(a + '\n' + b)
      out.push({ a, b })
    }
  return out
}

export const backlinks = (items: Item[], path: string, resolve = resolver(items)) =>
  items.filter((it) => it.path !== path && it.links.some((l) => resolve(l)?.path === path))

/** Vecinii direcți, cei mai conectați primii, plus legăturile dintre ei. */
export function around(items: Item[], path: string, max = 7) {
  const edges = edgesOf(items)
  const degree = new Map<string, number>()
  for (const e of edges) for (const p of [e.a, e.b]) degree.set(p, (degree.get(p) ?? 0) + 1)
  const near = edges.flatMap((e) => (e.a === path ? [e.b] : e.b === path ? [e.a] : []))
  const kept = near.sort((x, y) => (degree.get(y) ?? 0) - (degree.get(x) ?? 0) || x.localeCompare(y)).slice(0, max)
  const set = new Set([path, ...kept])
  return {
    total: near.length,
    nodes: kept.map((p) => items.find((i) => i.path === p)!),
    edges: edges.filter((e) => set.has(e.a) && set.has(e.b)),
  }
}

/** Potrivire după nume: începutul numelui, apoi începutul unui cuvânt, apoi oriunde. */
export function matchNames(items: Item[], query: string, max = 8): Item[] {
  const q = plain(query).trim()
  // Conversațiile și documentele sunt multe: vin după notițe și doar când le cauți.
  const rank = (it: Item) => {
    const apart = it.talk || it.source
    if (!q) return apart ? 9 : 3
    let best = 9
    for (const n of [it.name, ...it.aliases].map(plain))
      best = Math.min(best, n === q ? 0 : n.startsWith(q) ? 1 : n.includes(' ' + q) ? 2 : n.includes(q) ? 3 : 9)
    return best < 9 && apart ? best + 3.5 : best
  }
  return items
    .map((it) => ({ it, r: rank(it) }))
    .filter((x) => x.r < 9)
    .sort((a, b) => a.r - b.r || b.it.mtime - a.it.mtime)
    .slice(0, max)
    .map((x) => x.it)
}
