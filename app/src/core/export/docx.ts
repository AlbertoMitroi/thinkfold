import type { Nodes, Table } from 'mdast'
import { strToU8, zipSync } from 'fflate'
import { pick } from '../lang'
import type { WikiLink } from '../wiki-remark'
import { type Note, type Pic, type Pics, imageText, rawHtml, refKey, refOf, safeHref, unseen, wikiText } from './model'

/** XML 1.0 nu primește semne de control sau jumătăți de pereche: Word ar refuza tot fișierul. */
const x = (s: string) => s.replace(/[^\t\n\r -\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships'
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
const EXT: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpeg', 'image/gif': 'gif' }
/** Lățimea scrisului pe A4 cu margini de 2 cm, în twips și în EMU. */
const TEXT = 9638, WIDE = TEXT * 635, TALL = 8_200_000

interface Run { b?: boolean; i?: boolean; strike?: boolean; style?: string; up?: boolean }
interface Block { style?: string; indent?: number; num?: [number, number]; keep?: boolean; jc?: string }

const rPr = (r: Run) => {
  const s = (r.style ? `<w:rStyle w:val="${r.style}"/>` : '') + (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.strike ? '<w:strike/>' : '') + (r.up ? '<w:vertAlign w:val="superscript"/>' : '')
  return s && `<w:rPr>${s}</w:rPr>`
}
const text = (value: string, r: Run) => value.split(/(\n|\t)/).map((s) => (s === '\n' ? '<w:r><w:br/></w:r>' : s === '\t' ? '<w:r><w:tab/></w:r>' : s && `<w:r>${rPr(r)}<w:t xml:space="preserve">${x(s)}</w:t></w:r>`)).join('')
const para = (runs: string, b: Block = {}) => {
  const p = (b.style ? `<w:pStyle w:val="${b.style}"/>` : '') + (b.keep ? '<w:keepNext/>' : '') +
    (b.num ? `<w:numPr><w:ilvl w:val="${b.num[1]}"/><w:numId w:val="${b.num[0]}"/></w:numPr>` : '') +
    (b.indent && !b.num ? `<w:ind w:left="${b.indent}"/>` : '') + (b.jc ? `<w:jc w:val="${b.jc}"/>` : '')
  return `<w:p>${p && `<w:pPr>${p}</w:pPr>`}${runs}</w:p>`
}

export function toDocx(note: Note, pics: Pics): Uint8Array {
  const say = pick(note.lang)
  const rels: string[] = []
  const rel = (type: string, target: string, out = false) => {
    rels.push(`<Relationship Id="rId${rels.length + 3}" Type="${R}/${type}" Target="${x(target)}"${out ? ' TargetMode="External"' : ''}/>`)
    return `rId${rels.length + 2}`
  }
  const media: Record<string, Uint8Array> = {}
  const placed = new Map<string, string>()
  let drawings = 0
  /** Liste: 1 cu puncte, 2 căsuță goală, 3 căsuță bifată. Fiecare listă numerotată primește numărul ei, ca să înceapă de la capăt. */
  const ordered: { id: number; level: number; start: number }[] = []
  const notes: string[] = []
  const defs = new Map<string, Nodes[]>()
  for (const n of note.root.children) if (n.type === 'footnoteDefinition') defs.set(n.identifier, n.children)

  function picture(key: string, p: Pic, alt: string, scale = 1) {
    const ext = EXT[p.mime]
    if (!ext) return ''
    let id = placed.get(key)
    if (!id) {
      const name = `media/image${placed.size + 1}.${ext}`
      media[`word/${name}`] = p.data
      placed.set(key, (id = rel('image', name)))
    }
    let cx = p.width * 9525 * scale, cy = p.height * 9525 * scale
    const fit = Math.min(1, WIDE / cx, TALL / cy)
    cx = Math.max(1, Math.round(cx * fit))
    cy = Math.max(1, Math.round(cy * fit))
    const n = ++drawings
    return `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Image ${n}" descr="${x(alt)}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="Image ${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
  }
  const link = (href: string, runs: string) => `<w:hyperlink r:id="${rel('hyperlink', href, true)}">${runs}</w:hyperlink>`

  function inline(list: Nodes[], r: Run = {}): string {
    return list.map((n) => {
      const node = n as Nodes | WikiLink
      if (node.type === 'wikiLink') {
        const ref = refOf(node)
        const p = ref && pics.get(refKey(ref))
        const drawn = p && picture(refKey(ref), p, wikiText(node))
        return drawn || text(unseen(node, note.lang) ?? wikiText(node), r)
      }
      switch (node.type) {
        case 'text': return text(node.value, r)
        case 'strong': return inline(node.children, { ...r, b: true })
        case 'emphasis': return inline(node.children, { ...r, i: true })
        case 'delete': return inline(node.children, { ...r, strike: true })
        case 'inlineCode': return text(node.value, { ...r, style: 'CodeChar' })
        case 'break': return text('\n', r)
        case 'html': { const what = rawHtml(node.value); return what === 'none' ? '' : text(what === 'break' ? '\n' : node.value, r) }
        case 'link': {
          const href = safeHref(node.url)
          return href ? link(href, inline(node.children, { ...r, style: 'Hyperlink' })) : inline(node.children, r)
        }
        case 'image': {
          const ref = refOf(node)
          const p = ref && pics.get(refKey(ref))
          const { alt, scale } = imageText(node)
          const drawn = p && picture(refKey(ref), p, alt, scale)
          if (drawn) return drawn
          const what = `[${say('Imagine', 'Image')}${alt ? `: ${alt}` : ''}]`, href = safeHref(node.url)
          return href ? link(href, text(what, { ...r, style: 'Hyperlink' })) : text(what, r)
        }
        case 'footnoteReference': {
          if (!notes.includes(node.identifier)) notes.push(node.identifier)
          return text(`[${notes.indexOf(node.identifier) + 1}]`, { ...r, up: true })
        }
        default: return 'children' in node ? inline(node.children as Nodes[], r) : ''
      }
    }).join('')
  }

  function table(t: Table, indent: number) {
    const cols = Math.max(1, ...t.children.map((r) => r.children.length))
    const width = Math.floor((TEXT - indent) / cols)
    const side = (s: string) => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="B9C3CF"/>`
    const rows = t.children.map((row, i) => `<w:tr><w:trPr><w:cantSplit/>${i ? '' : '<w:tblHeader/>'}</w:trPr>${Array.from({ length: cols }, (_, c) => {
      const jc = t.align?.[c]
      return `<w:tc><w:tcPr><w:tcW w:w="${width}" w:type="dxa"/>${i ? '' : '<w:shd w:val="clear" w:color="auto" w:fill="EEF3FB"/>'}</w:tcPr>${para(inline(row.children[c]?.children ?? [], { b: !i }), { style: 'Cell', jc: jc === 'center' ? 'center' : jc === 'right' ? 'right' : undefined })}</w:tc>`
    }).join('')}</w:tr>`)
    // Paragraful gol de după: fără el, Word lipește două tabele vecine.
    return `<w:tbl><w:tblPr><w:tblW w:w="${width * cols}" w:type="dxa"/><w:tblInd w:w="${indent}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(side).join('')}</w:tblBorders><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${`<w:gridCol w:w="${width}"/>`.repeat(cols)}</w:tblGrid>${rows.join('')}</w:tbl><w:p/>`
  }

  function block(n: Nodes, at: { indent: number; style?: string; level: number }): string {
    const own = { style: at.style, indent: at.indent }
    switch (n.type) {
      case 'paragraph': return para(inline(n.children), own)
      case 'heading': return para(inline(n.children), { style: `Heading${n.depth}`, indent: at.indent })
      case 'code': return n.value.split('\n').map((l) => para(text(l, {}), { style: 'Code', indent: at.indent })).join('')
      case 'blockquote': return n.children.map((c) => block(c, { ...at, style: 'Quote', indent: at.indent + 360 })).join('')
      case 'thematicBreak': return para('', { style: 'Rule' })
      case 'table': return table(n, at.indent)
      case 'html': { const what = rawHtml(n.value); return what === 'none' ? '' : para(what === 'break' ? '' : text(n.value, {}), own) }
      case 'list': {
        const level = Math.min(8, at.level)
        let num = 1
        if (n.ordered) ordered.push({ id: (num = 4 + ordered.length), level, start: n.start ?? 1 })
        const indent = 720 * (level + 1)
        return n.children.map((item) => {
          const list = item.checked == null ? num : item.checked ? 3 : 2
          const [first, ...rest] = item.children
          const head = first?.type === 'paragraph' ? para(inline(first.children), { style: 'ListParagraph', num: [list, level] }) : para('', { style: 'ListParagraph', num: [list, level] }) + (first ? block(first, { ...at, indent, level: level + 1 }) : '')
          return head + rest.map((c) => block(c, { ...at, indent, level: level + 1 })).join('')
        }).join('')
      }
      default: return ''
    }
  }

  let body = para(text(note.title, {}), { style: 'Title' }) + note.root.children.map((n) => block(n, { indent: 0, level: 0 })).join('')
  if (notes.length) body += para('', { style: 'Rule' }) + notes.map((id, i) => para(text(`[${i + 1}] `, {}) + inline((defs.get(id) ?? []).flatMap((c) => ('children' in c ? (c.children as Nodes[]) : [])), {}))).join('')

  const document = `${HEAD}<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>${body}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`
  const content = `${HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${Object.entries(EXT).map(([type, e]) => `<Default Extension="${e}" ContentType="${type}"/>`).join('')}${['document.main', 'styles', 'numbering'].map((p) => `<Override PartName="/word/${p.split('.')[0]}.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.${p}+xml"/>`).join('')}<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`
  const files: Record<string, string> = {
    '[Content_Types].xml': content,
    '_rels/.rels': `${HEAD}<Relationships xmlns="${REL}"><Relationship Id="rId1" Type="${R}/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="${REL}/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`,
    'docProps/core.xml': `${HEAD}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:title>${x(note.title)}</dc:title><dc:language>${locale(note)}</dc:language></cp:coreProperties>`,
    'word/document.xml': document,
    'word/styles.xml': styles(locale(note)),
    'word/numbering.xml': numbering(ordered),
    'word/_rels/document.xml.rels': `${HEAD}<Relationships xmlns="${REL}"><Relationship Id="rId1" Type="${R}/styles" Target="styles.xml"/><Relationship Id="rId2" Type="${R}/numbering" Target="numbering.xml"/>${rels.join('')}</Relationships>`,
  }
  return zipSync({ ...Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])), ...media })
}

