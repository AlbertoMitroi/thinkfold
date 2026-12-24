#!/usr/bin/env node
// Comanda `thinkfold`: instalare, pornire, legătura cu asistenții, telefonul și notițele din terminal.
import { LANGS, type Lang, lang, named, speak, t } from '../src/core/lang'
import { READY, listed } from '../src/limbi/ready'
import { cliLang, systemLang, talk } from '../src/server/lang'
import { existsSync, rmSync, statSync } from 'node:fs'
import { createInterface } from 'node:readline/promises'
import pkg from '../package.json'
import { VaultError } from '../src/core/vault'
import { at, config, expand, home, policy, policyFile, port, setConfig, vaultRoot } from '../src/server/config'
import { IDS, connect, disconnect, tools } from '../src/server/connect'
import { journal } from '../src/server/journal'
import { code, key, renew, short } from '../src/server/pass'
import { phone, phoneOff, phoneOn } from '../src/server/phone'
import { me, run, which } from '../src/server/run'
import { CLI, entry, later, moved, packed, serve, show, start, stop, url, who } from './app'
import { type Args, Usage, agrees, language, parse } from './args'
import { Vault } from '../src/server/vault'
import { releases } from '../src/core/news'
import { ICONS, env, service, shortcut } from './install'
import { busy, settle, update } from './update'
import * as native from './native'
import type { Out } from './notes'

process.env.THINKFOLD_CLI ||= CLI
const help = () => t('Thinkfold {version}: al doilea creier, pe calculatorul tău.\n\nInstalare\n  setup              instalează și pornește aplicația (--dry-run doar arată planul)\n  open               deschide aplicația\n  start, stop        pornește sau oprește serverul local\n  status, doctor     ce merge și ce nu\n  app on|off         aplicația nativă, sau o fereastră de browser\n  service on|off     pornirea odată cu calculatorul\n  lang [cod]         limba aplicației și a terminalului\n  update             trece la versiunea nouă\n  news               ce e nou\n  uninstall          scoate tot, în afară de notițe\n\nAsistenți\n  connect            conectează Claude, Codex, Cursor, OpenCode și alții (--all, --list, --print)\n  disconnect <id>    deconectează un asistent\n  mcp                serverul MCP, pornit de asistenți (--read-only: doar citire)\n  journal            ce au schimbat asistenții\n  talks              conversațiile din Claude Code și Codex (--write le aduce)\n\nTelefon, prin Tailscale\n  phone on|off       pornește sau oprește accesul\n  phone code         codul QR și codul scurt\n  lock               deconectează toate telefoanele și browserele\n\nNotițe\n  search <cuvinte>   read <notiță>        recent          links <notiță>\n  add <text>         new <nume> [text]    append <notiță> <text>\n  todo [text]        done <sarcină>       tags\n  folders [dosar]    mkdir <nume>         move <notiță> <dosar>\n  rename <a> <b>     trash [notiță]       restore <cale>\n  import <fișiere>   export [arhivă]\n  export <notiță|dosar> --to docx|html|md|txt   [--out <cale>] [--force]\n\nCalendar\n  calendar           ce urmează în 30 de zile și ce e nebifat (--from --to)\n  calendar add <nume> --day AAAA-LL-ZZ [--kind abonament|plata|nastere|eveniment]\n                     [--every lunar|anual|saptamanal] [--sum 10 --currency RON] [--until <zi>]\n  calendar done <nume>   bifează plata (--day <zi>, --undo)\n  calendar export [fișier.ics]\n\nDocumente\n  sources            documentele aduse și ce e deja în wiki\n  sources add <...>  aduce PDF, Word, PowerPoint, HTML, Markdown, text\n  wiki <sursă...>    un asistent face pagini din ele (--new: toate cele noi)\n                     --with claude|codex|ollama  --model <nume>  --note "..."\n  wiki undo          anulează ultima rulare\n\nPeste tot: --json pentru programe. La new și mkdir: --folder <dosar>. Instalare: --lang <cod>, --vault <folder>, --port <număr>, --yes.\nFolderul de notițe: $THINKFOLD_VAULT sau cel ales la setup.', 'Thinkfold {version}: a second brain, on your own computer.\n\nSetup\n  setup              install and start the app (--dry-run only shows the plan)\n  open               open the app\n  start, stop        start or stop the local server\n  status, doctor     what works and what does not\n  app on|off         the native app, or a browser window\n  service on|off     start when the computer starts\n  lang [code]        the language of the app and the terminal\n  update             move to the new version\n  news               what’s new\n  uninstall          remove everything except your notes\n\nAssistants\n  connect            connect Claude, Codex, Cursor, OpenCode and others (--all, --list, --print)\n  disconnect <id>    disconnect an assistant\n  mcp                the MCP server, started by assistants (--read-only: reading only)\n  journal            what assistants changed\n  talks              chats from Claude Code and Codex (--write imports them)\n\nPhone, over Tailscale\n  phone on|off       turn access on or off\n  phone code         the QR code and the short code\n  lock               sign out all phones and browsers\n\nNotes\n  search <words>     read <note>          recent          links <note>\n  add <text>         new <name> [text]    append <note> <text>\n  todo [text]        done <task>          tags\n  folders [folder]   mkdir <name>         move <note> <folder>\n  rename <a> <b>     trash [note]         restore <path>\n  import <files>     export [archive]\n  export <note|folder> --to docx|html|md|txt   [--out <path>] [--force]\n\nCalendar\n  calendar           the next 30 days and what is not checked off (--from --to)\n  calendar add <name> --day YYYY-MM-DD [--kind subscription|payment|birthday|event]\n                     [--every monthly|yearly|weekly] [--sum 10 --currency EUR] [--until <date>]\n  calendar done <name>   check off the payment (--day <date>, --undo)\n  calendar export [file.ics]\n\nDocuments\n  sources            the imported documents and what is already in the wiki\n  sources add <...>  import PDF, Word, PowerPoint, HTML, Markdown, text\n  wiki <source...>   an assistant makes pages from them (--new: all the new ones)\n                     --with claude|codex|ollama  --model <name>  --note "..."\n  wiki undo          undo the last run\n\nEverywhere: --json for programs. For new and mkdir: --folder <folder>. Setup: --lang <code>, --vault <folder>, --port <number>, --yes.\nThe notes folder: $THINKFOLD_VAULT or the one chosen at setup.', { version: pkg.version })

