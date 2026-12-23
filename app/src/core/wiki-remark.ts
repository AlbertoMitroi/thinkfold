import { visit } from 'unist-util-visit'

export interface WikiLink { type: 'wikiLink'; target: string; alias: string | null; embed: boolean }
interface MdNode { type: string; value?: string; children?: MdNode[] }

const LINK = /(!?)\[\[([^[\]\n|]+?)(?:\|([^[\]\n]*))?\]\]/g

export const wikiSource = (n: Pick<WikiLink, 'target' | 'alias' | 'embed'>) =>
  `${n.embed ? '!' : ''}[[${n.target}${n.alias ? '|' + n.alias : ''}]]`

/** Învață remark ce e [[o legătură]]. Fără el, la salvare ar deveni \[\[o legătură]]. */
export function wikiRemark(this: unknown) {
  const data = (this as { data(): Record<string, unknown[] | undefined> }).data()
  ;(data.toMarkdownExtensions ??= []).push({
    handlers: {
      wikiLink(node: WikiLink, _: unknown, state: { stack: string[] }) {
        const s = wikiSource(node)
        return state.stack.includes('tableCell') ? s.replace(/\|/g, '\\|') : s
      },
    },
  })
  return (tree: unknown) => {
    visit(tree as never, 'text', (node: MdNode, index: number | undefined, parent: MdNode | undefined) => {
      if (!parent?.children || index === undefined || !node.value?.includes('[[')) return
      const out: (MdNode | WikiLink)[] = []
      let at = 0
      for (const m of node.value.matchAll(LINK)) {
        if (m.index > at) out.push({ type: 'text', value: node.value.slice(at, m.index) })
        out.push({ type: 'wikiLink', target: m[2].trim(), alias: m[3]?.trim() || null, embed: m[1] === '!' })
        at = m.index + m[0].length
      }
      if (!at) return
      if (at < node.value.length) out.push({ type: 'text', value: node.value.slice(at) })
      parent.children.splice(index, 1, ...(out as MdNode[]))
      return index + out.length
    })
  }
}
