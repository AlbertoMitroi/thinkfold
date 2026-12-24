import { spawn } from 'node:child_process'
import { openSync } from 'node:fs'
import pkg from '../../../../package.json'
import { t } from '../../../core/lang'
import { VaultError } from '../../../core/vault'
import { at, config, home, load, setConfig } from '../../../server/config'
import { me, which } from '../../../server/run'
import { api, body } from '../../../server/store'
import { known, newest, note, place, state, worker } from '../../../server/update'

const DAY = 24 * 60 * 60_000
const cli = () => process.env.THINKFOLD_CLI
function view() {
  const s = state()
  const on = !!worker()
  let why: string | undefined
  try { place(cli()) } catch (e) { why = (e as Error).message }
  return {
    version: pkg.version, can: !why, why, auto: !!config().check, latest: known(),
    step: on ? s.step ?? 'settle' : undefined, error: on ? undefined : s.error, wrong: s.wrong, fresh: s.seen === false && s.to === pkg.version,
  }
}

/** Fără cerere spre npm, decât dacă omul a ales verificarea zilnică. */
export const GET = api(async () => {
  if (config().check && !worker() && Date.now() - (state().checked ?? 0) > DAY) try {
    const { npm } = place(cli())
    note({ checked: Date.now() })
    await newest(npm)
  } catch {}
  return view()
}, 'here')

export const POST = api(async (req) => {
  const b = await body(req)
  if (b.seen === true) note({ seen: true })
  if (typeof b.auto === 'boolean') setConfig({ check: b.auto || undefined })
  if (b.check === true) await newest(place(cli()).npm)
  if (b.go === true) await go()
  return view()
}, 'here')

/** Pornește `thinkfold update` ca program de sine stătător: serverul ăsta se oprește în timpul lui. */
async function go() {
  place(cli())
  if (worker()) return
  note({ error: undefined, wrong: undefined })
  const log = openSync(at('update.log'), 'w', 0o600)
  let [file, ...args] = me('update')
  // systemd oprește odată cu serviciul și ce a pornit el, deci actualizarea primește locul ei.
  const scope = process.platform === 'linux' && process.env.INVOCATION_ID ? which('systemd-run') : null
  if (scope) [file, args] = [scope, ['--user', '--scope', '--quiet', '--collect', file, ...args]]
  const c = spawn(/*turbopackIgnore: true*/ file, args, { detached: true, stdio: ['ignore', log, log], windowsHide: true, cwd: home() })
  let dead = false
  c.on('error', () => { dead = true })
  c.on('exit', () => { dead = true })
  c.unref()
  for (let i = 0; i < 100 && !worker() && !dead; i++) await new Promise((r) => setTimeout(r, 100))
  if (!worker() && !state().error) throw new VaultError(500, load('update.log')?.trim().slice(-600) || t('Actualizarea nu a pornit. Încearcă din terminal: thinkfold update', 'The update didn’t start. Try it in a terminal: thinkfold update'))
}