const { stdout, stderr, stdin } = process
let args: Args
const ask = async (q: string, yes: boolean) => {
  if (args.on('yes') || !stdin.isTTY) return yes
  const rl = createInterface({ input: stdin, output: stderr })
  const a = (await rl.question(`${q} [${yes ? t('D/n', 'Y/n') : t('d/N', 'y/N')}] `)).trim()
  rl.close()
  return a ? agrees(a) : yes
}
const connected = (name: string) => t('Conectat: {name}.', 'Connected: {name}.', { name })
const failed = (why: string) => t('Nu a mers: {why}', 'Failed: {why}', { why })
const tilde = (p: string) => p.replace(process.env.HOME || '\0', '~')

const tell = (percent: number) => { if (stderr.isTTY) stderr.write(`\r${t('Descarc aplicația: {percent}%', 'Downloading the app: {percent}%', { percent })}${percent === 100 ? '\n' : ''}`) }
/** Pune aplicația nativă. Dacă cea veche era deschisă, o redeschide pe cea nouă. */
async function putApp() {
  const { was } = await native.add(env(), ICONS, tell)
  setConfig({ app: undefined })
  if (was) show(entry(), false)
}
const dashes = (items: string[]) => items.map((x) => `- ${x}`).join('\n')

/** Întâi limba, ca omul să înțeleagă planul pe care îl aprobă. Se scrie abia după ce spune „da”. */
async function pickLang(): Promise<Lang | undefined> {
  const asked = args.get('lang')
  let next = asked === undefined ? undefined : READY.find((l) => l === asked.toLowerCase())
  if (asked !== undefined && !next) throw new Usage(t('Nu știu limba „{asked}”. Știu: {codes}.', 'I don’t know the language “{asked}”. I know: {codes}.', { asked, codes: READY.join(', ') }))
  if (!next && READY.length > 1 && stdin.isTTY && !process.env.THINKFOLD_LANG && !args.on('yes') && !args.on('dry-run')) {
    const list = listed(lang(), systemLang())
    stderr.write(list.map((l, i) => `${String(i + 1).padStart(4)}  ${LANGS[l].name}\n`).join(''))
    const rl = createInterface({ input: stdin, output: stderr })
    while (!next) next = language(await rl.question(`${t('Scrie numărul limbii tale. Enter alege {name}:', 'Type the number of your language. Enter picks {name}:', { name: LANGS[list[0]].name })} `), list)
    rl.close()
    stderr.write('\n')
  }
  if (next) await talk(next)
  return next
}