/** Limba în care Word verifică ortografia. Literele ă, ș, ț spun că textul e în română, oricare ar fi limba aplicației. */
const locale = (note: Note) => (note.lang === 'ro' || /[ășțĂȘȚ]/.test(note.title + JSON.stringify(note.root.children, ['value', 'children'])) ? 'ro-RO' : 'en-US')

function styles(lang: string) {
  const style = (id: string, name: string, pPr: string, rPr = '', type = 'paragraph') =>
    `<w:style w:type="${type}" w:styleId="${id}"><w:name w:val="${name}"/>${type === 'paragraph' && id !== 'Normal' ? '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/>' : ''}<w:qFormat/>${pPr && `<w:pPr>${pPr}</w:pPr>`}${rPr && `<w:rPr>${rPr}</w:rPr>`}</w:style>`
  const size = (n: number) => `<w:sz w:val="${n}"/><w:szCs w:val="${n}"/>`
  const mono = '<w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/>'
  const side = (s: string, color: string) => `<w:${s} w:val="single" w:sz="4" w:space="4" w:color="${color}"/>`
  return `${HEAD}<w:styles xmlns:w="${W}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/>${size(22)}<w:lang w:val="${lang}"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="140" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>${[
    style('Normal', 'Normal', ''),
    style('Title', 'Title', '<w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="6" w:color="14243A"/></w:pBdr><w:spacing w:after="240"/>', `<w:b/><w:color w:val="14243A"/>${size(44)}`),
    ...[32, 28, 26, 24, 22, 22].map((n, i) => style(`Heading${i + 1}`, `heading ${i + 1}`, `<w:keepNext/><w:keepLines/><w:spacing w:before="280" w:after="120"/><w:outlineLvl w:val="${i}"/>`, `<w:b/>${i > 3 ? '<w:i/>' : ''}<w:color w:val="14243A"/>${size(n)}`)),
    style('ListParagraph', 'List Paragraph', '<w:spacing w:after="60"/>'),
    style('Quote', 'Quote', `<w:pBdr><w:left w:val="single" w:sz="18" w:space="8" w:color="9DB0CC"/></w:pBdr>`, '<w:color w:val="3D5069"/>'),
    style('Code', 'Code', `<w:pBdr>${['top', 'left', 'bottom', 'right'].map((s) => side(s, 'D6DCE8')).join('')}</w:pBdr><w:shd w:val="clear" w:color="auto" w:fill="F4F6FA"/><w:spacing w:after="0" w:line="240" w:lineRule="auto"/>`, `${mono}<w:noProof/>${size(19)}`),
    style('Cell', 'Table Text', '<w:spacing w:after="0"/>'),
    style('Rule', 'Rule', '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="B9C3CF"/></w:pBdr>'),
    style('CodeChar', 'Code Char', '', `${mono}<w:shd w:val="clear" w:color="auto" w:fill="F4F6FA"/>`, 'character'),
    style('Hyperlink', 'Hyperlink', '', '<w:color w:val="1450B8"/><w:u w:val="single"/>', 'character'),
  ].join('')}</w:styles>`
}

