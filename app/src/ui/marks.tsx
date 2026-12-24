import { Fragment, type ReactNode } from 'react'

type Part = (inside?: ReactNode) => ReactNode

/**
 * O frază tradusă cu bucăți de pagină în ea: `Scrie <1>[[</1> în text`. Traducătorul primește fraza întreagă
 * și mută semnele unde cere limba lui. `<1>…</1>` îmbracă un text, `<1/>` e o bucată întreagă, `{nume}` o valoare.
 */
export function rich(text: string, parts: Part[] = [], values: Record<string, ReactNode> = {}): ReactNode {
  const open: { at: number; inside: ReactNode[] }[] = [{ at: 0, inside: [] }]
  let done = 0, key = 0
  const put = (node: ReactNode) => open.at(-1)!.inside.push(typeof node === 'string' ? node : <Fragment key={key++}>{node}</Fragment>)
  const close = () => { const { at, inside } = open.pop()!; put(parts[at - 1]?.(<>{inside}</>) ?? <>{inside}</>) }
  for (const m of text.matchAll(/<(\d+)\/>|<(\d+)>|<\/(\d+)>|\{(\w+)\}/g)) {
    const [all, alone, start, end, name] = m
    if (name && !(name in values)) continue
    if (m.index > done) put(text.slice(done, m.index))
    done = m.index + all.length
    if (name) put(values[name])
    else if (alone) put(parts[+alone - 1]?.())
    else if (start) open.push({ at: +start, inside: [] })
    else if (open.length > 1 && open.at(-1)!.at === +end) close()
  }
  if (done < text.length) put(text.slice(done))
  while (open.length > 1) close()
  return <>{open[0].inside}</>
}
