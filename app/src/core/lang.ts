/**
 * Limbile interfeței. Româna și engleza stau în cod, pereche: `t('Caută', 'Search')`.
 * `money` e moneda propusă în calendar, până când omul scrie alta.
 * Restul vin din `src/limbi/<cod>/`, cu textul englezesc drept cheie. Ce lipsește apare în engleză. Vezi docs/limbi.md.
 */
export const LANGS = {
  ro: { name: 'Română', tag: 'ro', locale: 'ro-RO', money: 'RON' },
  en: { name: 'English', tag: 'en', locale: 'en-US', money: 'USD' },
  es: { name: 'Español', tag: 'es', locale: 'es-ES', money: 'EUR' },
  pt: { name: 'Português', tag: 'pt-BR', locale: 'pt-BR', money: 'BRL' },
  fr: { name: 'Français', tag: 'fr', locale: 'fr-FR', money: 'EUR' },
  de: { name: 'Deutsch', tag: 'de', locale: 'de-DE', money: 'EUR' },
  it: { name: 'Italiano', tag: 'it', locale: 'it-IT', money: 'EUR' },
  pl: { name: 'Polski', tag: 'pl', locale: 'pl-PL', money: 'PLN' },
  ru: { name: 'Русский', tag: 'ru', locale: 'ru-RU', money: 'RUB' },
  tr: { name: 'Türkçe', tag: 'tr', locale: 'tr-TR', money: 'TRY' },
  id: { name: 'Bahasa Indonesia', tag: 'id', locale: 'id-ID', money: 'IDR' },
  hi: { name: 'हिन्दी', tag: 'hi', locale: 'hi-IN', money: 'INR' },
  ja: { name: '日本語', tag: 'ja', locale: 'ja-JP', money: 'JPY' },
  ko: { name: '한국어', tag: 'ko', locale: 'ko-KR', money: 'KRW' },
  zh: { name: '简体中文', tag: 'zh-Hans', locale: 'zh-CN', money: 'CNY' },
  // Limba de probă, făcută din engleză. Nu apare în niciun meniu.
  xx: { name: 'Ƥŕöƀă', tag: 'en-XA', locale: 'en-US', money: 'USD' },
} as const
export type Lang = keyof typeof LANGS
export const CODES = (Object.keys(LANGS) as Lang[]).filter((c) => c !== 'xx')
export const isLang = (v: unknown): v is Lang => typeof v === 'string' && Object.hasOwn(LANGS, v)
/** Codul nostru pentru o etichetă de limbă: `pt-PT` → `pt`, `zh-TW` → `zh`, `en-XA` → `xx`. */
export function fromTag(tag: string): Lang | undefined {
  if (/^en[-_]xa\b/i.test(tag)) return 'xx'
  const c = tag.match(/^[a-z]{2,3}(?![a-z])/i)?.[0].toLowerCase()
  // `mo` e pus de unele sisteme din Moldova, iar `in` e codul vechi pentru indoneziană.
  const code = c === 'mo' ? 'ro' : c === 'in' ? 'id' : c
  return isLang(code) && code !== 'xx' ? code : undefined
}

/** Un rând de dicționar: textul, `true` când rămâne ca în engleză, sau formele de plural. */
export type Entry = string | true | Partial<Record<Intl.LDMLPluralRule, string>>
export type Dict = Record<string, Entry>
export type Values = Record<string, unknown>

// În browser, limba e cea scrisă de server pe <html>, deci prima desenare e la fel în ambele părți.
// Pe server stă pe `globalThis`: Next poate încărca modulul de mai multe ori, iar toate copiile trebuie să vorbească la fel.
// `__thinkfoldWhose` îl pune serverul: limba cererii de acum, ca doi vizitatori deodată să nu și-o ia unul altuia.
const g = globalThis as typeof globalThis & { __thinkfoldLang?: Lang; __thinkfoldWhose?: () => Lang | undefined; __thinkfoldDicts?: Partial<Record<Lang, Dict>> }
g.__thinkfoldLang ??= (typeof document !== 'undefined' && fromTag(document.documentElement.lang)) || 'ro'
const dicts = (g.__thinkfoldDicts ??= {})
export const lang = (): Lang => g.__thinkfoldWhose?.() ?? g.__thinkfoldLang!
export const speak = (l: Lang) => { g.__thinkfoldLang = l }
/** Dicționarul unei limbi. Fără el, limba aceea vorbește engleză. */
export const learn = (l: Lang, dict: Dict) => { dicts[l] = dict }
export const learned = (l: Lang): Dict | undefined => dicts[l]
const back = new WeakMap<Dict, Map<string, string>>()
/** Textul englezesc din care vine o traducere, sau `undefined`. Desenele au fost măsurate pe el. */
export function source(text: string): string | undefined {
  for (const dict of Object.values(dicts)) {
    let map = back.get(dict!)
    if (!map) back.set(dict!, (map = new Map(Object.entries(dict!).flatMap(([en, v]) => (typeof v === 'string' ? [[v, clean(en)] as const] : [])))))
    const en = map.get(text)
    if (en !== undefined) return en
  }
}

