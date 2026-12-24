/** Textul din desene. Fiecare desen a fost făcut pe măsura textului lui englezesc: o traducere mai lungă se micșorează și, dacă tot nu încape, se strânge. */
import type { SVGProps } from 'react'
import { source } from '../core/lang'

/** Lățimea aproximativă, în înălțimi de literă, măsurată pe Shantell Sans, scrisul din desene. Semnele chinezești, japoneze și coreene sunt pătrate. */
export function ems(s: string) {
  let n = 0
  for (const c of s) n += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7a3\uf900-\ufaff\uff00-\uff60]/.test(c) ? 1 : /\p{Mn}/u.test(c) ? 0 : c === ' ' ? 0.26 : /[iljft.,:;'!|()[\]⟦⟧]/.test(c) ? 0.34 : /[mwMW@%]/.test(c) ? 0.9 : /\p{Lu}/u.test(c) ? 0.66 : 0.59
  return n
}
/** Ce se schimbă la un `<text>` ca să încapă. `max` e lățimea formei din jur. Româna și engleza rămân cum au fost desenate. */
export function fit(text: string, size: number, max = 0, en = source(text)): { fontSize?: number; textLength?: number; lengthAdjust?: 'spacingAndGlyphs' } {
  if (en === undefined) return {}
  // Forma din jur dă limita, dar niciodată sub cât ocupa engleza. Fără formă, textul are voie cu o cincime peste.
  const room = max ? Math.max(max, ems(en) * size) : ems(en) * size * 1.2
  const need = ems(text) * size
  if (need <= room) return {}
  const k = Math.max(room / need, 0.7)
  return { fontSize: +(size * k).toFixed(1), ...(need * k > room && { textLength: Math.round(room), lengthAdjust: 'spacingAndGlyphs' as const }) }
}
/** `<text>` care încape. Se folosește în toate desenele, în locul celui simplu. O frază cu valori nu se mai regăsește în dicționar: cu `en=""` hotărăște doar forma. */
export function Label({ children, max, en: given, ...rest }: SVGProps<SVGTextElement> & { max?: number; en?: string }) {
  const parts = [children].flat().map((x) => String(x ?? ''))
  const text = parts.join(''), en = parts.map((p) => source(p) ?? p).join('')
  return <text {...rest} {...fit(text, Number(rest.fontSize ?? 16), max, given ?? (en === text ? undefined : en))}>{children}</text>
}
