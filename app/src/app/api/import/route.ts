import { t } from '../../../core/lang'
import type { Given } from '../../../core/import'
import { isPaper } from '../../../core/sources'
import { api, form } from '../../../server/store'
import { VaultError } from '../../../server/vault'
import { addSources } from '../../../server/wiki'
const MAX = 300 * 1024 * 1024
export const POST = api(async (req, vault) => {
  const files = (await form(req)).getAll('file').filter((f) => f instanceof File)
  if (!files.length) throw new VaultError(400, t('Lipsește fișierul.', 'The file is missing.'))
  if (files.reduce((n, f) => n + f.size, 0) > MAX) throw new VaultError(413, t('Fișierele depășesc 300 MB. Adu-le pe rând.', 'The files are over 300 MB. Bring them in a few at a time.'))
  const given: Given[] = await Promise.all(files.map(async (f) => ({ path: f.name, data: new Uint8Array(await f.arrayBuffer()) })))
  // Un PDF sau un Word nu e o notiță: textul lui merge la Surse.
  const papers = given.filter((f) => isPaper(f.path))
  const rest = given.filter((f) => !isPaper(f.path))
  const s = await addSources(vault, papers.map((f) => ({ name: f.path, data: f.data })))
  const b = await vault.bring(rest)
  return { ...b, sources: s.added.length, same: b.same + s.same, skipped: b.skipped + s.bad.length }
})
