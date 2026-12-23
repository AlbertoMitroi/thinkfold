import type { Nodes } from 'mdast'
import { pick } from '../lang'
import type { WikiLink } from '../wiki-remark'
import { type Note, imageText, rawHtml, safeHref, wikiText } from './model'

/** Text curat: fără semne de Markdown, cu listele și tabelele citibile. */
export function toText(note: Note): string {
  const say = pick(note.lang)
  const ids: string[] = []
  const run = (list: Nodes[]): string => list.map(show).join('')
  const blocks = (list: Nodes[]) => list.map(show).filter((s) => s.trim()).join('\n\n')
  const under = (s: string, first: string, rest: string) => s.split('\n').map((l, i) => (i ? (l ? rest + l : l) : first + l)).join('\n')
  function show(n: Nodes): string {
    const node = n as Nodes | WikiLink
    if (node.type === 'wikiLink') return wikiText(node)
    switch (node.type) {
      case 'root': return blocks(node.children)
      case 'paragraph': case 'heading': return run(node.children)
      case 'text': case 'inlineCode': return node.value
      case 'code': return under(node.value, '    ', '    ')
      case 'html': { const what = rawHtml(node.value); return what === 'break' ? '\n' : what === 'none' ? '' : node.value }
      case 'break': return '\n'
      case 'thematicBreak': return '* * *'
      case 'blockquote': return under(blocks(node.children), '> ', '> ')
      case 'list': return node.children.map((item, i) => {
        const mark = item.checked != null ? (item.checked ? '[x] ' : '[ ] ') : node.ordered ? `${(node.start ?? 1) + i}. ` : '- '
        return under(item.children.map(show).join('\n'), mark, ' '.repeat(mark.length))
      }).join('\n')
      case 'link': {
        const words = run(node.children), href = safeHref(node.url)
        return !href || safeHref(words) === href || href === 'mailto:' + words ? words : `${words} (${href})`
      }
      case 'image': {
        const { alt } = imageText(node), href = safeHref(node.url)
        return `[${say('Imagine', 'Image')}${alt ? `: ${alt}` : ''}${href ? ` (${href})` : ''}]`
      }
      case 'table': return node.children.map((r) => r.children.map((c) => run(c.children)).join(' | ')).join('\n')
      case 'footnoteReference': { if (!ids.includes(node.identifier)) ids.push(node.identifier); return `[${ids.indexOf(node.identifier) + 1}]` }
      case 'emphasis': case 'strong': case 'delete': return run(node.children)
      default: return ''
    }
  }
  const body = show(note.root)
  const notes = ids.map((id, i) => { const d = note.root.children.find((n) => n.type === 'footnoteDefinition' && n.identifier === id); return `[${i + 1}] ${d && 'children' in d ? blocks(d.children as Nodes[]) : ''}` })
  return [note.title, body, notes.join('\n')].filter((s) => s.trim()).join('\n\n') + '\n'
}
