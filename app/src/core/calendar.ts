// Calendarul: ce e o intrare, când cade și cât costă. Zilele sunt texte `AAAA-LL-ZZ` socotite în UTC,
// ca fusul orar și ora de vară să nu mute nimic cu o zi.
import { Document, isMap, parseDocument } from 'yaml'
import { lang, many, t } from './lang'
import { WAS, bothNames, field, local } from './names'

export const KINDS = ['subscription', 'payment', 'birthday', 'event'] as const
export type CalKind = (typeof KINDS)[number]
/** La câte zile (`d`) sau luni (`m`) se repetă. */
export type Every = [n: number, unit: 'd' | 'm']

/** O intrare, așa cum e citită din antetul notiței. */
export interface Entry {
  kind: CalKind
  /** Prima zi. Fără ea, intrarea nu are loc în calendar. */
  day?: string
  every?: Every
  /** Ultima zi în care mai cade. */
  until?: string
  /** Numele unei sigle din aplicație sau o imagine din `Files/`. */
  logo?: string
  sum?: number
  currency?: string
  paid: string[]
  /** De când se urmăresc bifele: ce e mai vechi și nebifat nu e întârziat. */
  from?: string
  /** Câmpurile scrise greșit. Rămân în fișier, doar le arătăm. */
  bad: string[]
}

const DAY = /^\d{4}-\d{2}-\d{2}$/
const pad = (n: number) => String(n).padStart(2, '0')
const ms = (day: string) => { const [y, m, d] = day.split('-').map(Number); return Date.UTC(y, m - 1, d) }
const iso = (at: number) => new Date(at).toISOString().slice(0, 10)
export const isDate = (v: unknown): v is string => typeof v === 'string' && DAY.test(v) && iso(ms(v)) === v
export const addDays = (day: string, n: number) => iso(ms(day) + n * 864e5)
/** Ultima zi a lunii `m` (1-12). */
const lastOf = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate()
/** Aceeași zi, peste `n` luni. Într-o lună mai scurtă, ultima ei zi. */
export function addMonths(day: string, n: number) {
  const [y, m, d] = day.split('-').map(Number)
  const at = new Date(Date.UTC(y, m - 1 + n, 1))
  const [yy, mm] = [at.getUTCFullYear(), at.getUTCMonth() + 1]
  return `${yy}-${pad(mm)}-${pad(Math.min(d, lastOf(yy, mm)))}`
}

const WORDS: Record<string, Every | null> = {
  'o-data': null, 'o dată': null, 'o data': null, once: null, // ro
  saptamanal: [7, 'd'], săptămânal: [7, 'd'], weekly: [7, 'd'],
  lunar: [1, 'm'], monthly: [1, 'm'],
  trimestrial: [3, 'm'], quarterly: [3, 'm'],
  anual: [12, 'm'], yearly: [12, 'm'],
}
const UNITS: [RegExp, number, 'd' | 'm'][] = [
  [/^(zi|zile|d|days?)$/, 1, 'd'], // ro
  [/^(saptamani|săptămâni|saptamana|săptămână|w|weeks?)$/, 7, 'd'], // ro
  [/^(luna|lună|luni|m|months?)$/, 1, 'm'], // ro
  [/^(an|ani|y|years?)$/, 12, 'm'], // ro
]
/** `lunar`, `anual`, `10 zile`, `2 luni`. `null` e „o dată”, `undefined` înseamnă că nu se înțelege. */
export function parseEvery(v: unknown): Every | null | undefined {
  if (v === undefined || v === null || v === '') return null
  if (typeof v !== 'string') return undefined
  const s = v.trim().toLowerCase()
  if (Object.hasOwn(WORDS, s)) return WORDS[s]
  const m = s.match(/^(\d{1,3}) ?(\p{L}+)$/u)
  const unit = m && UNITS.find(([re]) => re.test(m[2]))
  return unit && Number(m[1]) > 0 ? [Number(m[1]) * unit[1], unit[2]] : undefined
}
/** Cum se scrie în fișier: aceleași cuvinte în orice limbă. */
export function writeEvery(e: Every | null | undefined): string | null {
  if (!e) return null
  const [n, unit] = e
  if (unit === 'd') return n === 7 ? 'weekly' : `${n} days`
  return n === 1 ? 'monthly' : n === 3 ? 'quarterly' : n === 12 ? 'yearly' : `${n} months`
}

