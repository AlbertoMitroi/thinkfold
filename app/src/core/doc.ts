import { type Entry, readEntry } from './calendar'
import { t } from './lang'
import { FOLDERS, field } from './names'
import { parse } from 'yaml'

export { FOLDERS }

export type Kind = 'note' | 'board'

/** Un fișier din folderul de notițe, așa cum îl vede interfața. */
export interface Item {
  path: string
  name: string
  kind: Kind
  mtime: number
  /** Țintele legăturilor, exact cum sunt scrise în fișier. */
  links: string[]
  aliases: string[]
  excerpt: string
  /** Sarcinile nebifate. */
  todos: Todo[]
  /** Etichetele, fără #, așa cum sunt scrise prima dată. */
  tags: string[]
  pinned: boolean
  /** Doar pentru o conversație adusă din altă parte. */
  talk?: Talk
  /** Doar pentru un document adus. */
  source?: Source
  /** Doar pentru o intrare din `Calendar/`. */
  cal?: Entry
}

/** `at` e rândul din fișier. */
export interface Todo { at: number; text: string }
export interface Talk { id: string; source: string; project: string }
/** Un document adus de om. `file` e numele lui dinainte, `pages` e 0 când documentul nu are pagini. */
export interface Source { file: string; pages: number; added: string; words: number; chars: number }

export interface Doc {
  text: string
  hash: string
}

export const EXT: Record<Kind, string> = { note: '.md', board: '.excalidraw' }

const LINK = /(!?)\[\[([^[\]\n|]+?)(?:\\?\|([^[\]\n]*))?\]\]/g
const FRONT = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/

/** Ziua, ca în numele fișierelor din `Days`. */
export const today = (d = new Date()) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
/** O zi care chiar există, scrisă AAAA-LL-ZZ. */
export const isDay = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d)
export const key = (s: string) => s.normalize('NFC').trim().toLowerCase()
/** Rândurile goale de la sfârșit, pe care editorul le scrie ca <br />, nu au ce căuta în fișier. */
export const trimEnd = (md: string) => md.replace(/(?:(?:^|\n+)<br \/>)+\s*$/, (m) => (m.startsWith('<') ? '' : '\n'))

/** Fără diacritice și majuscule, doar pentru căutare. */
export const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase().replace(/ı/g, 'i').replace(/ł/g, 'l')