function numbering(ordered: { id: number; level: number; start: number }[]) {
  const list = (id: number, fmt: (l: number) => string, mark: (l: number) => string) =>
    `<w:abstractNum w:abstractNumId="${id}">${Array.from({ length: 9 }, (_, l) => `<w:lvl w:ilvl="${l}"><w:start w:val="1"/><w:numFmt w:val="${fmt(l)}"/><w:lvlText w:val="${mark(l)}"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="${720 * (l + 1)}" w:hanging="360"/></w:pPr></w:lvl>`).join('')}</w:abstractNum>`
  const num = (id: number, of: number, more = '') => `<w:num w:numId="${id}"><w:abstractNumId w:val="${of}"/>${more}</w:num>`
  return `${HEAD}<w:numbering xmlns:w="${W}">${list(1, () => 'bullet', (l) => '•◦▪'[l % 3])}${list(2, () => 'bullet', () => '☐')}${list(3, () => 'bullet', () => '☒')}${list(4, (l) => ['decimal', 'lowerLetter', 'lowerRoman'][l % 3], (l) => `%${l + 1}.`)}${num(1, 1)}${num(2, 2)}${num(3, 3)}${ordered.map((o) => num(o.id, 4, `<w:lvlOverride w:ilvl="${o.level}"><w:startOverride w:val="${o.start}"/></w:lvlOverride>`)).join('')}</w:numbering>`
}