const KIND_WORDS: Record<string, CalKind> = {
  subscription: 'subscription', abonament: 'subscription',
  payment: 'payment', plata: 'payment', plată: 'payment',
  birthday: 'birthday', nastere: 'birthday', naștere: 'birthday', 'zi de nastere': 'birthday', 'zi de naștere': 'birthday', // ro
  event: 'event', eveniment: 'event',
}
export const readKind = (v: unknown): CalKind | undefined => (typeof v === 'string' && Object.hasOwn(KIND_WORDS, v.trim().toLowerCase()) ? KIND_WORDS[v.trim().toLowerCase()] : undefined)
/** Doar ce se plătește se bifează și se adună. */
export const payable = (e: Pick<Entry, 'kind'>) => e.kind === 'subscription' || e.kind === 'payment'

/** `12`, `12.5`, `"12,50"`, `"1.234,50"`. */
function amount(v: unknown) {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? v : undefined
  if (typeof v !== 'string') return
  const s = v.replace(/\s/g, '')
  const plain = /^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.')
  return /^\d+(\.\d+)?$/.test(plain) ? Number(plain) : undefined
}
export const isCurrency = (v: unknown): v is string => typeof v === 'string' && /^[\p{L}\p{Sc}.]{1,5}$/u.test(v)
const LOGO = new RegExp(`^(?:${bothNames('file').join('|')})/[^/\\\\]+\\.(png|jpe?g|gif|webp|avif)$`, 'i')
export const isLogo = (v: unknown): v is string => typeof v === 'string' && (/^[a-z0-9]{1,30}$/.test(v) || LOGO.test(v))

export function readEntry(front: Record<string, unknown>): Entry {
  const bad: string[] = []
  /** Numele câmpului, cum e scris în fișier. */
  const said = (name: string) => (front[name] === undefined && front[WAS[name]] !== undefined ? WAS[name] : name)
  const take = <T>(name: string, read: (v: unknown) => T | undefined): T | undefined => {
    const v = field(front, name)
    if (v === undefined || v === null || v === '') return
    const out = read(v)
    if (out === undefined) bad.push(said(name))
    return out
  }
  const date = (v: unknown) => (isDate(v) ? v : undefined)
  const kind = take('kind', readKind) ?? 'event'
  const day = take('day', date)
  if (!day && !bad.includes(said('day'))) bad.push(said('day'))
  const every = parseEvery(field(front, 'repeat'))
  if (every === undefined) bad.push(said('repeat'))
  const ticks = field(front, 'paid')
  const list = ticks === undefined || ticks === null ? [] : Array.isArray(ticks) ? ticks : [ticks]
  const paid = list.filter(isDate)
  if (paid.length !== list.length) bad.push(said('paid'))
  return {
    kind, day, every: every ?? undefined, paid,
    until: take('until', date), from: take('since', date), sum: take('amount', amount),
    currency: take('currency', (v) => (isCurrency(v) ? v : undefined)),
    logo: take('logo', (v) => (isLogo(v) ? local(v) : undefined)),
    bad,
  }
}

/** Zilele în care cade între `from` și `to`, cu capetele. */
export function occurrences(e: Entry, from: string, to: string): string[] {
  if (!e.day) return []
  const end = e.until && e.until < to ? e.until : to
  if (!e.every) return e.day >= from && e.day <= end ? [e.day] : []
  const [n, unit] = e.every
  const out: string[] = []
  // Sărim direct lângă `from`: un abonament vechi de ani de zile nu se numără de la început.
  const gone = unit === 'd' ? (ms(from) - ms(e.day)) / 864e5 : (Number(from.slice(0, 4)) - Number(e.day.slice(0, 4))) * 12 + Number(from.slice(5, 7)) - Number(e.day.slice(5, 7))
  // Fiecare dată se socotește de la prima, altfel 31 ar aluneca pe 28 după februarie.
  for (let k = Math.max(0, Math.floor(gone / n) - 1); out.length < 1000; k++) {
    const day = unit === 'd' ? addDays(e.day, k * n) : addMonths(e.day, k * n)
    if (day > end) break
    if (day >= from) out.push(day)
  }
  return out
}

