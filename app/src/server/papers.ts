import { ACCEPT } from '../core/sources'
import { t } from '../core/lang'
import { VaultError } from '../core/vault'

/** Textul unui document, citit pe calculatorul omului. Nimic nu pleacă nicăieri. */
export interface Paper { text: string; pages: number; /** Fișierul e deja text, deci nu mai are rost păstrat și originalul. */ plain: boolean }
const MAX = 100 * 1024 * 1024
/** Plafoane: un fișier mic poate desfăcea în ceva uriaș și ține serverul ocupat. O carte groasă are câteva milioane de caractere. */
const CHARS = 8_000_000, PAGES = 2000, UNPACKED = 64 * 1024 * 1024
const long = () => new VaultError(413, t('Documentul are prea mult text. Împarte-l în mai multe fișiere.', 'The document has too much text. Split it into several files.'))
const manyPages = () => new VaultError(413, t(`Documentul are peste ${PAGES} de pagini. Împarte-l.`, `The document has more than ${PAGES} pages. Split it.`))
const bad = (why: string) => new VaultError(415, why)
const sheet = (n: number, text: string) => `### ${t('Pagina', 'Page')} ${n}\n\n${text || t('Fără text pe pagina asta.', 'No text on this page.')}`

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-', hellip: '...', bdquo: '„', rdquo: '”', ldquo: '“', rsquo: '’', lsquo: '‘', laquo: '«', raquo: '»', euro: '€', copy: '©', bull: '•' }
const char = (n: number) => (n > 0 && n < 0x110000 && !(n >= 0xd800 && n < 0xe000) ? String.fromCodePoint(n) : '')
const entities = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e: string) => (e[0] === '#' ? char(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : NAMED[e.toLowerCase()] ?? all))
// Rând cu rând: `[ \t]+$` pe un șir lung de spații merge pătratic.
const tidy = (s: string) => s.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trimEnd()).join('\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/\n{3,}/g, '\n\n').trim()

/** Un tabel Markdown. Prima linie devine capul lui. */
function table(rows: string[][]) {
  // Nu `Math.max(...)`: pe zeci de mii de rânduri depășește stiva.
  const wide = rows.reduce((n, r) => Math.max(n, r.length), 0)
  if (wide * rows.length > 1_000_000) throw long()
  const one = (s: string) => (s.includes('\n') ? s.split('\n').map((x) => x.trim()).filter(Boolean).join(' ') : s)
  const row = (r: string[]) => `| ${Array.from({ length: wide }, (_, i) => one(r[i] ?? '').replace(/\|/g, '\\|')).join(' | ')} |`
  return [row(rows[0]), `|${' --- |'.repeat(wide)}`, ...rows.slice(1).map(row)].join('\n')
}

/** Părțile text dintr-un fișier Office, care e o arhivă. Mărimea se verifică înainte de desfăcut. */
async function parts(data: Uint8Array, want: RegExp) {
  const { unzipSync, strFromU8 } = await import('fflate')
  let total = 0
  const files = unzipSync(data, { filter: (f) => { if (!want.test(f.name)) return false; total += f.originalSize; if (total > UNPACKED) throw bad(t('Documentul e prea mare.', 'The document is too large.')); return true } })
  return Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strFromU8(v)]))
}
const attr = (tag: string, name: string) => tag.match(new RegExp(`(?:^|\\s)${name}="([^"]*)"`))?.[1]

