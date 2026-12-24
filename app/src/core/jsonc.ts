import { t as tr } from './lang'

/** Schimbă un singur loc dintr-un fișier JSON al altcuiva. Comentariile, ordinea și așezarea restului rămân cum le-a lăsat omul. */
interface Node { start: number; end: number; props?: Prop[] }
interface Prop { key: string; start: number; end: number; value: Node }

function scan(t: string): Node {
  let i = 0
  const bad = (): never => { throw new SyntaxError(tr('JSON greșit la caracterul {i}.', 'Bad JSON at character {i}.', { i })) }
  const skip = () => {
    for (;;) {
      while (i < t.length && /[\s\uFEFF]/.test(t[i])) i++
      if (t.startsWith('//', i)) { while (i < t.length && t[i] !== '\n') i++ }
      else if (t.startsWith('/*', i)) { const e = t.indexOf('*/', i + 2); if (e < 0) bad(); i = e + 2 }
      else return
    }
  }
  const str = () => {
    const s = i++
    while (i < t.length && t[i] !== '"') i += t[i] === '\\' ? 2 : 1
    if (i >= t.length) bad()
    i++
    return JSON.parse(t.slice(s, i)) as string
  }
  const value = (): Node => {
    skip()
    const start = i
    if (t[i] === '{') {
      const props: Prop[] = []
      for (i++; ;) {
        skip()
        if (t[i] === '}') { i++; return { start, end: i, props } }
        if (t[i] !== '"') bad()
        const at = i
        const key = str()
        skip()
        if (t[i++] !== ':') bad()
        const v = value()
        props.push({ key, start: at, end: v.end, value: v })
        skip()
        if (t[i] === ',') i++
        else if (t[i] !== '}') bad()
      }
    }
    if (t[i] === '[') {
      for (i++; ;) {
        skip()
        if (t[i] === ']') { i++; return { start, end: i } }
        value()
        skip()
        if (t[i] === ',') i++
        else if (t[i] !== ']') bad()
      }
    }
    if (t[i] === '"') { str(); return { start, end: i } }
    const w = t.slice(i).match(/^(?:true|false|null|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/)
    if (!w) return bad()
    i += w[0].length
    return { start, end: i }
  }
  const root = value()
  skip()
  if (i < t.length || !root.props) bad()
  return root
}
/** Dacă o cheie apare de două ori, programele o iau pe ultima. */
const prop = (n: Node, key: string) => n.props?.findLast((p) => p.key === key)
const find = (t: string, path: string[]) => { let n: Node | undefined = scan(t); let p: Prop | undefined; for (const k of path) { p = n && prop(n, k); n = p?.value } return p }

export const has = (text: string, path: string[]) => !!text.trim() && !!find(text, path)

export function put(text: string, path: string[], value: unknown): string {
  const t = text.trim() ? text : '{}\n'
  let n = scan(t)
  let deep = 0
  for (; deep < path.length - 1; deep++) { const p = prop(n, path[deep]); if (!p) break; if (!p.value.props) throw new SyntaxError(tr('„{path}” nu e un obiect.', '“{path}” is not an object.', { path: path[deep] })); n = p.value }
  const old = prop(n, path[deep])
  for (let i = path.length - 1; i > deep; i--) value = { [path[i]]: value }
  const step = t.match(/^([ \t]+)\S/m)?.[1] ?? '  '
  const line = (at: number) => t.slice(t.lastIndexOf('\n', at - 1) + 1).match(/^[ \t]*/)![0]
  const show = (pad: string) => JSON.stringify(value, null, step).replace(/\n/g, '\n' + pad)
  if (old) return t.slice(0, old.value.start) + show(line(old.start)) + t.slice(old.value.end)
  const pad = line(n.start) + step
  const row = `\n${pad}${JSON.stringify(path[deep])}: ${show(pad)}`
  return t.slice(0, n.start + 1) + row + (n.props!.length ? ',' : `\n${line(n.start)}`) + (n.props!.length ? t.slice(n.start + 1) : t.slice(n.start + 1).replace(/^\s+(?=\})/, ''))
}

export function cut(text: string, path: string[]): string {
  if (!has(text, path)) return text
  let from = scan(text)
  let p!: Prop
  for (const [i, k] of path.entries()) { if (i) from = p.value; p = prop(from, k)! }
  let { start, end } = p
  const comma = (at: number) => { const m = text.slice(at).match(/^(?:\s|\/\/[^\n]*|\/\*[\s\S]*?\*\/)*,/); return m ? at + m[0].length : -1 }
  const after = comma(end)
  if (after > 0) end = after
  // Rândul rămas gol pleacă și el.
  const lead = text.slice(0, start).match(/\n[ \t]*$/)
  if (lead && /^[ \t]*(\n|$)/.test(text.slice(end))) start -= lead[0].length
  // Era ultima: virgula care o despărțea de cea dinainte nu mai are ce despărți.
  const before = from.props![from.props!.indexOf(p) - 1]
  const drop = after < 0 && before ? comma(before.value.end) - 1 : start
  return text.slice(0, drop) + (drop < start ? text.slice(drop + 1, start).trimEnd() : '') + text.slice(end)
}