export type State = 'paid' | 'late' | 'open' | 'none'
export function stateOf(e: Entry, day: string, today: string): State {
  if (!payable(e)) return 'none'
  if (e.paid.includes(day)) return 'paid'
  return day < today && (!e.from || day >= e.from) ? 'late' : 'open'
}

/** Ce are nevoie calendarul de la un fișier. */
export interface Filed { path: string; name: string; cal?: Entry }
export interface Occurrence<T extends Filed = Filed> { it: T; day: string; state: State }

export function between<T extends Filed>(items: T[], from: string, to: string, today: string): Occurrence<T>[] {
  return items
    .flatMap((it) => (it.cal ? occurrences(it.cal, from, to).map((day) => ({ it, day, state: stateOf(it.cal!, day, today) })) : []))
    .sort((a, b) => a.day.localeCompare(b.day) || a.it.name.localeCompare(b.it.name, 'ro'))
}
/** Cât se caută înapoi ce a rămas nebifat. */
export const LATE = 92
export const lateOnes = <T extends Filed>(items: T[], today: string) => between(items, addDays(today, -LATE), addDays(today, -1), today).filter((o) => o.state === 'late')
/** Ziua pe care o bifezi când nu spui care: cea mai veche nebifată, altfel următoarea. */
export function dueDay(e: Entry, today: string) {
  const late = occurrences(e, addDays(today, -LATE), addDays(today, -1)).find((d) => stateOf(e, d, today) === 'late')
  return late ?? occurrences(e, today, addDays(today, 366 * 5)).find((d) => !e.paid.includes(d))
}

/** Sumele pe monedă, fără conversii. */
export function totals(items: Filed[], from: string, to: string): [currency: string, sum: number][] {
  const out = new Map<string, number>()
  for (const { it } of between(items, from, to, from)) {
    const e = it.cal!
    if (!payable(e) || !e.sum) continue
    const c = e.currency ?? ''
    out.set(c, (out.get(c) ?? 0) + Math.round(e.sum * 100))
  }
  return [...out].map(([c, cents]) => [c, cents / 100] as [string, number]).sort((a, b) => b[1] - a[1])
}

/** Săptămâna începe după limbă: 0 e luni, 6 e duminică. */
export function weekStart(locale: string) {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?(): { firstDay: number }; weekInfo?: { firstDay: number } }
    const info = l.getWeekInfo?.() ?? l.weekInfo
    return info ? (info.firstDay + 6) % 7 : 0
  } catch {
    return 0
  }
}
/** Zilele de pe foaia unei luni `AAAA-LL`, cu cele din lunile vecine care umplu săptămânile. */
export function sheetDays(month: string, first: number) {
  const one = `${month}-01`
  const lead = ((new Date(ms(one)).getUTCDay() + 6) % 7 - first + 7) % 7
  const long = lastOf(Number(month.slice(0, 4)), Number(month.slice(5, 7)))
  return Array.from({ length: Math.ceil((lead + long) / 7) * 7 }, (_, i) => addDays(one, i - lead))
}

/** Ce scrie omul într-un formular sau într-o comandă. `null` șterge câmpul. */
export interface Fields {
  kind?: string | null
  day?: string | null
  every?: string | null
  until?: string | null
  logo?: string | null
  sum?: number | string | null
  currency?: string | null
  tag?: string | null
}
const NAMES: Record<keyof Fields, string> = { kind: 'kind', day: 'day', every: 'repeat', until: 'until', logo: 'logo', sum: 'amount', currency: 'currency', tag: 'tags' }

