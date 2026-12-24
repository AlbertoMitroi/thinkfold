/** Limba de probă `xx`: engleza cu semne pe litere, cu 40% mai lungă, între paranteze. Ce apare altfel n-a trecut prin sistem. */
import type { Dict } from '../core/lang'

const FROM = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
const TO = 'áƀçđéƒğĥíĵķłɱñöƥɋŕšŧüṽŵẋýžÅƁÇĐÉƑĞĤÍĴĶŁṀÑÖṖɊŔŠŢÜṼŴẊÝŽ'
/** Ce trebuie să rămână întocmai: valori, semne, adrese, cod, nume legate și etichete. */
export const KEPT = /(\{\{\w+\}\}|\{@?[\w:. -]*\}|<\/?\d+\/?>|\]\([^)\s]*\)|`[^`\n]*`|\[\[[^\]|\n<]+(?=[\]|])|https?:\/\/[\w./?=&%#~:-]*[\w/=&%#~-]|~\/(?:[\w./-]*[\w/-])?|#[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_/-]*)/u

/** Într-o listă aliniată, ca ajutorul din terminal, comenzile și opțiunile rămân. Aceeași regulă e în `scripts/limbi-lib.mjs`. */
const LIST = /^ {2}\S.* {3}/m
const COMMAND = /((?<=^ {2})[a-z]+(?:, [a-z]+)?(?: [a-z|]+(?= {3}| [<[]))?|(?<= {2})[a-z]+(?= [<[]| {3}|$)|--[a-z-]+|\$[A-Z_]+)/

const swap = (s: string) => s.replace(/[a-z]/gi, (c) => TO[FROM.indexOf(c)])
function line(s: string, list: boolean) {
  // Rândurile aliniate rămân fără paranteze și umplutură, ca să nu se strice coloanele.
  if (list && s.startsWith('  ')) return s.split(COMMAND).map((p, i) => (i % 2 ? p : swap(p))).join('')
  const [, head, body, tail] = s.match(/^(\s*(?:#{1,6} |[-*] (?:\[[ x]\] )?|\d+\. |> )?)([\s\S]*?)(\s*)$/)!
  const parts = body.split(new RegExp(list ? KEPT.source.slice(0, -1) + '|' + COMMAND.source.slice(1) : KEPT.source, 'gu'))
  const words = parts.filter((_, i) => i % 2 === 0).join('').match(/\p{L}/gu)?.length ?? 0
  if (!words) return s
  // Umplutura are spații, ca rândurile să se poată rupe ca în orice limbă.
  const more = 'ööö '.repeat(Math.ceil(words * 0.4 / 3)).trim().slice(0, Math.max(2, Math.ceil(words * 0.4)))
  return `${head}⟦${parts.map((p, i) => (i % 2 ? p : swap(p))).join('')} ${more.trim()}⟧${tail}`
}

export function pseudo(key: string): string {
  // Semnul de context (`Edit{@menu}`) ține de cheie, nu de text.
  const s = key.replace(/\{@[^}]*\}/g, '')
  const front = s.match(/^---\n[\s\S]*?\n---\n/)?.[0] ?? ''
  const list = LIST.test(s)
  return front + s.slice(front.length).split('\n').map((l) => line(l, list)).join('\n')
}

/** Un rând din `_sursa/<parte>.json`, adică ce e de tradus. */
export type Source = { en: string; ro?: string; forms?: Record<string, string>; roForms?: Record<string, string>; where: string[]; max?: number; marks?: Record<string, string> }
/** Un dicționar întreg în limba de probă. */
export const fake = (all: Record<string, Source>): Dict => Object.fromEntries(Object.entries(all).map(([key, s]) => [key, s.forms ? { one: pseudo(s.forms.one), other: pseudo(s.forms.other) } : pseudo(s.en)]))
