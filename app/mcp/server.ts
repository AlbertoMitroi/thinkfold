// Serverul MCP al Thinkfold, pe stdio: Claude, Codex și alți asistenți lucrează cu folderul de notițe.
import { t } from '../src/core/lang'
import { serveStdio } from '@modelcontextprotocol/server/stdio'
import { policy, vaultRoot } from '../src/server/config'
import { note } from '../src/server/journal'
import { bringTalks } from '../src/server/talks'
import { Vault } from '../src/server/vault'
import { thinkfold } from './tools'

export function serve(readOnly: boolean) {
  const rules = policy()
  if (rules.mcp === 'off') throw new Error(t('Firma ta nu permite conectarea asistenților.', 'Your company doesn’t allow connecting assistants.'))
  const vault = new Vault(vaultRoot())
  serveStdio(() => thinkfold(vault, {
    readOnly: readOnly || rules.mcp === 'read',
    log: (e) => { try { note(e) } catch (err) { console.error(err) } },
    machine: rules.conversations === false ? undefined : { bring: (from, write) => bringTalks(vault, from, { write }) },
  }))
}
