import { t } from '../../../core/lang'
import { READY } from '../../../limbi/ready'
import { setConfig } from '../../../server/config'
import { talk } from '../../../server/lang'
import { api, body } from '../../../server/store'
import { VaultError } from '../../../server/vault'

/** Limba aleasă în Setări. Stă în configurație, nu în notițe. */
export const PUT = api(async (req) => {
  const { lang } = await body(req)
  const to = READY.find((l) => l === lang)
  if (!to) throw new VaultError(400, t('Limba asta nu e tradusă încă.', 'That language is not available yet.'))
  setConfig({ lang: to })
  await talk(to)
  return { lang: to }
})
