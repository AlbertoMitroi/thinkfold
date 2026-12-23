import { renderSVG } from 'uqr'
import { COOKIE, code, key, renew, short, ticket } from '../../../server/pass'
import { phone, phoneOff, phoneOn } from '../../../server/phone'
import { api, body } from '../../../server/store'

/** Codul QR lasă înăuntru un singur telefon, în următoarele zece minute. */
const full = (p: ReturnType<typeof phone>) => ({ ...p, qr: p.on ? renderSVG(`${p.url}/api/intra?c=${code(key(true)!, 10 * 60_000)}`, { border: 2 }) : null, short: p.on ? short(key(true)!) : null })
export const GET = api(async () => full(phone()), 'here')
export const POST = api(async (req) => {
  const { on, lock } = await body(req)
  if (lock !== true) return full(on === true ? phoneOn() : phoneOff())
  // Cheia nouă scoate toate dispozitivele. Browserul care a cerut-o primește pe loc intrarea nouă.
  renew()
  return Response.json(full(phone()), { headers: { 'Cache-Control': 'no-store', 'Set-Cookie': `${COOKIE}=${ticket(key()!)}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Strict` } })
}, 'here')
