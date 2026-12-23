import { key, useCode } from '../../../server/pass'
import { gate, quit } from '../../../server/store'
/** `thinkfold stop`. Pe Windows un program nu poate cere altuia să se închidă frumos, deci o cere așa, cu un cod. */
export const dynamic = 'force-dynamic'
export function POST(req: Request) {
  const k = process.env.THINKFOLD_LOCK ? key() : null
  try { if (gate(req) !== 'here' || !k || !useCode(k, req.headers.get('x-thinkfold') ?? '')) throw 0 } catch { return new Response(null, { status: 403 }) }
  quit()
  return new Response(null, { status: 204 })
}