async function setup(): Promise<Out> {
  const picked = await pickLang()
  const rules = policy()
  const folder = args.get('vault')
  if (folder && rules.vault && expand(folder) !== expand(rules.vault)) throw new VaultError(403, t('Firma ta ține notițele în {vault}.', 'Your company keeps the notes in {vault}.', { vault: rules.vault }))
  const p = args.get('port')
  if (p !== undefined && !(Number.isInteger(Number(p)) && Number(p) > 1023 && Number(p) < 65536)) throw new Usage(t('--port cere un număr între 1024 și 65535.', '--port needs a number between 1024 and 65535.'))
  const found = rules.mcp === 'off' ? [] : tools()
  const pick = args.get('connect')
  const ids = pick === 'none' ? [] : pick && pick !== 'all' ? pick.split(',').map((s) => s.trim()) : found.map((a) => a.id)
  const bad = ids.find((i) => !IDS.includes(i))
  if (bad) throw new Usage(t('Nu știu asistentul „{bad}”. Știu: {IDS}.', 'I don’t know the assistant “{bad}”. I know: {IDS}.', { bad, IDS: IDS.join(', ') }))
  const root = folder ? expand(folder) : vaultRoot()
  const names = ids.map((i) => found.find((a) => a.id === i)?.name ?? i).join(', ')
  const heavy = args.on('no-shortcut') || args.on('no-app') ? null : native.weight()
  const mac = process.platform === 'darwin'
  const plan = [
    (args.on('yes') || args.on('dry-run') || !stdin.isTTY) && (picked ? t('Limba: {name}.', 'Language: {name}.', { name: named(lang(), [lang()]) }) : t('Limba e {name}. Alta se alege cu `--lang`: {codes}.', 'The language is {name}. Pick another with `--lang`: {codes}.', { name: named(lang(), [lang()]), codes: READY.join(', ') })),
    existsSync(root) ? t('Notițele stau în {root} (există deja, nu îl schimb).', 'Notes live in {root} (it exists, I won’t change it).', { root: tilde(root) }) : t('Notițele stau în {root} (îl creez).', 'Notes live in {root} (I’ll create it).', { root: tilde(root) }),
    t('Serverul pornește pe {p}, doar pentru calculatorul ăsta.', 'The server starts on {p}, for this computer only.', { p: url(Number(p) || port()) }),
    !args.on('no-service') && t('Pornește singur odată cu calculatorul.', 'It starts by itself with the computer.'),
    heavy !== null && (heavy ? t('Pun aplicația Thinkfold în {path}. Descarc o singură dată Electron ({mb} MB), de pe github.com.', 'I put the Thinkfold app in {path}. I download Electron once ({mb} MB), from github.com.', { path: tilde(native.where()), mb: heavy }) : t('Pun aplicația Thinkfold în {path}.', 'I put the Thinkfold app in {path}.', { path: tilde(native.where()) })),
    !args.on('no-shortcut') && !(mac && heavy !== null) && t('Pun iconița Thinkfold în {shortcut}.', 'I put the Thinkfold icon in {shortcut}.', { shortcut: tilde(shortcut.where()) }),
    ids.length ? t('Conectez prin MCP: {names}.', 'Connecting over MCP: {names}.', { names }) : t('Nu conectez niciun asistent.', 'No assistant will be connected.'),
  ].filter((x) => x !== false)
  if (args.on('dry-run')) return { data: { plan, vault: root, connect: ids }, text: `${t('Ce ar face:', 'What it would do:')}\n${plan.map((l) => `- ${l}`).join('\n')}\n\n${t('Nu am schimbat nimic. Rulează `thinkfold setup --yes` ca să pornesc.', 'Nothing changed. Run `thinkfold setup --yes` to start.')}` }
  if (!args.on('yes')) {
    if (!stdin.isTTY) throw new Usage(t('Arată-i omului ce spune `thinkfold setup --dry-run`, apoi rulează `thinkfold setup --yes`.', 'Show the person what `thinkfold setup --dry-run` says, then run `thinkfold setup --yes`.'))
    stderr.write(plan.map((l) => `- ${l}\n`).join(''))
    if (!(await ask(t('Pornesc?', 'Start?'), true))) return { data: { done: false }, text: t('Nu am schimbat nimic.', 'Nothing changed.') }
  }
  const moved = (await who()).is === 'mine' && (folder !== undefined || (p !== undefined && Number(p) !== port()))
  if (moved) await stop()
  if (!rules.vault && (folder || process.env.THINKFOLD_VAULT)) setConfig({ vault: root })
  if (p) setConfig({ port: Number(p) })
  // Fără o alegere, limba se scrie doar la prima instalare (încă nu există cheia): cine are deja aplicația rămâne cu limba din browser.
  if (picked || (!config().lang && !existsSync(at('key')))) setConfig({ lang: lang() })
  // Tot ce ar muta o actualizare face chiar `setup`, mai jos.
  setConfig({ version: pkg.version, app: args.on('no-app') ? false : undefined })
  await new Vault(root).ready()
  await start()
  const did: string[] = [t('Merge pe {url}.', 'Running on {url}.', { url: url() })]
  const wrong: string[] = []
  // Ce ține de sistem poate fi interzis pe un calculator de firmă. Aplicația merge și fără, deci spunem și continuăm.
  const attempt = (what: string, job: () => void) => { try { job(); did.push(what) } catch (e) { wrong.push((e as Error).message) } }
  if (!args.on('no-service')) attempt(t('Pornește odată cu calculatorul.', 'Starts with the computer.'), () => service.add())
  if (heavy !== null) try { await putApp(); did.push(t('Aplicația e în {path}.', 'The app is in {path}.', { path: tilde(native.where()) })) } catch (e) { wrong.push(`${(e as Error).message} ${t('Până atunci, Thinkfold se deschide într-o fereastră de browser. Mai încerci cu `thinkfold app on`.', 'Until then, Thinkfold opens in a browser window. Try again with `thinkfold app on`.')}`) }
  if (args.on('no-app')) attempt(t('Thinkfold se deschide într-o fereastră de browser.', 'Thinkfold opens in a browser window.'), () => native.remove())
  if (!args.on('no-shortcut') && !(mac && native.has())) attempt(t('Iconița e în {shortcut}.', 'The icon is in {shortcut}.', { shortcut: tilde(shortcut.where()) }), () => shortcut.add())
  const after: string[] = []
  for (const id of ids) attempt(connected(found.find((a) => a.id === id)?.name ?? id), () => { const a = connect(id); if (a.after) after.push(a.after) })
  if (!args.on('no-open')) show(entry(), args.on('browser'))
  if (wrong.length) process.exitCode = 3
  return {
    data: { url: url(), vault: root, did, wrong, after },
    text: [...did, ...wrong.map((w) => failed(w)), ...after, t('Pornește din nou asistentul, ca să vadă Thinkfold. Apoi întreabă-l: „Ce știi despre mine din Thinkfold?”', 'Restart your assistant so it sees Thinkfold. Then ask it: “What do you know about me from Thinkfold?”'), t('Pentru telefon: thinkfold phone on', 'For your phone: thinkfold phone on')].join('\n'),
  }
}

