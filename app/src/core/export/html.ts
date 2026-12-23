import type { Nodes, Table } from 'mdast'
import { type Lang, pick } from '../lang'
import type { WikiLink } from '../wiki-remark'
import { type Note, type Pic, type Pics, imageText, rawHtml, refKey, refOf, safeHref, unseen, wikiText } from './model'

export const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
export function dataUri(p: Pick<Pic, 'data' | 'mime'>) {
  let s = ''
  for (let i = 0; i < p.data.length; i += 0x8000) s += String.fromCharCode(...p.data.subarray(i, i + 0x8000))
  return `data:${p.mime};base64,${btoa(s)}`
}

// Culori de zi și fonturi ale calculatorului: fișierul se deschide și se tipărește oriunde, fără internet.
const CSS = `:root{color-scheme:light}
*{box-sizing:border-box}
html{background:#fff;color:#14243a;font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{max-width:46em;margin:0 auto;padding:32px 20px 64px;overflow-wrap:break-word}
h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.4em 0 .5em;break-after:avoid;page-break-after:avoid}
h1.title{margin-top:0;font-size:2em;border-bottom:2px solid #14243a;padding-bottom:.3em}
p,li{orphans:3;widows:3}
a{color:#1450b8}
img{max-width:100%;height:auto}
figure{margin:1em 0;break-inside:avoid}
figcaption{font-size:.875em;color:#4d5f7c}
pre{background:#f4f6fa;border:1px solid #d6dce8;border-radius:8px;padding:12px 14px;white-space:pre-wrap;overflow-wrap:anywhere}
code{font:.9em ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
:not(pre)>code{background:#f4f6fa;border-radius:4px;padding:.1em .3em}
blockquote{margin:1em 0;padding:.1em 0 .1em 1em;border-left:3px solid #9db0cc;color:#3d5069}
table{width:100%;border-collapse:collapse;margin:1em 0}
thead{display:table-header-group}
tr{break-inside:avoid;page-break-inside:avoid}
th,td{border:1px solid #b9c3cf;padding:6px 10px;vertical-align:top;text-align:left;overflow-wrap:anywhere}
th{background:#eef3fb}
li.task{list-style:none}
li.task>.box{display:inline-block;width:1.4em;margin-left:-1.4em}
li>p:first-of-type{display:inline}
hr{border:0;border-top:1px solid #b9c3cf;margin:2em 0}
.missing{color:#4d5f7c;font-style:italic}
@page{size:A4;margin:18mm 16mm}
@media print{
html{font-size:11pt}
body{max-width:none;margin:0;padding:0}
a[href^="http"]:not(.bare)::after{content:" (" attr(href) ")";font-size:.85em;color:#4d5f7c;overflow-wrap:anywhere}
img{max-height:240mm;break-inside:avoid;page-break-inside:avoid}
pre{orphans:3;widows:3}
}`