function word(xml: string, styles: string) {
  // Numele stilului de titlu e tradus în Word-ul românesc („Titlu1”), dar cel din spate e mereu „heading 1”.
  const heads = new Map<string, number>()
  for (const s of styles.split('<w:style ').slice(1)) {
    const id = attr(s.slice(0, s.indexOf('>')), 'w:styleId')
    const n = s.match(/<w:name w:val="([^"]+)"/)?.[1].match(/^(?:heading (\d)|title)$/i)
    if (id && n) heads.set(id, Number(n[1] ?? 1))
  }
  const out: string[] = []
  const rows: string[][][] = []
  const cells: string[][] = []
  let text = '', head = 0, list = -1, skip = 0, on = false
  const put = (s: string) => { if (cells.length) cells.at(-1)!.push(s); else out.push(s) }
  // `(?![\w:])` și `[^<>]`: fără ele, un „<” rămas deschis face căutarea pătratică.
  for (const m of xml.matchAll(/<(\/?)([\w:]+)(?![\w:])([^<>]*?)(\/?)>|([^<]+)/g)) {
    const [, close, tag, more, self, raw] = m
    if (raw !== undefined) { if (on && !skip) text += entities(raw); continue }
    // Aceeași casetă de text apare și în varianta pentru programe vechi.
    if (tag === 'mc:Fallback') { if (!self) skip += close ? -1 : 1; continue }
    if (skip) continue
    if (tag === 'w:t') on = !close && !self
    else if (close) {
      if (tag === 'w:p') { const t = text.trim().replace(/^[•▪◦‣●]\s*/, '- '); if (t) put(cells.length ? t : head ? `${'#'.repeat(Math.min(6, head + 1))} ${t}` : list >= 0 ? `${'  '.repeat(list)}- ${t}` : t); text = '' }
      else if (tag === 'w:tc') { const c = cells.pop(); rows.at(-1)?.at(-1)?.push(c?.join(' ') ?? '') }
      else if (tag === 'w:tbl') { const r = rows.pop()?.filter((x) => x.some(Boolean)) ?? []; if (r.length) put(cells.length ? r.map((x) => x.join(' ')).join(' ') : table(r)) }
    } else if (tag === 'w:p') { text = ''; head = 0; list = -1 }
    else if (tag === 'w:pStyle') head = heads.get(attr(more, 'w:val') ?? '') ?? 0
    else if (tag === 'w:numPr') list = Math.max(0, list)
    else if (tag === 'w:ilvl') list = Math.min(6, Number(attr(more, 'w:val')) || 0)
    else if (tag === 'w:tab') text += ' '
    else if (tag === 'w:br' || tag === 'w:cr') text += '\n'
    // Tabele în tabele, la nesfârșit, ar lipi același text de prea multe ori.
    else if (tag === 'w:tbl') { if (rows.push([]) > 20) throw long() }
    else if (tag === 'w:tr') rows.at(-1)?.push([])
    else if (tag === 'w:tc' && !self) cells.push([])
  }
  // Lipite la sfârșit: o expresie pe tot textul de până atunci ar face lista lungă pătratică.
  const item = (s: string) => /^\s*- /.test(s)
  return out.map((l, i) => (i ? (item(l) && item(out[i - 1].slice(out[i - 1].lastIndexOf('\n') + 1)) ? '\n' : '\n\n') : '') + l).join('')
}

function slides(files: Record<string, string>) {
  const n = (f: string) => Number(f.match(/(\d+)\.xml$/)?.[1])
  // Tăiat la închidere: un `<a:p[\s\S]*?</a:p>` cu multe paragrafe neînchise merge pătratic.
  const paragraphs = (xml: string) => xml.split('</a:p>').slice(0, -1).flatMap((c) => { const at = c.search(/<a:p[ >]/); return at < 0 ? [] : [c.slice(at)] })
  return Object.keys(files).sort((a, b) => n(a) - n(b)).map((f) => paragraphs(files[f]).map((p) => entities([...p.matchAll(/<a:t>([^<]*)<\/a:t>|<a:br/g)].map((t) => t[1] ?? '\n').join('')).trim()).filter(Boolean).join('\n\n'))
}