async function qr(p: ReturnType<typeof phone>): Promise<Out> {
  const k = key(true)!
  const link = `${p.url}/api/intra?c=${code(k, 10 * 60_000)}`
  const { renderUnicodeCompact } = await import('uqr')
  return { data: { ...p, link, code: short(k) }, text: `${renderUnicodeCompact(link, { border: 2 })}\n\n${t('Scanează cu telefonul, sau deschide {url} și scrie codul {k}.\nMerge cel mult zece minute. Telefonul are nevoie de Tailscale pornit, pe același cont, iar calculatorul trebuie să fie pornit.', 'Scan with your phone, or open {url} and type the code {k}.\nIt works for ten minutes at most. Your phone needs Tailscale on, with the same account, and the computer has to be on.', { url: p.url, k: short(k) })}` }
}

async function status(deep: boolean): Promise<Out> {
  const rules = policy()
  const s = await who()
  const root = vaultRoot()
  const ph = phone()
  const all = tools()
  const rows: [string, boolean | null, string][] = [
    ['Server', s.is === 'mine', s.is === 'mine' ? t('merge pe {url}, versiunea {version}', 'running on {url}, version {version}', { url: url(), version: s.version }) : s.is === 'free' ? t('oprit. Pornește-l cu `thinkfold start`', 'stopped. Start it with `thinkfold start`') : s.version ? t('portul {port} e folosit de alt Thinkfold', 'port {port} is used by another Thinkfold', { port: port() }) : t('portul {port} e folosit de alt program', 'port {port} is used by another program', { port: port() })],
    [t('Notițe', 'Notes'), existsSync(root), tilde(root)],
    [t('La pornire', 'At startup'), service.has() || null, service.has() ? t('da', 'yes') : t('nu', 'no')],
    [t('Asistenți', 'Assistants'), all.some((x) => x.stale) ? false : all.some((x) => x.on) || null, all.map((x) => `${x.name}: ${x.stale ? t('conexiunea e veche, rulează `thinkfold connect {id}`', 'old connection, run `thinkfold connect {id}`', { id: x.id }) : x.on ? t('conectat', 'connected') : t('neconectat', 'not connected')}`).join(', ') || t('niciunul găsit', 'none found')],
    [t('Telefon', 'Phone'), ph.open ? false : ph.on || null, ph.open ? t('PORTUL E DESCHIS SPRE INTERNET prin Funnel. Închide-l în Tailscale.', 'THE PORT IS OPEN TO THE INTERNET through Funnel. Close it in Tailscale.') : ph.on ? ph.url! : !ph.allowed ? t('oprit de firmă', 'turned off by your company') : !ph.installed ? t('fără Tailscale', 'no Tailscale') : ph.running ? t('oprit', 'off') : t('Tailscale e oprit', 'Tailscale is off')],
  ]
  if (deep) rows.push(
    ['Node', Number(process.versions.node.split('.')[0]) >= 22, process.versions.node],
    ...(existsSync(root) && process.platform !== 'win32' ? [['Folder', null, statSync(root).mode & 0o077 ? t('îl pot citi și alte conturi de pe calculator. Îl închizi cu: chmod 700 "{root}"', 'other accounts on this computer can read it. Close it with: chmod 700 "{root}"', { root: tilde(root) }) : t('doar al tău', 'only yours')] as [string, null, string]] : []),
    [t('Pachet', 'Package'), packed(), packed() ? t('întreg', 'complete') : t('lipsește serverul', 'the server is missing')],
    [t('Aplicație', 'App'), native.has() || null, native.has() ? tilde(native.where()) : t('se deschide într-o fereastră de browser', 'opens in a browser window')],
    [t('Iconiță', 'Icon'), shortcut.has() || null, shortcut.has() ? tilde(shortcut.where()) : t('nu e pusă', 'not added')],
    [t('Reguli', 'Rules'), null, Object.keys(rules).length ? `${JSON.stringify(rules)}` : t('niciuna ({policyFile})', 'none ({policyFile})', { policyFile: policyFile() })],
  )
  if (deep && rows.some(([, ok]) => ok === false)) process.exitCode = 1
  return { data: { version: pkg.version, server: s, url: url(), vault: root, service: service.has(), tools: all, phone: ph, policy: rules }, text: rows.map(([n, ok, v]) => `${ok === null ? '·' : ok ? '✓' : '✗'} ${n.padEnd(11)} ${v}`).join('\n') }
}

