import { speak, t } from '../../../core/lang'
import { setConfig } from '../../../server/config'
import { api, body } from '../../../server/store'
import { VaultError } from '../../../server/vault'

/** Limba aleasă în Setări. Stă în configurație, nu în notițe. */
export const PUT = api(async (req) => {
  const { lang } = await body(req)
  if (lang !== 'ro' && lang !== 'en') throw new VaultError(400, t('Limba poate fi română sau engleză.', 'The language can be Romanian or English.'))
  setConfig({ lang })
  speak(lang)
  return { lang }
})
