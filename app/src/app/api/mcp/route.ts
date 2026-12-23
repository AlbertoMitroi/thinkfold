import { t as tr } from '../../../core/lang'
import { policy } from '../../../server/config'
import { connect, disconnect, tools } from '../../../server/connect'
import { me } from '../../../server/run'
import { api, str, body } from '../../../server/store'
import { VaultError } from '../../../server/vault'

const all = () => ({ mode: policy().mcp ?? 'full', tools: tools(), command: me('mcp') })
export const GET = api(async () => all(), 'here')
/** Leagă sau dezleagă un asistent. Schimbă setările lui, deci doar când omul apasă, de pe calculator. */
export const POST = api(async (req) => {
  const { id, on } = await body(req)
  if (policy().mcp === 'off') throw new VaultError(403, tr('Firma ta nu permite conectarea asistenților.', 'Your company doesn’t allow connecting assistants.'))
  const t = on === false ? disconnect(str(id, tr('asistentul', 'the assistant'))) : connect(str(id, tr('asistentul', 'the assistant')))
  return { ...all(), after: t.on ? t.after : undefined }
}, 'here')
