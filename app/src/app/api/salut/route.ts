import pkg from '../../../../package.json'
import { key, proof } from '../../../server/pass'
/** Pentru `thinkfold status`: spune că aici e Thinkfold și dovedește că e instalarea ta. Nimic despre notițe. */
export const dynamic = 'force-dynamic'
export function GET(req: Request) {
  const n = new URL(req.url).searchParams.get('n')?.slice(0, 64)
  const k = process.env.THINKFOLD_LOCK ? key() : null
  return Response.json({ thinkfold: pkg.version, ...(k && n && { proof: proof(k, n) }) }, { headers: { 'Cache-Control': 'no-store' } })
}