const SKIPPED = new Set(['script', 'style', 'head', 'noscript', 'template', 'svg'])
const BLOCKS = /^(p|div|section|article|header|footer|main|table|ul|ol|blockquote|pre|h[1-6]|hr|figure|figcaption|dl|dt|dd)$/
function mark(close: string, tag: string) {
  if (!close && /^h[1-6]$/.test(tag)) return `\n\n${'#'.repeat(Math.min(6, Number(tag[1]) + 1))} `
  if (tag === 'li') return close ? '' : '\n- '
  if (close && (tag === 'td' || tag === 'th')) return ' | '
  if ((!close && tag === 'br') || (close && tag === 'tr')) return '\n'
  return BLOCKS.test(tag) ? '\n\n' : ''
}
/** O singură trecere prin pagină, cu `indexOf`: expresiile cu închidere lipsă merg pătratic. */
function page(html: string) {
  const s = html.replace(/\s+/g, ' ')
  let out = '', at = 0
  /** Elemente fără închidere: nu le mai căutăm a doua oară. */
  const open = new Set<string>()
  for (let lt; (lt = s.indexOf('<', at)) >= 0;) {
    out += s.slice(at, lt)
    if (s.startsWith('<!--', lt)) { const end = s.indexOf('-->', lt + 4); at = end < 0 ? s.length : end + 3; continue }
    const gt = s.indexOf('>', lt + 1)
    if (gt < 0) { at = lt; break }
    const [, close = '', name = ''] = s.slice(lt + 1, Math.min(gt, lt + 20)).match(/^(\/?)([a-z][a-z0-9]*)/i) ?? []
    const tag = name.toLowerCase()
    at = gt + 1
    if (!close && SKIPPED.has(tag) && !open.has(tag)) {
      const end = new RegExp(`</${tag} ?>`, 'gi')
      end.lastIndex = at
      if (end.test(s)) { at = end.lastIndex; continue }
      open.add(tag)
    }
    out += mark(close, tag)
  }
  return entities(out + s.slice(at)).split('\n').map((l) => l.replace(/ +/g, ' ').trim()).join('\n')
}

interface Piece { str?: string; hasEOL?: boolean; transform?: number[]; width?: number; height?: number }
/** Rândurile unei pagini PDF, puse la loc în paragrafe: fișierul ține doar bucăți de text și unde stau. */
export function flow(items: Piece[]) {
  const lines: { text: string; y: number; h: number; end: number }[] = []
  let text = '', blank = true, y = 0, h = 0, end = 0
  const push = () => { if (!blank) lines.push({ text: text.replace(/\s+/g, ' ').trim(), y, h: h || 10, end }); text = ''; blank = true; h = 0; end = 0 }
  for (const i of items) {
    if (i.str) { if (blank) y = i.transform?.[5] ?? 0; h = Math.max(h, i.height ?? 0); end = Math.max(end, (i.transform?.[4] ?? 0) + (i.width ?? 0)); text += i.str; blank &&= !/\S/.test(i.str) }
    if (i.hasEOL) push()
  }
  push()
  const edge = lines.reduce((n, l) => Math.max(n, l.end), 0)
  // Bucăți lipite la sfârșit: `$` și `slice` pe un text care tot crește merg pătratic.
  const out: string[] = []
  lines.forEach((l, i) => {
    const was = lines[i - 1]
    if (!was) out.push(l.text)
    // Un gol mai mare decât un rând, o listă sau o întoarcere în sus (altă coloană) încep alt paragraf.
    else if (was.y - l.y > Math.max(was.h, l.h) * 1.75 || was.y - l.y < -l.h || Math.abs(was.h - l.h) > 1.5) out.push('\n\n' + l.text)
    else if (/^([•▪◦‣●-]|\d+[.)])\s/.test(l.text)) out.push('\n' + l.text)
    else if (/\p{L}-$/u.test(out[out.length - 1].slice(-3)) && /^\p{Ll}/u.test(l.text)) { out[out.length - 1] = out[out.length - 1].slice(0, -1); out.push(l.text) }
    // Un rând care se oprește mult înainte de margine a terminat ce avea de zis: o listă, un tabel, un paragraf.
    else out.push((was.end < edge * 0.8 ? '\n' : ' ') + l.text)
  })
  return out.join('').replace(/^[•▪◦‣●]\s*/gm, '- ')
}
async function pdf(data: Uint8Array): Promise<Paper> {
  const { getDocumentProxy } = await import('unpdf')
  let doc
  // pdf.js își ia octeții cu totul, iar noi mai avem nevoie de ei pentru original.
  try { doc = await getDocumentProxy(data.slice(), { isEvalSupported: false, verbosity: 0 } as object) } catch (e) {
    throw bad(/password/i.test(String(e)) ? t('PDF-ul are parolă. Salvează-l fără parolă și adu-l din nou.', 'The PDF has a password. Save it without one and add it again.') : t('PDF-ul nu se poate deschide. Poate e stricat.', 'The PDF can\'t be opened. It may be damaged.'))
  }
  if (doc.numPages > PAGES) throw manyPages()
  const out: string[] = []
  let any = false, chars = 0
  for (let n = 1; n <= doc.numPages; n++) {
    const p = await doc.getPage(n)
    const text = flow((await p.getTextContent()).items as Piece[])
    p.cleanup()
    if (text) any = true
    if ((chars += text.length) > CHARS) throw long()
    out.push(sheet(n, text))
  }
  await doc.loadingTask?.destroy()
  if (!any) throw bad(t('PDF-ul are doar imagini, fără text. Treci-l întâi printr-un program de recunoaștere a textului (OCR).', 'The PDF has only images, no text. Run it through text recognition (OCR) first.'))
  return { text: out.join('\n\n'), pages: out.length, plain: false }
}

