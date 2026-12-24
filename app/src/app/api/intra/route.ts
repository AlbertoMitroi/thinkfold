import { speak, t } from '../../../core/lang'
import { load } from '../../../limbi'
import { appLang } from '../../../server/lang'
import { COOKIE, key, ticket, useCode } from '../../../server/pass'
import { gate } from '../../../server/store'

/** Un cod se schimbă pe un cookie. Cel lung vine din `thinkfold open` și din codul QR, cel scurt îl scrie omul pe telefon. Prin adresă merge doar cel lung: altfel, orice pagină web ar putea greși în locul omului. */
export const dynamic = 'force-dynamic'
// Întâi dicționarul, apoi limba se pune fără așteptare, chiar înaintea textului.
async function speakTo(req: Request) {
  const l = appLang(req.headers.get('accept-language'))
  await load(l)
  return () => speak(l)
}
function enter(req: Request, given: string, link: boolean): Headers | null {
  const from = gate(req, link)
  const k = key()
  if (!k || (link && !given.includes('.')) || !useCode(k, given)) return null
  return new Headers({ 'Cache-Control': 'no-store', 'Set-Cookie': `${COOKIE}=${ticket(k)}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Strict${from === 'phone' ? '; Secure' : ''}` })
}
export async function GET(req: Request) {
  let headers: Headers
  ;(await speakTo(req))()
  try { headers = enter(req, new URL(req.url).searchParams.get('c') ?? '', true) ?? new Headers() } catch (e) { return new Response((e as Error).message, { status: 403 }) }
  headers.set('Location', '/acasa')
  headers.set('Referrer-Policy', 'no-referrer')
  return new Response(null, { status: 303, headers })
}
export async function POST(req: Request) {
  const say = await speakTo(req)
  try {
    const { code } = (await req.json()) as { code?: unknown }
    // După așteptare: altă cerere, în altă limbă, poate veni între timp.
    say()
    const headers = enter(req, String(code ?? '').slice(0, 200), false)
    return headers ? new Response(null, { status: 204, headers }) : Response.json({ error: t('Codul nu e bun sau a expirat.', 'The code is wrong or has expired.') }, { status: 401 })
  } catch { say(); return Response.json({ error: t('Cererea nu a putut fi citită. Reîncarcă pagina și încearcă din nou.', 'The request couldn’t be read. Reload the page and try again.') }, { status: 400 }) }
}
