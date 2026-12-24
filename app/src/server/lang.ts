// Ce limbă vorbim: `THINKFOLD_LANG` pentru o rulare, apoi alegerea omului, apoi browserul sau sistemul. Înainte de instalare, terminalul vorbește engleza.
import { existsSync } from 'node:fs'
import { type Lang, fromTag, isLang, speak } from '../core/lang'
import { load } from '../limbi'
import { READY } from '../limbi/ready'
import { at, config } from './config'
import { run } from './run'

/** `THINKFOLD_LANG` primește orice limbă, și una netradusă sau `xx`, ca s-o poți încerca. */
const forced = (v: string | undefined): Lang | undefined => (v === undefined ? undefined : isLang(v) ? v : fromTag(v))
/** Din setări, din browser și din sistem vin doar limbile traduse până la capăt. */
const offered = (v: unknown): Lang | undefined => READY.find((l) => l === v)
const tagged = (tag: string) => offered(fromTag(tag))

export function chosen(): Lang | undefined {
  // Un fișier de setări stricat se anunță în altă parte; limba nu are voie să oprească mesajul despre el.
  try { return forced(process.env.THINKFOLD_LANG) ?? offered(config().lang) } catch { return undefined }
}
/** Prima limbă pe care o știm din `Accept-Language`, în ordinea preferinței. */
export function accepted(header: string | null): Lang {
  const all = (header ?? '').split(',').map((part) => { const [tag, ...more] = part.trim().split(';'); return { tag, q: Number(more.join(';').match(/q=([\d.]+)/)?.[1] ?? 1) } })
  return all.filter((x) => x.q > 0).sort((a, b) => b.q - a.q).map((x) => tagged(x.tag)).find(Boolean) ?? 'en'
}
export function systemLang(): Lang {
  // Pe Mac, terminalul spune des `en_US` oricare ar fi limba sistemului.
  if (process.platform === 'darwin') { const first = run('defaults', ['read', '-g', 'AppleLanguages'], 3000).out.match(/[a-z]{2,3}(-\w+)*/i)?.[0]; if (first) return tagged(first) ?? 'en' }
  const env = [process.env.LC_ALL, process.env.LC_MESSAGES, process.env.LANG].find((v) => v && !/^(C|POSIX)\b/.test(v))
  return tagged((env ?? Intl.DateTimeFormat().resolvedOptions().locale).replace('_', '-')) ?? 'en'
}
/** Aplicația din browser. */
export const appLang = (accept: string | null) => chosen() ?? (accept ? accepted(accept) : systemLang())
/** Terminalul și serverul MCP. Până la prima instalare (încă nu există cheia) e engleza, iar `setup` întreabă de limbă. Cine a instalat înainte de întrebarea asta rămâne cu limba sistemului. */
export const cliLang = () => chosen() ?? (existsSync(at('key')) ? systemLang() : 'en')
/** Vorbește limba asta de acum: îi aduce întâi dicționarul, ca niciun mesaj să nu iasă în altă limbă. */
export async function talk(l: Lang) { await load(l); speak(l) }
