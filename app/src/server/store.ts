import 'server-only'
import { AsyncLocalStorage } from 'node:async_hooks'
import { type FSWatcher, watch } from 'node:fs'
import path from 'node:path'
import { type Lang, lang, t } from '../core/lang'
import { load } from '../limbi'
import { config, policy, vaultRoot } from './config'
import { appLang, talk } from './lang'
import { inside, key } from './pass'
import { Vault, VaultError, explain, lookAt } from './vault'
import { isOld } from '../core/names'

interface Listener { tell(): void; end(): void }
interface Store { vault: Vault; watcher?: FSWatcher; listeners: Set<Listener> }
// Un singur Vault pe proces: rutele pot fi împachetate separat, iar scrierile trebuie să stea la aceeași coadă.
const g = globalThis as typeof globalThis & { __thinkfold?: Store; __thinkfoldMine?: AsyncLocalStorage<Lang>; __thinkfoldWhose?: () => Lang | undefined }
const mine = (g.__thinkfoldMine ??= new AsyncLocalStorage<Lang>())
g.__thinkfoldWhose = () => mine.getStore()

export function store(): Store {
  if (!g.__thinkfold) {
    const s: Store = (g.__thinkfold = { vault: new Vault(vaultRoot()), listeners: new Set() })
    // Fără asta, o pagină deschisă ține serverul pornit după Ctrl+C. Ieșim abia după ultima scriere pe disc.
    for (const sig of ['SIGINT', 'SIGTERM'] as const)
      process.once(sig, () => {
        for (const l of [...s.listeners]) l.end()
        setTimeout(() => void s.vault.idle().then(() => process.exit(sig === 'SIGINT' ? 130 : 143)), 800).unref()
      })
  }
  return g.__thinkfold
}

/** Folderul de notițe are nume vechi, românești? O pagină întreabă aici, nu cu `store()`: paginile și rutele au copii separate
 * ale codului, iar o greșeală făcută de un Vault pornit din pagină n-ar mai fi recunoscută în rute. */
export function oldNames() { lookAt(g.__thinkfold?.vault.root ?? vaultRoot()); return isOld() }

/** Oprește serverul după ultima scriere pe disc. */
export function quit() {
  const s = store()
  for (const l of [...s.listeners]) l.end()
  setTimeout(() => void s.vault.idle().then(() => process.exit(0)), 200)
}

/** Anunță când se schimbă ceva în folder, din aplicație sau din afară. */
export async function onChange(listener: Listener) {
  const s = store()
  await s.vault.ready()
  if (!s.watcher) {
    let timer: NodeJS.Timeout | undefined
    s.watcher = watch(s.vault.root, { recursive: true }, (_, file) => {
      if (file && file.split(path.sep).some((p) => p.startsWith('.'))) return
      clearTimeout(timer)
      timer = setTimeout(() => s.listeners.forEach((l) => l.tell()), 120)
    })
    s.watcher.on('error', () => { s.watcher?.close(); s.watcher = undefined })
  }
  s.listeners.add(listener)
  return () => {
    s.listeners.delete(listener)
    if (!s.listeners.size) { s.watcher?.close(); s.watcher = undefined }
  }
}

const LOCAL = new Set(['localhost', '127.0.0.1', '[::1]'])
const foreign = () => new VaultError(403, t('Cererea vine din altă pagină. Deschide Thinkfold și încearcă de acolo.', 'This request came from another page. Open Thinkfold and try from there.'))
const SELF = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
/** A trecut printr-un intermediar, cum e `tailscale serve`. Numele gazdei îl scrie cine cere, deci singur nu dovedește că cererea e de aici. */
const relayed = (h: Headers) => [...h.keys()].some((k) => k.startsWith('tailscale-')) || (h.has('x-forwarded-for') && !SELF.has(h.get('x-forwarded-for')!.trim()))

