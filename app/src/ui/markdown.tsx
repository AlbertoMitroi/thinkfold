import type { Nodes, Root } from 'mdast'
import { t } from '../core/lang'
import { Fragment, type ReactNode } from 'react'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'

const read = unified().use(remarkParse).use(remarkGfm)

/** Markdown doar de citit. HTML-ul rămâne text, iar imaginile de pe alte site-uri nu se încarcă singure. */
function show(n: Nodes, k: number): ReactNode {
  const kids = 'children' in n ? n.children.map((c, i) => show(c as Nodes, i)) : null
  switch (n.type) {
    case 'root': return <Fragment key={k}>{kids}</Fragment>
    case 'paragraph': return <p key={k}>{kids}</p>
    case 'heading': return <p key={k} className="said-head">{kids}</p>
    case 'text': return n.value
    case 'strong': return <strong key={k}>{kids}</strong>
    case 'emphasis': return <em key={k}>{kids}</em>
    case 'delete': return <del key={k}>{kids}</del>
    case 'inlineCode': return <code key={k}>{n.value}</code>
    case 'code': return <pre key={k}><code>{n.value}</code></pre>
    case 'html': return <span key={k}>{n.value}</span>
    case 'break': return <br key={k} />
    case 'thematicBreak': return <hr key={k} />
    case 'blockquote': return <blockquote key={k}>{kids}</blockquote>
    case 'list': return n.ordered ? <ol key={k} start={n.start ?? 1}>{kids}</ol> : <ul key={k}>{kids}</ul>
    case 'listItem': return <li key={k}>{n.checked != null && (n.checked ? '☑ ' : '☐ ')}{kids}</li>
    case 'link': return /^https?:/i.test(n.url) ? <a key={k} href={n.url} target="_blank" rel="noreferrer noopener">{kids}</a> : <Fragment key={k}>{kids}</Fragment>
    case 'image': return <span key={k}>{n.alt || t('imagine', 'image')}</span>
    case 'table': return <div key={k} className="scroll"><table><tbody>{kids}</tbody></table></div>
    case 'tableRow': return <tr key={k}>{kids}</tr>
    case 'tableCell': return <td key={k}>{kids}</td>
    default: return kids ? <Fragment key={k}>{kids}</Fragment> : null
  }
}
export const Markdown = ({ text }: { text: string }) => show(read.parse(text) as Root, 0)
