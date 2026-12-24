import { spawnSync } from 'node:child_process'
import pkg from '../package.json'
import { t } from '../src/core/lang'
import { releases } from '../src/core/news'
import { config, policy, setConfig } from '../src/server/config'
import { connect, tools } from '../src/server/connect'
import { run } from '../src/server/run'
import { hold, newer, newest, note, place, replied } from '../src/server/update'
import { CLI, entry, show, start, stop, who } from './app'
import { ICONS, env, service, shortcut } from './install'
import * as native from './native'

export interface Settled { version: string; did: string[]; wrong: string[]; news: string[]; busy?: boolean }
export const busy = () => t('O actualizare e deja în lucru. Mai așteaptă puțin.', 'An update is already running. Wait a little.')

/**
 * Aranjează calculatorul pentru versiunea asta: serverul, aplicația, pornirea automată și legăturile cu asistenții.
 * O cheamă `thinkfold update` după npm, iar după o actualizare făcută altfel, prima pornire. Rulează mereu codul nou, deci orice mutare viitoare intră aici.
 * Atinge doar ce a pus Thinkfold și duce la pachetul ăsta. Notițele nu apar nicăieri.
 */
export async function settle({ restart, tell }: { restart: boolean; tell(percent: number): void }): Promise<Settled> {
  const out: Settled = { version: pkg.version, did: [], wrong: [], news: releases().find((r) => r.version === pkg.version)?.items ?? [] }
  const free = hold()
  if (!free) return { ...out, busy: true }
  try {
    const old = config().version
    const attempt = async (job: () => unknown) => { try { await job() } catch (e) { out.wrong.push((e as Error).message) } }
    note({ step: 'settle', error: undefined, wrong: undefined })
    // Întâi serverul, ca notițele să fie din nou la îndemână cât se descarcă aplicația.
    const s = await who()
    if (restart || s.is === 'mine') await start()

    const had = native.mine()
    let open = false
    if (config().app !== false && (had || shortcut.mine()) && native.weight() !== null) await attempt(async () => {
      const { was } = await native.add(env(), ICONS, tell)
      // Aplicația deschisă rulează încă fereastra veche.
      if (was || (had && old !== pkg.version && native.quit())) open = true
      if (had) return
      if (process.platform !== 'darwin') shortcut.add()
      open = true
      out.did.push(t('Thinkfold e acum o aplicație a calculatorului: {path}.', 'Thinkfold is now an app on your computer: {path}.', { path: native.where().replace(process.env.HOME || '\0', '~') }))
    })
    if (service.gone()) await attempt(() => { service.add(); out.did.push(t('Pornirea automată duce la versiunea nouă.', 'The autostart points to the new version.')) })
    if (policy().mcp !== 'off') for (const a of tools().filter((x) => x.gone)) await attempt(() => { connect(a.id); out.did.push(t('Am refăcut legătura cu {name}.', 'I renewed the link to {name}.', { name: a.name })) })

    setConfig({ version: pkg.version })
    note({ step: undefined, wrong: out.wrong.length ? out.wrong : undefined, ...(old !== pkg.version && { from: old, to: pkg.version, seen: false }) })
    if (open) { await start(); show(entry(), false) }
    return out
  } catch (e) { note({ step: undefined, error: (e as Error).message }); throw e } finally { free() }
}

/** Aduce versiunea nouă, apoi îi dă ei cuvântul. Serverul stă oprit doar cât npm schimbă fișierele. */
export async function update(tell: (percent: number) => void): Promise<Settled & { was: string }> {
  const { npm, prefix } = place(CLI)
  const free = hold()
  if (!free) throw new Error(busy())
  try {
    note({ step: 'look', error: undefined, wrong: undefined })
    const next = await newest(npm)
    if (!newer(next.version, pkg.version)) return { ...(await settle({ restart: false, tell })), was: pkg.version }
    const what = `thinkfold@${next.version}`
    note({ step: 'download', to: next.version })
    const got = run(npm, ['cache', 'add', what], 10 * 60_000)
    if (!got.ok) throw replied(got.err || got.out)
    const on = (await who()).is === 'mine'
    note({ step: 'install' })
    if (on) await stop()
    const put = run(npm, ['install', '-g', '--no-audit', '--no-fund', '--prefix', prefix, what], 10 * 60_000)
    if (!put.ok) {
      // npm a lăsat versiunea veche la locul ei, deci o repornim.
      if (on) run(process.execPath, [CLI, 'start'], 60_000)
      throw replied(put.err || put.out)
    }
    // De aici rulează codul nou.
    const r = spawnSync(process.execPath, [CLI, 'settle', '--json', ...(on ? ['--restart'] : [])], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'], timeout: 20 * 60_000, windowsHide: true })
    let after: Settled & { error?: string }
    try { after = JSON.parse(r.stdout) as typeof after } catch { throw new Error(r.error?.message ?? r.stdout.trim()) }
    if (after.error) throw new Error(after.error)
    return { ...after, was: pkg.version }
  } catch (e) { note({ step: undefined, error: (e as Error).message }); throw e } finally { free() }
}
