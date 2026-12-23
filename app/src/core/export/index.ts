import { type Zippable, strToU8, zipSync } from 'fflate'
import { nameOf } from '../doc'
import type { Lang } from '../lang'
import { toDocx } from './docx'
import { toHtml } from './html'
import { type Load, gather, parseNote } from './model'
import { toText } from './text'

export * from './html'
export * from './model'

export const FORMATS = {
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  html: 'text/html;charset=utf-8',
  md: 'text/markdown;charset=utf-8',
  txt: 'text/plain;charset=utf-8',
} as const
export type Format = keyof typeof FORMATS
export const isFormat = (s: string): s is Format => Object.hasOwn(FORMATS, s)

export interface Source { /** Numele fișierului, fără extensie. */ name: string; text: string; /** Ce scrie sus, dacă e altceva decât numele. */ title?: string; lang?: Lang }
export interface Made { data: Uint8Array; name: string; type: string; missing: string[] }

/** O notiță în formatul cerut. Markdown e chiar fișierul, neatins. */
export async function exportNote(format: Format, src: Source, load: Load): Promise<Made> {
  const out = (data: Uint8Array | string, missing: string[] = []): Made => ({ data: typeof data === 'string' ? strToU8(data) : data, name: `${src.name}.${format}`, type: FORMATS[format], missing })
  if (format === 'md') return out(src.text)
  const note = parseNote(src.name, src.text, src.title, src.lang)
  if (format === 'txt') return out(toText(note))
  const { pics, missing } = await gather(note, load)
  return out(format === 'docx' ? toDocx(note, pics) : toHtml(note, pics), missing)
}

export interface Folder {
  format: Format
  /** Dosarul exportat, cu calea lui. În arhivă rămâne doar de la numele lui în jos. */
  dir: string
  files: { path: string; text: string }[]
  load: Load
  lang?: Lang
  /** Desenul unei planșe. Fără browser nu se poate face, și atunci planșa merge ca fișierul ei. */
  board?: (file: { path: string; text: string }) => Promise<{ data: Uint8Array; ext: string } | null>
}

/** Un dosar ca arhivă. La Markdown vin și imaginile, ca notițele să rămână întregi. */
export async function bundle({ format, dir, files, load, lang, board }: Folder): Promise<{ data: Uint8Array; missing: string[] }> {
  const zip: Zippable = {}
  const missing: string[] = []
  const cut = dir.lastIndexOf('/') + 1
  for (const f of files) {
    const at = f.path.slice(cut)
    if (f.path.endsWith('.excalidraw')) {
      const drawn = format === 'md' ? null : await board?.(f)
      if (drawn) zip[at.replace(/excalidraw$/, drawn.ext)] = drawn.data
      else zip[at] = strToU8(f.text)
      continue
    }
    if (format === 'md') {
      zip[at] = strToU8(f.text)
      const got = await gather(parseNote(nameOf(f.path), f.text), async (r) => (r.kind === 'image' ? load(r) : null))
      for (const [k, pic] of got.pics) { const to = k.slice('image '.length); if (!to.startsWith('data:')) zip[to] = pic.data }
      missing.push(...got.missing.filter((m) => !/\.excalidraw$/i.test(m)))
      continue
    }
    const made = await exportNote(format, { name: nameOf(f.path), text: f.text, lang }, load)
    zip[at.replace(/md$/, format)] = made.data
    missing.push(...made.missing)
  }
  return { data: zipSync(zip), missing: [...new Set(missing)] }
}
