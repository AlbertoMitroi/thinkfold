import os from 'node:os'
import { api } from '../../../server/store'
export const GET = api(async (_, vault) => ({ root: vault.root.replace(os.homedir(), '~'), items: await vault.list(), dirs: await vault.dirs() }))
