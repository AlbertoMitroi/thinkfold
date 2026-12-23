import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { load, save } from './config'

/**
 * Intrarea în aplicația instalată. Fără ea, orice alt om sau program de pe același calculator ar putea citi notițele prin 127.0.0.1.
 * `thinkfold open` dă browserului un cod scurt, iar codul se schimbă pe un cookie. La fel intră și telefonul.
 */
export const COOKIE = 'thinkfold'
const same = (a: string, b: string) => { const [x, y] = [Buffer.from(a), Buffer.from(b)]; return x.length === y.length && timingSafeEqual(x, y) }

/** Cheia instalării. Stă într-un fișier pe care îl citește doar omul ăsta. */
export function key(make = false): string | null {
  const k = load('key')?.trim()
  if (k && k.length >= 40) return k
  if (!make) return null
  const fresh = randomBytes(32).toString('base64url')
  save('key', fresh + '\n')
  return fresh
}
/** Scoate din aplicație toate browserele și telefoanele. */
export const renew = () => save('key', randomBytes(32).toString('base64url') + '\n')

const sign = (k: string, what: string) => createHmac('sha256', k).update(`thinkfold/v1/${what}`).digest('base64url')
export const code = (k: string, ms: number) => { const end = Date.now() + ms; const id = randomBytes(9).toString('base64url'); return `${end}.${id}.${sign(k, `code/${end}.${id}`)}` }


/** Codul scurt ține între cinci și zece minute: merge și cel dinainte, ca să nu expire chiar când îl scrii. */
const STEP = 5 * 60_000
const PATIENCE = 10 * 60_000
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
/** Codul scurt, de scris cu mâna pe telefon. Se schimbă la cinci minute. */
export function short(k: string, turn = Math.floor(Date.now() / STEP)) {
  const b = createHmac('sha256', k).update(`thinkfold/v1/scurt/${turn}`).digest()
  // 248 e cel mai mare multiplu de 31 dintr-un octet: fără el, unele litere ar ieși mai des.
  const c = [...b].filter((n) => n < 248).slice(0, 8).map((n) => LETTERS[n % 31]).join('')
  return `${c.slice(0, 4)}-${c.slice(4)}`
}

// Un cod merge o singură dată. Next poate încărca modulul de două ori, deci lista stă pe proces.
const g = globalThis as typeof globalThis & { __thinkfoldCodes?: { used: Map<string, number>; wrong: number[] } }
/** Schimbă un cod pe intrare. Cel scurt se poate ghici cu răbdare, deci după zece greșeli în zece minute nu mai merge niciunul scurt. */
export function useCode(k: string, given: string): boolean {
  const now = Date.now()
  const s = (g.__thinkfoldCodes ??= { used: new Map<string, number>(), wrong: [] as number[] })
  for (const [i, t] of s.used) if (t < now) s.used.delete(i)
  const once = (id: string, end: number) => !s.used.has(id) && !!s.used.set(id, end)
  const [end, id, sum] = given.split('.')
  if (sum !== undefined) return same(sum, sign(k, `code/${end}.${id}`)) && Number(end) > now && once(id, Number(end))
  s.wrong = s.wrong.filter((t) => t > now - PATIENCE)
  if (s.wrong.length >= 10) return false
  const typed = given.toUpperCase().replace(/[^A-Z0-9]/g, '')
  const turn = Math.floor(now / STEP)
  for (const t of [turn, turn - 1]) if (same(typed, short(k, t).replace('-', '')) && once(`scurt/${typed}`, now + 2 * STEP)) return true
  s.wrong.push(now)
  return false
}
/** Serverul își dovedește că știe cheia, ca `thinkfold open` să nu dea un cod altui program care a prins portul. */
export const proof = (k: string, n: string) => sign(k, `salut/${n}`)

export const ticket = (k: string) => sign(k, 'cookie')
export function inside(k: string, cookies: string | null) {
  const mine = cookies?.split(/;\s*/).find((c) => c.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1)
  return !!mine && same(mine, ticket(k))
}
