import { t } from '../../../core/lang'
import { api, form } from '../../../server/store'
import { VaultError } from '../../../server/vault'
import { addSources } from '../../../server/wiki'
const MAX = 300 * 1024 * 1024
/** Aduce documente: textul lor se citește aici, pe calculator. */
export const POST = api(async (req, vault) => {
  const files = (await form(req)).getAll('file').filter((f) => f instanceof File)
  if (!files.length) throw new VaultError(400, t('Lipsește documentul.', 'The document is missing.'))
  if (files.reduce((n, f) => n + f.size, 0) > MAX) throw new VaultError(413, t('Documentele depășesc 300 MB. Adu-le pe rând.', 'The documents are over 300 MB. Bring them in a few at a time.'))
  return addSources(vault, await Promise.all(files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) }))))
})