const COMMANDS: Record<string, (w: string[]) => Promise<Out | void>> = {
  setup,
  async open() { await start(); const link = entry(); if (args.on('print')) return { data: { url: link }, text: link }; show(link, args.on('browser')); return { data: { url: url() }, text: t('Deschis: {url}', 'Opened: {url}', { url: url() }) } },
  async start() { const u = await start(); return { data: { url: u }, text: t('Merge pe {u}. Deschide-l cu `thinkfold open`.', 'Running on {u}. Open it with `thinkfold open`.', { u }) } },
  async stop() { const did = await stop(); return { data: { stopped: did }, text: did ? t('Oprit.', 'Stopped.') : t('Nu era pornit.', 'It was not running.') } },
  async restart() { await stop(); const u = await start(); return { data: { url: u }, text: t('Merge pe {u}.', 'Running on {u}.', { u }) } },
  async serve() { await serve() },
  async app([to]) {
    if (to === 'on') { await putApp(); shortcut.add() } else if (to === 'off') { setConfig({ app: false }); native.remove(); native.forget(); shortcut.add() } else if (to) throw new Usage(t('Scrie așa: thinkfold app on|off', 'Usage: thinkfold app on|off'))
    const on = native.has()
    return { data: { on, path: on ? native.where() : null }, text: on ? t('Aplicația e în {path}.', 'The app is in {path}.', { path: tilde(native.where()) }) : t('Thinkfold se deschide într-o fereastră de browser.', 'Thinkfold opens in a browser window.') }
  },
  status: () => status(false),
  doctor: () => status(true),
  async service([to]) {
    if (to === 'on') service.add(); else if (to === 'off') service.remove(); else if (to) throw new Usage(t('Scrie așa: thinkfold service on|off', 'Usage: thinkfold service on|off'))
    return { data: { on: service.has() }, text: service.has() ? t('Pornește odată cu calculatorul.', 'Starts with the computer.') : t('Nu pornește singur.', 'Doesn’t start by itself.') }
  },
  async lang([to]) {
    const next = READY.find((x) => x === to)
    if (to && !next) throw new Usage(t('Scrie așa: thinkfold lang {codes}', 'Usage: thinkfold lang {codes}', { codes: READY.join('|') }))
    if (next) { setConfig({ lang: next }); await talk(next) }
    return { data: { lang: lang() }, text: t('Limba: {name}.', 'Language: {name}.', { name: named(lang(), [lang()]) }) }
  },
  async connect(w) {
    if (args.on('print')) { const [command, ...rest] = me('mcp'); return { data: { command, args: rest }, text: `${t('Orice asistent care știe MCP pornește serverul așa:', 'Any assistant that speaks MCP starts the server like this:')}\n\n${JSON.stringify({ mcpServers: { thinkfold: { command, args: rest } } }, null, 2)}` } }
    if (policy().mcp === 'off') throw new VaultError(403, t('Firma ta nu permite conectarea asistenților.', 'Your company doesn’t allow connecting assistants.'))
    const all = tools()
    if (!w.length && !args.on('all')) return { data: all, text: `${all.map((a) => `${a.on ? '✓' : '·'} ${a.id.padEnd(15)} ${a.name}`).join('\n') || t('Niciun asistent cunoscut pe calculatorul ăsta.', 'No known assistant on this computer.')}\n\n${t('Conectează unul cu `thinkfold connect <id>`, pe toți cu `thinkfold connect --all`. Pentru altul: `thinkfold connect --print`.', 'Connect one with `thinkfold connect <id>`, all of them with `thinkfold connect --all`. For another one: `thinkfold connect --print`.')}` }
    const out = (args.on('all') ? all.map((a) => a.id) : w).map((id) => { try { return { ...connect(id), error: undefined } } catch (e) { if (!args.on('all')) throw e; process.exitCode = 3; return { id, name: id, on: false, error: (e as Error).message } } })
    return { data: out, text: out.map((a) => (a.error ? t('Nu a mers la {name}: {error}', 'Failed for {name}: {error}', { name: a.name, error: a.error }) : 'after' in a && a.after ? `${connected(a.name)} ${a.after}` : connected(a.name))).join('\n') }
  },
  async disconnect(w) {
    if (!w.length) throw new Usage(t('Scrie așa: thinkfold disconnect <id>', 'Usage: thinkfold disconnect <id>'))
    const out = w.map(disconnect)
    return { data: out, text: out.map((a) => `${a.on ? t('Încă conectat', 'Still connected') : t('Deconectat', 'Disconnected')}: ${a.name}.`).join('\n') }
  },
  async mcp() { (await import('../mcp/server')).serve(args.on('read-only')) },
  async journal() { const max = Number(args.get('max') ?? 50); if (!Number.isInteger(max) || max < 1) throw new Usage(t('--max cere un număr întreg.', '--max needs a whole number.')); const all = journal(max); return { data: all, text: all.map((e) => `${e.at.slice(0, 16).replace('T', ' ')}  ${e.who}  ${e.did}${e.about ? `: ${e.about}` : ''}`).join('\n') || t('Asistenții nu au schimbat încă nimic.', 'Assistants haven’t changed anything yet.') } },
  async phone([to]) {
    if (to === 'on') { await start(); return qr(phoneOn()) }
    if (to === 'off') { const p = phoneOff(); return { data: p, text: t('Telefonul nu mai are acces.', 'Your phone no longer has access.') } }
    if (to && to !== 'code' && to !== 'status') throw new Usage(t('Scrie așa: thinkfold phone on|off|code|status', 'Usage: thinkfold phone on|off|code|status'))
    const p = phone()
    if (to === 'code') { if (!p.on) throw new VaultError(409, t('Întâi pornește accesul: thinkfold phone on', 'Turn access on first: thinkfold phone on')); return qr(p) }
    return { data: p, text: p.on ? t('Pornit: {url}', 'On: {url}', { url: p.url }) : t('Oprit. Îl pornești cu `thinkfold phone on`.', 'Off. Turn it on with `thinkfold phone on`.') }
  },
  async lock() { renew(); return { data: { locked: true }, text: t('Toate browserele și telefoanele sunt deconectate. Intri din nou cu `thinkfold open`.', 'All browsers and phones are signed out. Sign back in with `thinkfold open`.') } },
  async update() {
    const r = await update(tell)
    if (r.wrong.length) process.exitCode = 3
    const now = r.was === r.version
      ? t('Ai deja cea mai nouă versiune, {version}.', 'You already have the newest version, {version}.', { version: r.version })
      : `${t('Acum ai versiunea {now}.', 'You now have version {now}.', { now: r.version })}${r.news.length ? `\n\n${t('Ce e nou', 'What’s new')}\n${dashes(r.news)}\n` : ''}`
    return { data: r, text: [now, ...r.did, ...r.wrong.map((w) => failed(w))].join('\n') }
  },
  /** Partea de după npm, chemată de `update` și de prima pornire a unei versiuni noi. Nu e în `help`: singură nu are ce face. */
  async settle() {
    const r = await settle({ restart: args.on('restart'), tell })
    return { data: r, text: r.busy ? busy() : [t('Totul e aranjat pentru versiunea {version}.', 'Everything is in place for version {version}.', { version: r.version }), ...r.did, ...r.wrong.map((w) => failed(w))].join('\n') }
  },
  async news() {
    const all = releases()
    return { data: all, text: all.map((r) => `${r.version}  ${r.day}\n${dashes(r.items)}`).join('\n\n') }
  },
  async uninstall() {
    const root = vaultRoot()
    // Ca la `setup` și `wiki`: un script fără --yes trebuie să afle că nu s-a făcut nimic.
    if (!args.on('yes') && !stdin.isTTY) process.exitCode = 2
    if (!args.on('yes') && (!stdin.isTTY || !(await ask(t('Scot Thinkfold? Notițele rămân unde sunt.', 'Remove Thinkfold? Your notes stay where they are.'), false)))) return { data: { done: false }, text: t('Nu am schimbat nimic. Pentru confirmare: thinkfold uninstall --yes', 'Nothing changed. To confirm: thinkfold uninstall --yes') }
    const wrong: string[] = []
    const attempt = (job: () => unknown) => { try { job() } catch (e) { wrong.push((e as Error).message) } }
    if (config().phone) attempt(phoneOff)
    for (const a of tools()) if (a.on) attempt(() => { if (disconnect(a.id).on) throw new Error(t('{name} e încă conectat. Scoate „thinkfold” din setările lui.', '{name} is still connected. Remove “thinkfold” from its settings.', { name: a.name })) })
    attempt(() => service.remove())
    attempt(() => native.remove())
    attempt(() => native.forget())
    attempt(() => shortcut.remove())
    try { await stop() } catch (e) { wrong.push((e as Error).message) }
    // Doar fișierele noastre, pe nume: dacă omul a pus notițele în același loc, nu le atingem.
    for (const f of ['config.json', 'key', 'server.log', 'jurnal.jsonl', 'jurnal.vechi.jsonl', 'update.json', 'update.log', 'update.lock']) rmSync(at(f), { force: true })
    rmSync(at('wiki'), { recursive: true, force: true })
    try { (await import('node:fs')).rmdirSync(home()) } catch {}
    if (wrong.length) process.exitCode = 3
    return { data: { done: true, vault: root, wrong }, text: [...wrong.map((w) => failed(w)), t('Gata. Notițele au rămas în {root}.', 'Done. Your notes are still in {root}.', { root: tilde(root) }), t('Ultimul pas: npm uninstall -g thinkfold', 'Last step: npm uninstall -g thinkfold')].join('\n') }
  },
}
const NOTES = new Set(['search', 'read', 'recent', 'links', 'tags', 'todo', 'done', 'add', 'new', 'append', 'folders', 'mkdir', 'move', 'rename', 'trash', 'restore', 'export', 'import', 'talks', 'sources', 'wiki', 'calendar'])

