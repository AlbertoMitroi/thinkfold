// Ce limbă vorbim: `THINKFOLD_LANG` pentru o rulare, apoi alegerea omului, apoi browserul sau sistemul.
import type { Lang } from '../core/lang'
import { config } from './config'
import { run } from './run'

const known = (v: unknown): Lang | undefined => (v === 'ro' || v === 'en' ? v : undefined)
/** Româna are și codul „mo”, pus de unele sisteme din Moldova. */
const fromTag = (tag: string): Lang => (/^(ro|mo)\b/i.test(tag) ? 'ro' : 'en')

export function chosen(): Lang | undefined {
  // Un fișier de setări stricat se anunță în altă parte; limba nu are voie să oprească mesajul despre el.
  try { return known(process.env.THINKFOLD_LANG) ?? known(config().lang) } catch { return undefined }
}
/** Prima limbă pe care o știm din `Accept-Language`, în ordinea preferinței. */
export function accepted(header: string | null): Lang {
  const all = (header ?? '').split(',').map((part) => { const [tag, ...more] = part.trim().split(';'); return { tag, q: Number(more.join(';').match(/q=([\d.]+)/)?.[1] ?? 1) } })
  return fromTag(all.filter((x) => x.q > 0 && /^(ro|mo|en)\b/i.test(x.tag)).sort((a, b) => b.q - a.q)[0]?.tag ?? '')
}
export function systemLang(): Lang {
  // Pe Mac, terminalul spune des `en_US` oricare ar fi limba sistemului.
  if (process.platform === 'darwin') { const first = run('defaults', ['read', '-g', 'AppleLanguages'], 3000).out.match(/[a-z]{2,3}(-\w+)*/i)?.[0]; if (first) return fromTag(first) }
  const env = [process.env.LC_ALL, process.env.LC_MESSAGES, process.env.LANG].find((v) => v && !/^(C|POSIX)\b/.test(v))
  return fromTag((env ?? Intl.DateTimeFormat().resolvedOptions().locale).replace('_', '-'))
}
/** Aplicația din browser. */
export const appLang = (accept: string | null) => chosen() ?? (accept ? accepted(accept) : systemLang())
/** Terminalul și serverul MCP. */
export const cliLang = () => chosen() ?? systemLang()