/** De unde vine cererea: de pe calculatorul ăsta sau de pe telefon, prin Tailscale. Pe oricine altcineva îl oprește. */
export function gate(req: Request, link = false): 'here' | 'phone' {
  const host = (req.headers.get('host') ?? '').toLowerCase()
  const here = LOCAL.has(host.replace(/:\d+$/, '')) && !relayed(req.headers)
  if (!here) {
    const phone = policy().phone === false ? undefined : config().phone
    if (!phone || host !== phone.host.toLowerCase()) throw new VaultError(403, t('Notițele se pot deschide doar de pe acest calculator.', 'Notes can only be opened from this computer.'))
    // Tailscale scrie singur cine a făcut cererea și șterge ce ar pretinde altcineva. Ce vine din internetul public, prin Funnel, nu trece.
    const who = req.headers.get('tailscale-user-login')?.toLowerCase()
    if (req.headers.has('tailscale-funnel-request') || !who || !phone.logins.includes(who)) throw new VaultError(403, t('Contul ăsta Tailscale nu are acces. Intră în Tailscale cu contul de pe calculator.', 'This Tailscale account doesn’t have access. Sign in to Tailscale with the account your computer uses.'))
  }
  // `link`: adresa se poate deschide și din afară, cum e codul QR citit cu camera.
  if (link) return here ? 'here' : 'phone'
  const site = req.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') throw foreign()
  const origin = req.headers.get('origin')
  if (origin && origin.replace(/^https?:\/\//, '').toLowerCase() !== host) throw foreign()
  return here ? 'here' : 'phone'
}

/** Serverul citește și scrie fișierele tale, deci răspunde doar paginii lui, deschise de tine. */
function guard(req: Request) {
  const from = gate(req)
  // Aplicația instalată cere și cheia. `pnpm dev` și testele simple merg fără, dar atunci nici telefonul nu are voie.
  if (process.env.THINKFOLD_LOCK || from === 'phone') {
    const k = key()
    if (!k || !inside(k, req.headers.get('cookie'))) throw new VaultError(401, t('Deschide Thinkfold din scurtătura lui sau cu `thinkfold open`.', 'Open Thinkfold from its shortcut or with `thinkfold open`.'))
  }
  return from
}

/** `only: 'here'` ține pentru calculator ce schimbă instalarea. */
export function api<C>(run: (req: Request, vault: Vault, ctx: C) => Promise<unknown>, only?: 'here', why?: () => string) {
  return (req: Request, ctx: C): Promise<Response> => mine.run(appLang(req.headers.get('accept-language')), async () => {
    await load(lang())
    try {
      const from = guard(req)
      if (only && from !== only) throw new VaultError(403, why?.() ?? t('Asta se poate face doar de pe calculator.', 'This can only be done on the computer.'))
      const out = await run(req, store().vault, ctx)
      return out instanceof Response ? out : Response.json(out, { headers: { 'Cache-Control': 'no-store' } })
    } catch (e) {
      const known = explain(e)
      if (known !== e) console.error(e)
      if (known) return Response.json({ error: known.message, ...known.data }, { status: known.status })
      return Response.json({ error: t('Nu am putut citi sau scrie pe disc. Mai încearcă o dată.', 'Couldn’t read or write to the disk. Try again.') }, { status: 500 })
    }
  })
}

export type PathCtx = { params: Promise<{ path: string[] }> }
/** Next le dă deja decodate: încă o decodare ar strica numele cu „%”. */
export const pathOf = async (ctx: PathCtx) => (await ctx.params).path.join('/')
const wrong = () => new VaultError(400, t('Cererea nu a putut fi citită. Reîncarcă pagina și încearcă din nou.', 'The request couldn’t be read. Reload the page and try again.'))
/** Corpul cererii: un obiect JSON. Orice altceva e cerere greșită, nu o problemă de disc. */
export async function body(req: Request): Promise<Record<string, unknown>> {
  const b: unknown = await req.json().catch(() => { throw wrong() })
  if (!b || typeof b !== 'object' || Array.isArray(b)) throw wrong()
  return b as Record<string, unknown>
}
export const form = (req: Request) => req.formData().catch(() => { throw wrong() })
export function str(v: unknown, what: string): string {
  if (typeof v !== 'string') throw new VaultError(400, t('Lipsește: {what}.', 'Missing: {what}.', { what }))
  return v
}