export function page(title: string, body: string, lang: Lang, css = '') {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; font-src data:">
<title>${esc(title)}</title>
<style>${CSS}${css}</style>
</head>
<body>
${body}
</body>
</html>
`
}

export function toHtml(note: Note, pics: Pics): string {
  const say = pick(note.lang)
  const notes: string[] = []
  const defs = new Map<string, Nodes[]>()
  for (const n of note.root.children) if (n.type === 'footnoteDefinition') defs.set(n.identifier, n.children)
  const all = (list: Nodes[]) => list.map(show).join('')
  const gone = (what: string) => `<span class="missing">[${esc(what)}]</span>`
  const img = (p: Pic, alt: string, scale = 1) => `<img src="${dataUri(p)}" width="${Math.round(p.width * scale)}" height="${Math.round(p.height * scale)}" alt="${esc(alt)}">`
  const row = (cells: Nodes[], tag: 'th' | 'td', align: Table['align']) => `<tr>${cells.map((c, i) => `<${tag}${align?.[i] ? ` style="text-align:${align[i]}"` : ''}>${all('children' in c ? (c.children as Nodes[]) : [])}</${tag}>`).join('')}</tr>`
  function show(n: Nodes): string {
    const node = n as Nodes | WikiLink
    if (node.type === 'wikiLink') {
      const r = refOf(node)
      const p = r && pics.get(refKey(r))
      if (p) return img(p, wikiText(node))
      const what = unseen(node, note.lang)
      return what ? `<span class="missing">${esc(what)}</span>` : esc(wikiText(node))
    }
    switch (node.type) {
      case 'root': return all(node.children)
      case 'paragraph': return `<p>${all(node.children)}</p>\n`
      case 'heading': { const h = Math.min(6, node.depth + 1); return `<h${h}>${all(node.children)}</h${h}>\n` }
      case 'text': return esc(node.value)
      case 'strong': return `<strong>${all(node.children)}</strong>`
      case 'emphasis': return `<em>${all(node.children)}</em>`
      case 'delete': return `<del>${all(node.children)}</del>`
      case 'inlineCode': return `<code>${esc(node.value)}</code>`
      case 'code': return `<pre><code>${esc(node.value)}</code></pre>\n`
      case 'break': return '<br>'
      case 'html': { const what = rawHtml(node.value); return what === 'break' ? '<br>' : what === 'none' ? '' : esc(node.value) }
      case 'thematicBreak': return '<hr>\n'
      case 'blockquote': return `<blockquote>${all(node.children)}</blockquote>\n`
      case 'list': { const t = node.ordered ? 'ol' : 'ul'; return `<${t}${node.ordered && node.start !== 1 ? ` start="${node.start}"` : ''}>\n${all(node.children)}</${t}>\n` }
      case 'listItem': return node.checked == null ? `<li>${all(node.children)}</li>\n` : `<li class="task"><span class="box">${node.checked ? '☒' : '☐'}</span>${all(node.children)}</li>\n`
      case 'link': {
        const href = safeHref(node.url)
        if (!href) return all(node.children)
        const bare = node.children.length === 1 && node.children[0].type === 'text' && safeHref(node.children[0].value) === href
        return `<a href="${esc(href)}"${bare ? ' class="bare"' : ''}>${all(node.children)}</a>`
      }
      case 'image': {
        const r = refOf(node)
        const p = r && pics.get(refKey(r))
        const { alt, caption, scale } = imageText(node)
        if (!p) {
          const href = safeHref(node.url)
          const what = `${say('Imagine', 'Image')}${alt ? `: ${alt}` : ''}`
          return href ? `<a href="${esc(href)}">${esc(what)}</a>` : gone(what)
        }
        return caption ? `<figure>${img(p, alt, scale)}<figcaption>${esc(caption)}</figcaption></figure>` : img(p, alt, scale)
      }
      case 'table': return `<table>\n<thead>${row(node.children[0]?.children ?? [], 'th', node.align)}</thead>\n<tbody>\n${node.children.slice(1).map((r) => row(r.children, 'td', node.align)).join('\n')}\n</tbody>\n</table>\n`
      case 'footnoteReference': {
        if (!notes.includes(node.identifier)) notes.push(node.identifier)
        return `<sup>[${notes.indexOf(node.identifier) + 1}]</sup>`
      }
      default: return ''
    }
  }
  let body = `<h1 class="title">${esc(note.title)}</h1>\n${show(note.root)}`
  if (notes.length) body += `<hr>\n<ol class="footnotes">${notes.map((id) => `<li>${all(defs.get(id) ?? [])}</li>`).join('')}</ol>\n`
  return page(note.title, body, note.lang)
}

/** O planșă întreagă pe o singură pagină, culcată dacă e mai lată decât înaltă. */
export function boardHtml(title: string, svg: Pic, lang: Lang) {
  const wide = svg.width > svg.height
  // A4 minus marginile de 10 mm, minus titlul.
  const [w, h] = wide ? [277, 172] : [190, 258]
  return page(title, `<h1 class="title">${esc(title)}</h1>\n<img class="board" src="${dataUri(svg)}" alt="${esc(title)}">`, lang,
    `\nbody{max-width:none}.board{display:block;width:100%;height:auto;max-height:80vh;object-fit:contain}
@page{size:A4 ${wide ? 'landscape' : 'portrait'};margin:10mm}
@media print{h1.title{font-size:16pt;margin:0 0 4mm}.board{width:${w}mm;height:${h}mm;max-height:none}}`)
}
