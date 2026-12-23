import type { Image, Nodes, Root } from 'mdast'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import { unified } from 'unified'
import { visit } from 'unist-util-visit'
import { splitDoc, trimEnd } from '../doc'
import { type Lang, pick } from '../lang'
import { type WikiLink, wikiRemark } from '../wiki-remark'

/** O notiță citită o singură dată, pentru toate formatele. */
export interface Note { title: string; root: Root; lang: Lang }

/** Ce cere o notiță din afara ei. `target` e calea unei imagini sau numele scris în `![[...]]`. */
export interface Ref { kind: 'image' | 'board'; target: string }
/** Ce a găsit cel care exportă. `width` și `height` sunt mărimea la care se arată, în pixeli. */
export interface Pic { data: Uint8Array; mime: string; width: number; height: number }
export type Load = (ref: Ref) => Promise<Pic | null>
export type Pics = Map<string, Pic>

const PICTURE = /\.(png|jpe?g|gif|webp|avif)$/i
const read = unified().use(remarkParse).use(remarkGfm).use(wikiRemark)

export function parseNote(name: string, text: string, title = name, lang: Lang = 'ro'): Note {
  const body = trimEnd(splitDoc(text, name).body)
  const root = read.runSync(read.parse(body)) as Root
  // Legăturile și imaginile „cu referință” devin obișnuite, ca fiecare format să știe de un singur fel.
  const defs = new Map<string, { url: string; title?: string | null }>()
  visit(root, 'definition', (d) => void defs.set(d.identifier, d))
  visit(root, (n) => {
    if (n.type !== 'linkReference' && n.type !== 'imageReference') return
    const d = defs.get(n.identifier)
    Object.assign(n, { type: n.type === 'linkReference' ? 'link' : 'image', url: d?.url ?? '', title: d?.title })
  })
  return { title, root, lang }
}

/** Doar ce e sigur de apăsat. `javascript:`, `data:`, `file:` și restul rămân text. */
export function safeHref(url: string): string | null {
  const u = url.trim()
  if (!/^(https?|mailto|tel):/i.test(u)) return null
  try { return new URL(u).href } catch { return null }
}

/** Numele pe care îl citește omul în locul unei `[[legături]]`. */
export const wikiText = (n: WikiLink) => n.alias ?? n.target.replace(/\.excalidraw$/i, '').replace(/#/, ' · ')

export function refOf(n: Image | WikiLink): Ref | null {
  if (n.type === 'wikiLink') {
    if (!n.embed || /\.md$/i.test(n.target)) return null
    return { kind: PICTURE.test(n.target) ? 'image' : 'board', target: n.target }
  }
  const url = n.url.trim()
  if (url.startsWith('data:')) return { kind: 'image', target: url }
  // O imagine de pe alt site nu se cere: site-ul ar afla că ai exportat notița.
  if (!url || /^([a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) return null
  let path = url
  try { path = decodeURI(url) } catch {}
  return { kind: 'image', target: path.replace(/^(\.{0,2}\/)+/, '') }
}
export const refKey = (r: Ref) => r.kind + ' ' + r.target
/** Ce scrie în locul unei imagini sau al unei planșe care nu s-a putut pune. `null`: e doar numele unei notițe. */
export function unseen(n: WikiLink, lang: Lang): string | null {
  const r = refOf(n)
  if (!r || !/\.[a-z]+$/i.test(n.target)) return null
  return r.kind === 'board' ? `[${pick(lang)('Planșă', 'Board')}: ${wikiText(n)}]` : `[${pick(lang)('Lipsește', 'Missing')}: ${n.target}]`
}

/** Editorul scrie în `alt` cât de mare e imaginea (1.00), iar în titlu textul de sub ea. */
export function imageText(n: Image) {
  const ratio = /^\d+(\.\d+)?$/.test(n.alt ?? '') ? Number(n.alt) : null
  const caption = n.title ?? ''
  return { scale: ratio && ratio > 0 ? ratio : 1, caption, alt: (ratio === null && n.alt) || caption }
}

/** HTML scris în notiță: `<br />` e un rând nou, comentariile dispar, restul rămâne text, ca să nu se piardă. */
export const rawHtml = (value: string): 'break' | 'none' | 'text' => (/^<br\s*\/?>$/i.test(value.trim()) ? 'break' : /^\s*<!--[\s\S]*-->\s*$/.test(value) ? 'none' : 'text')

function inline(url: string): Pic | null {
  const m = url.match(/^data:(image\/(?:png|jpeg|gif|webp));base64,([A-Za-z0-9+/=\s]+)$/)
  if (!m) return null
  try {
    const data = Uint8Array.from(atob(m[2].replace(/\s/g, '')), (c) => c.charCodeAt(0))
    const size = sizeOf(data)
    return size && { data, mime: m[1], ...size }
  } catch { return null }
}

/** Aduce tot ce se vede în notiță. `missing` sunt cele care lipsesc, ca omul să afle. */
export async function gather(note: Note, load: Load): Promise<{ pics: Pics; missing: string[] }> {
  const refs = new Map<string, Ref>()
  visit(note.root, (n) => {
    const node = n as Nodes | WikiLink
    if (node.type !== 'image' && node.type !== 'wikiLink') return
    const r = refOf(node)
    if (r) refs.set(refKey(r), r)
  })
  const pics: Pics = new Map()
  const missing: string[] = []
  for (const [k, r] of refs) {
    const pic = r.target.startsWith('data:') ? inline(r.target) : await load(r).catch(() => null)
    if (pic) pics.set(k, pic)
    // `![[O notiță]]` arată ca o planșă fără extensie: nu lipsește nimic, rămâne numele ei.
    else if (r.kind === 'image' || /\.excalidraw$/i.test(r.target)) missing.push(r.target.startsWith('data:') ? 'data:' : r.target)
  }
  return { pics, missing }
}

/** Mărimea unei imagini, din antetul ei. */
export function sizeOf(d: Uint8Array): { width: number; height: number } | null {
  const be = (i: number, n: number) => d.subarray(i, i + n).reduce((a, b) => a * 256 + b, 0)
  const le = (i: number, n: number) => d.subarray(i, i + n).reduceRight((a, b) => a * 256 + b, 0)
  const tag = (i: number) => String.fromCharCode(...d.subarray(i, i + 4))
  const size = (width: number, height: number) => (width > 0 && height > 0 ? { width, height } : null)
  if (d[0] === 0x89 && tag(1).startsWith('PNG')) return size(be(16, 4), be(20, 4))
  if (tag(0) === 'GIF8') return size(le(6, 2), le(8, 2))
  if (tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    const kind = tag(12)
    if (kind === 'VP8X') return size(le(24, 3) + 1, le(27, 3) + 1)
    if (kind === 'VP8 ') return size(le(26, 2) & 0x3fff, le(28, 2) & 0x3fff)
    if (kind === 'VP8L') { const bits = le(21, 4); return size((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1) }
  }
  if (d[0] === 0xff && d[1] === 0xd8)
    for (let i = 2; i + 9 < d.length && d[i] === 0xff; i += 2 + be(i + 2, 2))
      if (d[i + 1] >= 0xc0 && d[i + 1] <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(d[i + 1])) return size(be(i + 7, 2), be(i + 5, 2))
  return null
}