/** Semnul de context din cheie (`New{@filtru}`) nu se arată nimănui. */
const clean = (s: string) => s.replace(/\{@[^}]*\}/g, '')
const fill = (s: string, v?: Values) => (v ? s.replace(/\{(\w+)\}/g, (all, k: string) => (Object.hasOwn(v, k) ? String(v[k]) : all)) : s)
/** Chei care țin adrese, date și nume din cod, nu text. */
export const FIXED = new Set(['id', 'key', 'slug', 'url', 'href', 'date', 'updated', 'topic', 'src', 'image', 'from', 'also', 'color'])

/** Un text sau o structură întreagă (liste, obiecte) în limba cerută. Ce nu e în dicționar rămâne cum e. */
export function render<T>(l: Lang, en: T): T {
  if (typeof en === 'string') {
    const e = dicts[l]?.[en]
    return (typeof e === 'string' ? e : clean(en)) as T
  }
  if (Array.isArray(en)) return en.map((x) => render(l, x)) as T
  // Elementele de pagină (au `$$typeof`) rămân cum sunt: pentru ele e `rich`, din `ui/marks.tsx`.
  if (!en || typeof en !== 'object' || Object.getPrototypeOf(en) !== Object.prototype || '$$typeof' in en) return en
  const out = Object.fromEntries(Object.entries(en).map(([k, v]) => [k, FIXED.has(k) ? v : render(l, v)])) as Record<string, unknown>
  // Ancora unui titlu rămâne cea englezească, ca legăturile din alte pagini să meargă.
  if ('h' in en) out.anchor = (en as { h: unknown }).h
  return out as T
}
/** Același lucru cu limba dată, pentru paginile publice, care se construiesc în mai multe limbi deodată. */
export const pick = (l: Lang) => <T,>(ro: T, en: T, v?: Values): T => {
  const out = l === 'ro' ? ro : l === 'en' ? en : render(l, en)
  return (typeof out === 'string' ? fill(l === 'en' ? clean(out) : out, v) : out) as T
}
/** Textul în limba de acum. Se cheamă când se desenează, nu într-o constantă de la începutul fișierului. */
export const t = (ro: string, en: string, v?: Values): string => pick(lang())(ro, en, v)
/** Numele unor limbi, scrise într-o limbă, cu a cititorului prima: „română și engleză”, “English and Romanian”. */
export function named(l: Lang, codes: readonly Lang[]) {
  const names = new Intl.DisplayNames([LANGS[l].locale], { type: 'language' })
  return new Intl.ListFormat(LANGS[l].locale, { type: 'conjunction' }).format([...codes].sort((a, b) => +(b === l) - +(a === l)).map((c) => names.of(c === 'zh' ? 'zh-Hans' : c)!))
}
/** Ce stă între două propoziții. Chineza și japoneza nu pun spațiu. */
export const gap = () => (lang() === 'ja' || lang() === 'zh' ? '' : ' ')
export const sentences = (all: (string | 0 | false | null | undefined)[]) => all.filter(Boolean).join(gap())
/** Pentru `Intl`: date și numere în limba de acum. */
export const locale = () => LANGS[lang()].locale
/** Un cuvânt pus în mijlocul unui rând. În germană substantivele își țin majuscula. */
export const lower = (s: string) => (lang() === 'de' ? s : s.toLocaleLowerCase(locale()))

/**
 * „o notiță”, „{n} notițe”, „21 de notițe”; „one note”, „{n} notes”.
 * Ultimele două forme sunt doar substantivul („notes”) sau propoziția întreagă, cu `{n}` în ea.
 * Cheia din dicționar e forma englezească de plural, iar valoarea ține toate formele limbii.
 */
export function many(n: number, ro1: string, ro: string, en1: string, en: string, v?: Values): string {
  const full = (s: string) => (s.includes('{n}') ? s : `{n} ${s}`)
  const values = { ...v, n: n.toLocaleString(locale()) }
  const l = lang()
  // Româna pune „de” de la 20 în sus: „21 de notițe”.
  if (l === 'ro') return fill(n === 1 ? ro1 : n >= 20 && (n % 100 >= 20 || n % 100 === 0) ? full(ro).replace('{n} ', '{n} de ') : full(ro), values)
  const key = full(en)
  const e = l === 'en' ? undefined : dicts[l]?.[key]
  const forms = typeof e === 'object' ? e : undefined
  return fill(forms?.[new Intl.PluralRules(LANGS[l].locale).select(n)] ?? forms?.other ?? clean(n === 1 ? en1 : key), values)
}