/** Din ce s-a cerut, rândurile de antet. Aruncă `Error` cu o propoziție pentru om. */
export function frontFields(f: Fields): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  const wrong = (text: string): never => { throw new Error(text) }
  for (const [k, v] of Object.entries(f) as [keyof Fields, unknown][]) {
    if (!Object.hasOwn(NAMES, k) || v === undefined) continue
    const name = NAMES[k]
    if (v === null || v === '') { out[name] = null; continue }
    if (k === 'kind') out[name] = readKind(v) ?? wrong(t('Felul poate fi: {kinds}.', 'The kind can be: {kinds}.', { kinds: lang() === 'ro' ? 'abonament, plata, nastere, eveniment' : KINDS.join(', ') }))
    else if (k === 'day' || k === 'until') out[name] = isDate(v) ? v : wrong(t('Data se scrie AAAA-LL-ZZ, de exemplu 2026-01-31.', 'Write the date as YYYY-MM-DD, for example 2026-01-31.'))
    else if (k === 'every') {
      const e = parseEvery(v)
      out[name] = e === undefined ? wrong(t('Repetarea poate fi: {words}.', 'Repeat can be: {words}.', { words: lang() === 'ro' ? 'o-data, saptamanal, lunar, trimestrial, anual, „10 zile”, „2 luni”' : 'once, weekly, monthly, quarterly, yearly, “10 days”, “2 months”' })) : writeEvery(e)
    } else if (k === 'sum') out[name] = amount(v) ?? wrong(t('Suma trebuie să fie un număr.', 'The sum must be a number.'))
    else if (k === 'currency') out[name] = isCurrency(v) ? v : wrong(t('Moneda are cel mult cinci litere, de exemplu RON sau EUR.', 'The currency has five letters at most, for example EUR or USD.'))
    else if (k === 'logo') out[name] = isLogo(v) ? v : wrong(t('Sigla nu e bună.', 'That logo is not valid.'))
    else if (k === 'tag') out[name] = typeof v === 'string' && /^#?[\p{L}\p{M}\p{N}_/-]{1,40}$/u.test(v.trim()) ? [v.trim().replace(/^#/, '')] : wrong(t('Eticheta e un singur cuvânt.', 'The tag is a single word.'))
  }
  return out
}

const STYLE = { lineWidth: 0, flowCollectionPadding: false } as const
const FRONT = /^---\r?\n([\s\S]*?\r?\n)?---(\r?\n|$)/

/** Notița unei intrări noi. */
export function entryNote(front: Record<string, unknown>) {
  const doc = new Document(Object.fromEntries(Object.entries(front).filter(([, v]) => v !== null && v !== undefined)))
  for (const k of ['tags', 'paid']) { const node = doc.get(k, true) as { flow?: boolean } | undefined; if (node) node.flow = true }
  return `---\n${doc.toString(STYLE)}---\n`
}

/** Schimbă rânduri din antet. Restul antetului și textul rămân. `null` dacă antetul nu se poate citi: atunci nu scriem. */
export function setFields(text: string, change: Record<string, unknown>): string | null {
  const found = text.match(FRONT)
  const doc = found ? parseDocument(found[1] ?? '') : new Document({})
  if (doc.errors.length || (doc.contents && !isMap(doc.contents))) return null
  if (!doc.contents) doc.contents = doc.createNode({}) as never
  for (const [k, v] of Object.entries(change)) {
    // Un rând cu numele vechi îl primește pe cel nou, pe același loc.
    const old = (doc.contents as { items: { key: unknown }[] }).items.find((p) => String(p.key) === WAS[k])
    if (old && doc.has(k)) doc.delete(WAS[k]); else if (old) old.key = doc.createNode(k)
    if (v === null || v === undefined) { doc.delete(k); continue }
    const node = doc.createNode(v) as { flow?: boolean }
    if (Array.isArray(v)) node.flow = true
    doc.set(k, node)
  }
  const nl = found?.[0].includes('\r\n') ? '\r\n' : '\n'
  const head = `---\n${(doc.contents as { items: unknown[] }).items.length ? doc.toString(STYLE) : ''}---\n`.replace(/\r?\n/g, nl)
  return head + (found ? text.slice(found[0].length) : text ? nl + text : '')
}

