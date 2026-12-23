import { t } from '../core/lang'
import { VaultError } from '../core/vault'
import { config, policy, port, setConfig } from './config'
import { run, which } from './run'

/**
 * Telefonul ajunge la Thinkfold prin rețeaua Tailscale a omului: criptată cap la cap, cu HTTPS, fără nimic deschis spre internet.
 * Serverul rămâne legat doar de 127.0.0.1; `tailscale serve` îi trimite cererile și spune cine le-a făcut.
 */
export interface Phone { installed: boolean; running: boolean; https: boolean; allowed: boolean; on: boolean; host?: string; login?: string; url?: string; open?: boolean }

const bin = () => process.env.THINKFOLD_TAILSCALE ?? which('tailscale', ['/Applications/Tailscale.app/Contents/MacOS/Tailscale', 'C:\\Program Files\\Tailscale\\tailscale.exe'])
const ask = (...args: string[]) => {
  const f = bin()
  if (!f) return null
  const r = run(f, args, 5000)
  try { return r.ok ? JSON.parse(r.out || '{}') : null } catch { return null }
}
interface Serve { Web?: Record<string, { Handlers?: Record<string, { Proxy?: string }> }>; TCP?: Record<string, unknown>; AllowFunnel?: Record<string, boolean> }

export function phone(): Phone {
  const allowed = policy().phone !== false
  const off = { installed: !!bin(), running: false, https: false, allowed, on: false }
  if (!off.installed) return off
  const s = ask('status', '--json')
  if (s?.BackendState !== 'Running') return off
  const host = (s.Self?.DNSName as string | undefined)?.replace(/\.$/, '')
  const login = s.User?.[s.Self?.UserID]?.LoginName as string | undefined
  const mine = config().phone
  const serve = (mine ? ask('serve', 'status', '--json') : null) as Serve | null
  const web = mine && serve?.Web?.[`${host}:${mine.port}`]?.Handlers?.['/']?.Proxy
  const on = allowed && !!mine && !!web && web.replace('localhost', '127.0.0.1').replace(/\/$/, '') === `http://127.0.0.1:${port()}`
  return { installed: true, running: true, https: !!s.CertDomains?.length, allowed, on, host, login, open: !!mine && !!serve?.AllowFunnel?.[`${host}:${mine.port}`], ...(on && { url: `https://${mine.host}` }) }
}

export function phoneOn(): Phone {
  const p = phone()
  if (!p.allowed) throw new VaultError(403, t('Firma ta a oprit accesul de pe telefon.', 'Your company has turned off phone access.'))
  if (!p.installed) throw new VaultError(404, t('Întâi instalează Tailscale pe calculator și pe telefon, cu același cont: https://tailscale.com/download', 'First install Tailscale on your computer and your phone, with the same account: https://tailscale.com/download'))
  if (!p.running || !p.host) throw new VaultError(409, t('Tailscale e instalat, dar nu e pornit. Deschide-l și intră în cont.', 'Tailscale is installed but not running. Open it and sign in.'))
  if (!p.login || p.login === 'tagged-devices') throw new VaultError(409, t('Calculatorul ăsta e în Tailscale ca dispozitiv comun, nu pe contul tău, deci nu pot ști că ești tu.', 'This computer is in Tailscale as a shared device, not under your account, so I can’t tell it is you.'))
  if (!p.https) throw new VaultError(409, t('Pornește certificatele HTTPS în Tailscale, la https://login.tailscale.com/admin/dns, apoi mai încearcă o dată.', 'Turn on HTTPS certificates in Tailscale, at https://login.tailscale.com/admin/dns, then try again.'))
  if (p.on) return p
  const serve = (ask('serve', 'status', '--json') ?? {}) as Serve
  // Nu călcăm peste altceva publicat de om pe același port.
  const free = [443, 8443, 10443].find((n) => !serve.TCP?.[n] && !serve.AllowFunnel?.[`${p.host}:${n}`])
  if (!free) throw new VaultError(409, t('Porturile 443, 8443 și 10443 sunt deja folosite în Tailscale. Eliberează unul.', 'Ports 443, 8443 and 10443 are already in use in Tailscale. Free one of them.'))
  const r = run(bin()!, ['serve', '--bg', `--https=${free}`, `http://127.0.0.1:${port()}`], 60_000)
  if (!r.ok) throw new VaultError(502, t(`Tailscale a răspuns: ${(r.err || r.out).trim().slice(0, 400)}`, `Tailscale replied: ${(r.err || r.out).trim().slice(0, 400)}`))
  setConfig({ phone: { host: free === 443 ? p.host : `${p.host}:${free}`, port: free, logins: [p.login.toLowerCase()] } })
  const now = phone()
  if (now.open) { phoneOff(); throw new VaultError(409, t('Portul e deschis spre internet prin Funnel, așa că am oprit. Închide Funnel și mai încearcă.', 'The port is open to the internet through Funnel, so I stopped. Turn Funnel off and try again.')) }
  if (!now.on) throw new VaultError(502, t('Tailscale nu a păstrat setarea.', 'Tailscale didn’t keep the setting.'))
  return now
}
export function phoneOff(): Phone {
  const mine = config().phone
  if (mine) {
    // Întâi închidem la noi: chiar dacă Tailscale nu răspunde, serverul nu mai primește pe nimeni.
    setConfig({ phone: undefined })
    const f = bin()
    if (f) run(f, ['serve', `--https=${mine.port}`, 'off'])
  }
  return phone()
}