/**
 * `update` din 0.1.0 pune pachetul nou, cere `--version` și scrie răspunsul în propoziția lui, „Acum ai versiunea {…}.”, apoi se oprește.
 * E singurul loc din care mutarea poate porni când serverul era oprit și din care omul poate afla ce urmează.
 */
function arriving(): string {
  if (stdout.isTTY || !existsSync(at('key')) || config().version || !moved()) return ''
  later()
  if (config().app === false || !shortcut.mine() || !native.weight()) return ''
  return `. ${t('Thinkfold devine acum o aplicație a calculatorului: se descarcă ({mb} MB) și se deschide singură, în câteva minute', 'Thinkfold is now becoming an app on your computer: it downloads ({mb} MB) and opens by itself in a few minutes', { mb: native.weight()! })}`
}

async function main() {
  const l = cliLang()
  await talk(l)
  args = parse(process.argv.slice(2))
  const [name, ...rest] = args.words
  // Uneltele pentru asistenți vorbesc doar română sau engleză.
  if (name === 'mcp' && l !== 'ro') speak('en')
  if (args.on('version')) return void stdout.write(pkg.version + arriving() + '\n')
  if (!name || name === 'help' || args.on('help')) return void stdout.write(help() + '\n')
  const cmd = Object.hasOwn(COMMANDS, name) ? COMMANDS[name] : null
  if (!cmd && !NOTES.has(name)) throw new Usage(t('Nu știu comanda „{name}”. Vezi `thinkfold help`.', 'I don’t know the command “{name}”. See `thinkfold help`.', { name }))
  if (args.get('vault') && name !== 'setup') process.env.THINKFOLD_VAULT = args.get('vault')
  const out = cmd ? await cmd(rest) : await (await import('./notes')).NOTES[name](args, rest)
  if (out) stdout.write((args.on('json') ? JSON.stringify(out.data, null, 2) : out.text) + '\n')
}
main().catch((e: unknown) => {
  const known = e instanceof Usage || e instanceof VaultError || e instanceof Error
  const { code, path } = e as NodeJS.ErrnoException
  const text = code === 'ENOENT' && path ? t('Nu găsesc {path}.', 'I can’t find {path}.', { path }) : known ? (e as Error).message : String(e)
  if (process.argv.includes('--json')) stdout.write(JSON.stringify({ error: text }) + '\n')
  else stderr.write(text + '\n')
  process.exitCode = e instanceof Usage ? 2 : 1
})