const icsText = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')
/** Rândurile `.ics` au cel mult 75 de octeți; restul trece pe rândul următor, după un spațiu. */
function fold(line: string) {
  const enc = new TextEncoder()
  let out = '', size = 0
  for (const c of line) {
    const n = enc.encode(c).length
    if (size + n > 74) { out += '\r\n '; size = 1 }
    out += c
    size += n
  }
  return out
}
function rule(e: Entry) {
  const [n, unit] = e.every!
  const every = (freq: string, by: number) => `FREQ=${freq}${by > 1 ? `;INTERVAL=${by}` : ''}`
  let out = unit === 'd' ? (n % 7 ? every('DAILY', n) : every('WEEKLY', n / 7)) : n % 12 ? every('MONTHLY', n) : every('YEARLY', n / 12)
  const d = Number(e.day!.slice(8))
  // „A 31-a zi” ar sări lunile scurte: cerem ultima dintre zilele posibile.
  if (unit === 'm' && d > 28) {
    const days = Array.from({ length: d - 27 }, (_, i) => 28 + i).join(',')
    if (n % 12) out += `;BYMONTHDAY=${days};BYSETPOS=-1`
    else if (e.day!.slice(5) === '02-29') out += ';BYMONTH=2;BYMONTHDAY=-1'
  }
  if (e.until) out += `;UNTIL=${e.until.replaceAll('-', '')}`
  return out
}
/** Tot calendarul, pentru Google Calendar, Apple Calendar și altele. */
export function ics(items: Filed[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, '')
  const events = items.filter((i) => i.cal?.day && !(i.cal.until && i.cal.until < i.cal.day)).flatMap(({ name, path, cal }) => {
    const e = cal!
    return [
      'BEGIN:VEVENT', `UID:${encodeURIComponent(path)}@thinkfold`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${e.day!.replaceAll('-', '')}`,
      e.every ? `RRULE:${rule(e)}` : '', `SUMMARY:${icsText(name)}`,
      e.sum ? `DESCRIPTION:${icsText(`${e.sum} ${e.currency ?? ''}`.trim())}` : '', 'TRANSP:TRANSPARENT', 'END:VEVENT',
    ]
  })
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thinkfold//Calendar//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].filter(Boolean).map(fold).join('\r\n') + '\r\n'
}

export const kindLabel = (k: CalKind) => ({ subscription: t('Abonament', 'Subscription'), payment: t('Plată', 'Payment'), birthday: t('Zi de naștere', 'Birthday'), event: t('Eveniment', 'Event') })[k]
export function everyLabel(e: Every | undefined) {
  if (!e) return t('o dată', 'once')
  const [n, unit] = e
  if (unit === 'd') return n === 1 ? t('zilnic', 'daily') : n === 7 ? t('săptămânal', 'weekly')
    : n % 7 === 0 ? many(n / 7, 'la {n} săptămână', 'la {n} săptămâni', 'every {n} week', 'every {n} weeks') : many(n, 'la {n} zi', 'la {n} zile', 'every {n} day', 'every {n} days')
  return n === 1 ? t('lunar', 'monthly') : n === 12 ? t('anual', 'yearly')
    : n % 12 === 0 ? many(n / 12, 'la {n} an', 'la {n} ani', 'every {n} year', 'every {n} years') : many(n, 'la {n} lună', 'la {n} luni', 'every {n} month', 'every {n} months')
}
/** „12,50 RON”. */
export const money = (sum: number, currency: string, locale: string) => `${sum.toLocaleString(locale, { minimumFractionDigits: sum % 1 ? 2 : 0, maximumFractionDigits: 2 })}${currency ? ' ' + currency : ''}`