export async function readPaper(name: string, data: Uint8Array): Promise<Paper> {
  if (data.length > MAX) throw new VaultError(413, t('Documentul depășește 100 MB.', 'The document is over 100 MB.'))
  const ext = name.toLowerCase().match(/\.[a-z]+$/)?.[0] ?? ''
  const broken = (e: unknown) => { throw e instanceof VaultError ? e : bad(t('Documentul nu se poate deschide. Poate e stricat sau are parolă.', 'The document can\'t be opened. It may be damaged or have a password.')) }
  let out: Paper
  if (ext === '.pdf') out = await pdf(data)
  else if (ext === '.docx') {
    const f = await parts(data, /^word\/(document|styles|footnotes)\.xml$/).catch(broken) as Record<string, string>
    if (!f['word/document.xml']) throw bad(t('Documentul nu se poate deschide. Poate e stricat sau are parolă.', 'The document can\'t be opened. It may be damaged or have a password.'))
    const notes = f['word/footnotes.xml'] ? word(f['word/footnotes.xml'], '') : ''
    out = { text: word(f['word/document.xml'], f['word/styles.xml'] ?? '') + (notes && `\n\n## ${t('Note de subsol', 'Footnotes')}\n\n${notes}`), pages: 0, plain: false }
  } else if (ext === '.pptx') {
    const files = await parts(data, /^ppt\/slides\/slide\d+\.xml$/).catch(broken) as Record<string, string>
    if (Object.keys(files).length > PAGES) throw manyPages()
    const all = slides(files)
    out = { text: all.some(Boolean) ? all.map((x, i) => sheet(i + 1, x)).join('\n\n') : '', pages: all.length, plain: false }
  } else if (ACCEPT.includes(ext)) {
    let text: string
    if (data.length > 4 * CHARS) throw long()
    try { text = new TextDecoder('utf-8', { fatal: true }).decode(data) } catch { text = new TextDecoder(data[0] === 0xff && data[1] === 0xfe ? 'utf-16le' : 'windows-1250').decode(data) }
    const web = ext.startsWith('.htm')
    out = { text: web ? page(text) : text.replace(/^\ufeff/, ''), pages: 0, plain: !web }
  } else throw bad(/^\.(xlsx?|ods|numbers)$/.test(ext) ? t('Tabelele le citesc doar ca CSV. Salvează-l așa și adu-l din nou.', 'I read spreadsheets only as CSV. Save it that way and add it again.') : ext === '.doc' || ext === '.odt' || ext === '.rtf' || ext === '.pages' ? t('Salvează-l ca Word (.docx) sau PDF și adu-l din nou.', 'Save it as Word (.docx) or PDF and add it again.') : t('Citesc doar PDF, Word (.docx), PowerPoint (.pptx), HTML, Markdown, text și CSV.', 'I read only PDF, Word (.docx), PowerPoint (.pptx), HTML, Markdown, text and CSV.'))
  if (out.text.length > CHARS) throw long()
  out.text = tidy(out.text)
  if (!out.text) throw bad(t('Documentul nu are text.', 'The document has no text.'))
  return out
}