/** Chineza și japoneza nu pun spații între cuvinte: acolo le desparte `Intl.Segmenter`. */
const UNSPACED = /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u
let segmenter: Intl.Segmenter | undefined
const segments = (s: string) => (segmenter ??= new Intl.Segmenter('ja', { granularity: 'word' })).segment(s)
export function countWords(text: string): number {
  if (!UNSPACED.test(text)) return text.split(/\s+/).filter(Boolean).length
  let n = 0
  for (const s of segments(text)) if (s.isWordLike) n++
  return n
}
/** Bucățile unui nume între care se poate rupe rândul. Puse cap la cap dau textul întreg. */
export function pieces(text: string): string[] {
  const out: string[] = []
  for (const part of text.match(/\s*\S+/g) ?? []) {
    if (!UNSPACED.test(part)) { out.push(part); continue }
    let open = true
    for (const { segment, isWordLike } of segments(part)) {
      const opens = /^[\s「『（《【“‘(]+$/.test(segment)
      // Punctuația rămâne lângă cuvântul de dinainte, iar ce deschide lângă cel de după.
      if (out.length && (open ? out[out.length - 1].match(/^[\s「『（《【“‘(]+$/) : !isWordLike && !opens)) out[out.length - 1] += segment
      else out.push(segment)
      open = opens
    }
  }
  return out
}

export const kindOf = (path: string): Kind | null =>
  path.endsWith(EXT.note) ? 'note' : path.endsWith(EXT.board) ? 'board' : null
/** Scris de om, nu adus: nici conversație veche, nici document. */
export const written = (i: Pick<Item, 'talk' | 'source'>) => !i.talk && !i.source
/** Primele `n` caractere, fără să rupă un emoji în două: o jumătate de pereche strică numele fișierului și JSON-ul. */
export const clip = (s: string, n: number) => s.slice(0, n).replace(/[\ud800-\udbff]$/, '')
/** Un nume de fișier are loc pentru 255 de octeți pe Linux; lăsăm loc pentru extensie și sufixe. */
export const tooLong = (name: string) => name.length > 120 || new TextEncoder().encode(name).length > 240

export const nameOf = (path: string) => path.slice(path.lastIndexOf('/') + 1).replace(/\.(md|excalidraw)$/, '')

/** Motivul pentru care un nume nu poate fi folosit, sau null dacă e bun. */
export function nameProblem(name: string): string | null {
  const n = name.trim()
  if (!n) return t('Numele e gol.', 'The name is empty.')
  if (tooLong(n)) return t('Numele e prea lung (cel mult 120 de caractere).', 'The name is too long (120 characters at most).')
  if (n.startsWith('.')) return t('Numele nu poate începe cu punct.', 'The name can’t start with a dot.')
  if (/[\\/:*?"<>|#^[\]\u0000-\u001f]/.test(n)) return t('Numele nu poate conține \\ / : * ? " < > | # ^ [ ].', 'The name can’t contain \\ / : * ? " < > | # ^ [ ].')
  // Windows nu poate face fișiere cu numele astea, iar folderul poate ajunge și acolo.
  if (/^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n)) return t('„{name}” e un nume rezervat de Windows. Alege altul.', '“{name}” is a name Windows keeps for itself. Choose another one.', { name: n })
  if (n.endsWith('.')) return t('Numele nu se poate termina cu punct.', 'The name can’t end with a dot.')
  if (n.toLowerCase() === 'node_modules') return t('Numele ăsta e folosit de alte programe. Alege altul.', 'Other programs use this name. Choose another one.')
  return null
}

/** Acoperă codul cu spații, ca legăturile din exemple de cod să nu conteze. Lungimea rămâne aceeași. */
export function maskCode(text: string) {
  const blank = (s: string) => s.replace(/[^\n]/g, ' ')
  return text
    .replace(/^([ \t]*)(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^[ \t]*\2[`~]*[ \t]*$|(?![\s\S]))/gm, blank)
    .replace(/(?<!`)(`+)(?!`)([^\n]*?[^`\n])\1(?!`)/g, blank)
}

export function extractLinks(text: string): string[] {
  const out = new Set<string>()
  for (const m of maskCode(text).matchAll(LINK)) out.add(m[2].trim())
  return [...out]
}

/** Schimbă ținta legăturilor care duc spre un fișier redenumit; restul textului rămâne neatins. */
export function retarget(text: string, hits: (target: string) => boolean, name: string) {
  let out = ''
  let at = 0
  for (const m of maskCode(text).matchAll(LINK)) {
    const raw = m[2]
    if (!hits(raw.trim())) continue
    const start = m.index + m[1].length + 2
    const [, ext = '', anchor = ''] = raw.trim().match(/^[^#]*?(\.md|\.excalidraw)?(#.*)?$/) ?? []
    out += text.slice(at, start) + name + ext + anchor
    at = start + raw.length
  }
  return out + text.slice(at)
}

export interface Parts {
  /** Antetul YAML și titlul care repetă numele fișierului, păstrate literal. */
  head: string
  body: string
}

export function splitDoc(text: string, name: string): Parts {
  const front = text.match(FRONT)?.[0] ?? ''
  const rest = text.slice(front.length)
  // Fără `+?` urmat de spații: pe un rând cu multe spații ar merge pătratic.
  const h1 = rest.match(/^\s*# +([^\n]*)(?:\n\s*|$)/)
  const head = front + (h1 && key(h1[1]) === key(name) ? h1[0] : '')
  return { head, body: text.slice(head.length) }
}

export function retitle(text: string, from: string, to: string) {
  const { head, body } = splitDoc(text, from)
  const front = head.match(FRONT)?.[0] ?? ''
  const h1 = head.slice(front.length)
  return h1 ? front + h1.replace(/# +[^\n]+?(?=[ \t]*(?:\r?\n|$))/, () => '# ' + to) + body : text
}

type Front = Record<string, unknown>
export function frontOf(text: string): Front {
  const front = text.match(FRONT)?.[0]
  if (!front) return {}
  try {
    const f = parse(front.replace(/^---\r?\n|---\s*$/g, ''))
    return f && typeof f === 'object' && !Array.isArray(f) ? (f as Front) : {}
  } catch {
    return {}
  }
}
const strings = (a: unknown) => (Array.isArray(a) ? a : a ? [a] : []).filter((x) => typeof x === 'string')

/** Pune, schimbă sau scoate (cu `null`) un rând simplu din antetul YAML. Restul antetului rămâne literal. */
export function setFront(text: string, name: string, value: string | null) {
  const front = text.match(FRONT)?.[0] ?? ''
  const nl = front.includes('\r\n') ? '\r\n' : '\n'
  const line = new RegExp(`^${name}:[^\\n]*\\r?\\n`, 'm')
  const put = value === null ? '' : `${name}: ${value}${nl}`
  if (!front) return put ? `---\n${put}---\n\n${text}` : text
  const next = line.test(front) ? front.replace(line, () => put) : front.replace(/^---\r?\n/, (m) => m + put)
  const rest = text.slice(front.length)
  return /^---\r?\n---/.test(next) ? rest.replace(/^\r?\n/, '') : next + rest
}

const TODO = /^(\s*[-*+] \[)([ xX])(\] +)(\S.*)$/
const todosOf = (text: string): Todo[] =>
  maskCode(text).split('\n').flatMap((l, at) => {
    const m = l.replace(/\r$/, '').match(TODO)
    const what = m?.[2] === ' ' && excerptOf(m[4])
    return what ? [{ at, text: what }] : []
  })

/** Bifează sau debifează o sarcină. Dacă rândul s-a mutat, îl caută după text. `null`: nu mai există. */
export function check(text: string, todo: Todo, done: boolean): string | null {
  const rows = text.split('\n')
  const seen = maskCode(text).split('\n')
  const fits = (i: number) => {
    const m = seen[i]?.replace(/\r$/, '').match(TODO)
    return !!m && (m[2] === ' ') === done && excerptOf(m[4]) === todo.text
  }
  const at = fits(todo.at) ? todo.at : rows.findIndex((_, i) => fits(i))
  if (at < 0) return null
  rows[at] = rows[at].replace(/^(\s*[-*+] \[)[ xX]\]/, (_, a) => `${a}${done ? 'x' : ' '}]`)
  return rows.join('\n')
}

export const TAG = /(^|\s)\\?#([\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_/-]*)/gu
/** `#123` și `#ff8800` nu sunt etichete. */
export const isTag = (t: string) => /\p{L}/u.test(t) && !(/\d/.test(t) && /^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(t))
/** Editorul scrie `\#etichetă` la început de rând, ca să nu pară titlu. Fără spațiu după #, nu e niciodată titlu. */
export function bareTags(md: string) {
  let out = ''
  let at = 0
  for (const m of maskCode(md).matchAll(/(^|\s)\\#(?=[\p{L}\p{M}\p{N}_])/gu)) { const i = m.index + m[1].length; out += md.slice(at, i); at = i + 1 }
  return out + md.slice(at)
}
/** Etichetele din antet și din text, o singură dată fiecare. */
function tagsOf(text: string, front: Front) {
  const out = new Map<string, string>()
  const add = (t: string) => { const c = t.replace(/^#/, '').replace(/[/-]+$/, '').trim(); if (c && isTag(c) && !out.has(plain(c))) out.set(plain(c), c) }
  strings(front.tags).flatMap((t) => t.split(/[,\s]+/)).forEach(add)
  for (const m of maskCode(text.replace(FRONT, '')).matchAll(TAG)) add(m[2])
  return [...out.values()]
}

/** Bucata din jurul unui cuvânt găsit: începe la un cuvânt întreg și nu arată semnele de Markdown. */
export function around(text: string, at: number) {
  let from = Math.max(0, at - 50)
  const link = text.lastIndexOf('[[', from)
  if (link >= 0 && from - link < 200 && !text.slice(link, from).includes(']]')) from = link
  else if (from > 0) from += Math.max(0, text.slice(from, at).search(/\s/) + 1)
  return clip(text.slice(from), 170)
    .replace(LINK, (_, embed, target, alias) => (embed ? '' : alias || target))
    .replace(/^\s*[-*+] (?:\[[ xX]\] )?/gm, '')
    .replace(/!?\[\[|\]\]|[*_`#>]/g, '').replace(/\s+/g, ' ').trim()
}

const excerptOf = (body: string) =>
  body
    // Liniile care despart tabelele și secțiunile nu spun nimic.
    .replace(/^[|:\- \t]+$/gm, (l) => (l.includes('---') ? '' : l))
    .replace(LINK, (_, embed, target, alias) => (embed ? '' : alias || target))
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s*(?:#{1,6}|>|[-*+](?: \[[ x]\])?|\d+\.)\s+/gm, '')
    .replace(/[*_`~|\\]|<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 220)
    .replace(/[\ud800-\udbff]$/, '')

/** Textul scris pe o planșă, pentru legături și căutare. */
export function boardText(json: string): string {
  try {
    const els = (JSON.parse(json) as { elements?: { type: string; text?: string; originalText?: string; isDeleted?: boolean }[] }).elements
    return (els ?? []).filter((e) => e.type === 'text' && !e.isDeleted).map((e) => e.originalText ?? e.text ?? '').join('\n')
  } catch {
    return ''
  }
}

export const readable = (path: string, text: string) => (kindOf(path) === 'board' ? boardText(text) : text)

export function describe(path: string, raw: string, mtime: number): Item {
  const kind = kindOf(path) ?? 'note'
  const name = nameOf(path)
  const text = readable(path, raw)
  const front = kind === 'note' ? frontOf(text) : {}
  const talk = path.startsWith(FOLDERS.talk + '/')
  const source = path.startsWith(FOLDERS.source + '/') && kind === 'note'
  // Un document vine din afară: ce scrie în el nu e legătura, eticheta sau sarcina omului.
  if (source) {
    const body = splitDoc(text, name).body
    return {
      path, name, kind, mtime, links: [], aliases: [], todos: [], tags: [], pinned: false, excerpt: excerptOf(body.slice(0, 2000)),
      source: { file: String(front.document ?? name), pages: Number(field(front, 'pages')) || 0, added: String(field(front, 'added') ?? ''), words: countWords(body), chars: body.length },
    }
  }
  return {
    path, name, kind, mtime,
    links: extractLinks(text),
    aliases: strings(front.aliases),
    // O conversație e istorie: ce s-a promis acolo nu e o sarcină de azi, iar # din cod nu e o etichetă.
    todos: kind === 'note' && !talk ? todosOf(text) : [],
    tags: tagsOf(talk ? text.match(FRONT)?.[0] ?? '' : text, front),
    pinned: front.pinned === true || front.fixat === true,
    ...(kind === 'note' && path.startsWith(FOLDERS.calendar + '/') && { cal: readEntry(front) }),
    ...(talk && { talk: { id: String(front.id ?? ''), source: String(field(front, 'source') ?? ''), project: String(field(front, 'project') ?? '') } }),
    excerpt: excerptOf(kind === 'note' ? splitDoc(text, name).body : text),
  }
}
