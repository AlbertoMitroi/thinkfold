import { t } from '../../../core/lang'
import { byRule, engines } from '../../../server/engines'
import { api, gate, str, body } from '../../../server/store'
import { VaultError } from '../../../server/vault'
import { current, runs, startWiki, stopWiki, undoWiki } from '../../../server/wiki'

export const GET = api(async (req) => ({ now: current(), runs: runs(), ...(new URL(req.url).searchParams.has('tot') && { engines: await engines(), byRule: byRule(), here: gate(req) === 'here' }) }))
/** Dă documentele asistentului ales. Costă din abonamentul omului, deci pornește doar la cererea lui, și doar de pe calculator: telefonul poate doar opri și anula. */
export const POST = api(async (req, vault) => {
  const b = await body(req)
  if (!Array.isArray(b.sources) || b.sources.length > 200) throw new VaultError(400, t('Alege documentele.', 'Choose the documents.'))
  const { run } = await startWiki(vault, { sources: b.sources.map((s: unknown) => str(s, t('documentul', 'the document'))), engine: str(b.engine, t('asistentul', 'the assistant')), model: b.model ? str(b.model, t('modelul', 'the model')) : undefined, notes: b.notes ? str(b.notes, t('indicațiile', 'the instructions')) : undefined })
  return { now: run }
}, 'here', () => t('Wiki-ul se pornește doar de pe calculator. De pe telefon îl poți opri sau anula.', 'You can only start the wiki on your computer. From your phone you can stop or undo it.'))
export const DELETE = api(async () => { await stopWiki(); return { now: current(), runs: runs() } })
/** Anulează o trecere întreagă. */
export const PUT = api(async (req, vault) => { const r = await undoWiki(vault, str((await body(req)).id, 'id')); return { back: r.back, kept: r.kept, runs: runs() } })
