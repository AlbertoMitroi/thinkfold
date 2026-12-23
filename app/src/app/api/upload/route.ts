import { t } from '../../../core/lang'
import { api, form } from '../../../server/store'
import { VaultError } from '../../../server/vault'
export const POST = api(async (req, vault) => {
  const file = (await form(req)).get('file')
  if (!(file instanceof File)) throw new VaultError(400, t('Lipsește fișierul.', 'The file is missing.'))
  if (file.size > 25 * 1024 * 1024) throw new VaultError(413, t('Imaginea depășește 25 MB.', 'The image is over 25 MB.'))
  return vault.upload(file.name, new Uint8Array(await file.arrayBuffer()))
})
