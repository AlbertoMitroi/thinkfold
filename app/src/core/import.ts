import { EXT, FOLDERS, type Kind, clip, frontOf, key, nameOf, nameProblem, tooLong } from './doc'
import { t } from './lang'
import { bothNames, field, local } from './names'
import { ACCEPT, isOrders } from './sources'
import { type Conversation, exported } from './talks'

/** Ce s-a găsit în fișierele aduse de om, din orice aplicație: Obsidian, Notion, Thinkfold, ChatGPT, Claude. */
export interface Plan {
  docs: { kind: Kind; name: string; text: string; /** Locul lui, când nu e printre notițe. */ apart?: string }[]
  /** Originalele documentelor, dintr-o arhivă făcută de Thinkfold. */
  papers: { name: string; data: Uint8Array }[]
  images: { ref: string; name: string; data: Uint8Array }[]
  talks: Conversation[]
  skipped: number
}
export interface Given { path: string; data: Uint8Array }

/** Originalul unui document, într-o arhivă făcută de Thinkfold, cu nume noi sau vechi. */
const PAPER = /(?:^|\/)(?:Sources\/Originals|Surse\/Originale)\//
/** Un folder „Notes” sau „Notițe”, oriunde pe drum. */
const named = (...p: ('note' | 'board')[]) => p.flatMap(bothNames).join('|')
const PICTURE = /\.(png|jpe?g|gif|webp|avif)$/i
const file = (p: string) => p.slice(p.lastIndexOf('/') + 1)
/** Notion pune la sfârșitul fiecărui nume un cod de 32 de caractere. */
const bare = (n: string) => n.replace(/ [0-9a-f]{32}$/i, '')
export function fit(n: string) {
  let out = clip(bare(n.normalize('NFC')).replace(/[\\/:*?"<>|#^[\]\u0000-\u001f]+/g, '-').replace(/^\.+/, '').trim(), 120)
  while (tooLong(out)) out = clip(out, out.length - 1)
  return out.replace(/[. ]+$/, '') || t('Fără nume', 'Untitled')
}
const open = (s: string) => { try { return decodeURIComponent(s) } catch { return s } }

/** Cât se desface cel mult dintr-un import: o arhivă mică poate ascunde gigaocteți. */
const UNPACKED = 512 * 1024 * 1024
/** Deschide arhivele, și pe cele din arhive: Notion pune un zip în zip. */
export async function unpack(files: Given[], deep = 2, room = { left: UNPACKED }): Promise<Given[]> {
  if (!files.some((f) => /\.zip$/i.test(f.path)) || !deep) return files
  const { unzipSync } = await import('fflate')
  const out: Given[] = []
  for (const f of files) {
    if (!/\.zip$/i.test(f.path)) { out.push(f); continue }
    let inside
    try { inside = unzipSync(f.data, { filter: (z) => (room.left -= z.originalSize) >= 0 }) } catch { throw new Unreadable(file(f.path)) }
    if (room.left < 0) throw new Unreadable(file(f.path), t('Arhiva e prea mare după desfăcut.', 'The archive is too large once unpacked.'))
    out.push(...(await unpack(Object.entries(inside).map(([path, data]) => ({ path, data })), deep - 1, room)))
  }
  return out
}
export class Unreadable extends Error {
  constructor(name: string, why?: string) { super(why ?? t('Arhiva „{name}” nu s-a putut deschide.', 'The archive “{name}” couldn’t be opened.', { name })) }
}

/** Locul din folderul Thinkfold, când drumul îl spune: conversații, surse, calendar sau dosarele omului, ca o copie adusă înapoi să rămână așezată. */
function placeOf(path: string, kind: Kind, text: string) {
  const under = (p: 'talk' | 'source' | 'calendar') => bothNames(p).some((d) => ('/' + path).includes(`/${d}/`))
  // „Sources” sau „Chats” poate fi și folderul cuiva din altă aplicație: antetul scris de noi spune că e chiar al nostru.
  const front = kind === 'note' && (under('talk') || under('source') || under('calendar')) ? frontOf(text) : {}
  if (under('talk') && front.id !== undefined && field(front, 'source') !== undefined) return FOLDERS.talk
  if (under('source') && front.document !== undefined && field(front, 'added') !== undefined) return FOLDERS.source
  if (under('calendar') && field(front, 'kind') !== undefined && field(front, 'day') !== undefined) return FOLDERS.calendar
  const dir = path.match(new RegExp(`(?:^|/)((?:${named('note', 'board')})(?:/[^/]+)+)/[^/]+$`))?.[1]
  return dir && local(dir).split('/').map(fit).join('/')
}

export function plan(files: Given[]): Plan {
  const out: Plan = { docs: [], papers: [], images: [], talks: [], skipped: 0 }
  const used = new Set<string>()
  const utf = new TextDecoder()
  for (const f of files) {
    // Unele arhive scriu drumurile cu „./” în față; altfel punctul le-ar face ascunse.
    const path = f.path.replace(/\\/g, '/').replace(/^(\.\/)+/, '')
    if (path.endsWith('/') || path.split('/').some((p) => p.startsWith('.') || p === '__MACOSX')) continue
    const name = file(path)
    if (name === 'conversations.json') {
      try { out.talks.push(...exported(JSON.parse(utf.decode(f.data)))) } catch { out.skipped++ }
    } else if (PAPER.test(path.normalize('NFC'))) {
      if (ACCEPT.some((e) => name.toLowerCase().endsWith(e)) && !isOrders(name.replace(/\.[^.]*$/, ''))) out.papers.push({ name: name.normalize('NFC'), data: f.data })
      else out.skipped++
    }
    else if (PICTURE.test(name)) out.images.push({ ref: key(name), name, data: f.data })
    else if (/\.(md|markdown|txt)$/i.test(name) || name.endsWith(EXT.board)) {
      // Regulile pentru asistenți de la rădăcina unui folder nu sunt notițe. Cele din `Notes/` sunt ale omului.
      if (/^(AGENTS|CLAUDE)\.md$/.test(name) && !new RegExp(`(?:^|/)(?:${named('note')})/`).test(path.normalize('NFC'))) continue
      const kind: Kind = name.endsWith(EXT.board) ? 'board' : 'note'
      let stem = fit(name.replace(/\.(md|markdown|txt|excalidraw)$/i, ''))
      // Importat ca atare, ar deveni instrucțiuni pentru un asistent pornit în folder.
      if (kind === 'note' && isOrders(stem)) stem = `${stem} (${t('adus', 'imported')})`
      let n = stem
      for (let i = 2; used.has(kind + key(n)); i++) n = `${stem} ${i}`
      used.add(kind + key(n))
      const text = utf.decode(f.data).replace(/^\ufeff/, '')
      out.docs.push({ kind, name: nameProblem(n) ? t('Notiță adusă', 'Imported note') : n, text, apart: placeOf(path.normalize('NFC'), kind, text) })
    } else out.skipped++
  }
  return out
}

/** Legăturile din alte aplicații devin legături Thinkfold. `moved`: unde a ajuns fiecare imagine. */
export function relink(text: string, moved: Map<string, string>) {
  return text
    .replace(/!\[\[([^[\]|\n]{1,500})(?:\|[^[\]\n]{0,500})?\]\]/g, (all, ref) => { const to = moved.get(key(file(ref))); return to ? `![](${encodeURI(to)})` : all })
    .replace(/(!?)\[([^[\]\n]{0,1000})\]\(<?([^)>\n]{1,2000}?)>?\)/g, (all, pic, label, ref) => {
      if (/^[a-z][a-z+.-]*:/i.test(ref)) return all
      const name = file(open(ref).split('#')[0])
      if (pic) { const to = moved.get(key(name)); return to ? `![${label}](${encodeURI(to)})` : all }
      if (!/\.md$/i.test(name)) return all
      const to = fit(nameOf(name))
      return key(to) === key(label) || !label ? `[[${to}]]` : `[[${to}|${label}]]`
    })
}
