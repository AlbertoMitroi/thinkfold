import { t as tr } from '../../../core/lang'
import { policy } from '../../../server/config'
import { VaultError } from '../../../server/vault'
import { api, body } from '../../../server/store'
import { HERE, type Here, type Tally, always, bringTalks, logs, setAlways } from '../../../server/talks'

/** Ce asistenți au conversații pe calculatorul ăsta. Doar numără fișierele, nu le deschide. */
export const GET = api(async (_, vault) => {
  if (policy().conversations === false) return { here: [], always: [] }
  const all = await logs(HERE)
  return { here: HERE.filter((s) => all.some((l) => l.source === s)), always: await always(vault) }
})

const chosen = (from: unknown): Here[] => HERE.filter((s) => Array.isArray(from) && from.includes(s))
/** Alege din ce asistenți vin singure de acum încolo. */
export const PUT = api(async (req, vault) => {
  await setAlways(vault, chosen((await body(req)).from))
  return { always: await always(vault) }
})

let running: Promise<Tally> | undefined
export const POST = api(async (req, vault) => {
  if (policy().conversations === false) throw new VaultError(403, tr('Firma ta a oprit importul de conversații.', 'Your company has turned off conversation import.'))
  const { from, keep } = await body(req)
  const which = chosen(from)
  if (!which.length) throw new VaultError(400, tr('Alege de unde.', 'Choose where from.'))
  if (keep === true) await setAlways(vault, which)
  // Două ferestre deschise nu citesc de două ori aceleași jurnale.
  running ??= bringTalks(vault, which, { write: true }).finally(() => { running = undefined })
  const t = await running
  return { new: t.new, updated: t.updated, secrets: t.secrets }
})
