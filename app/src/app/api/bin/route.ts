import { api, str, body } from '../../../server/store'
export const GET = api(async (_, vault) => vault.bin())
export const POST = api(async (req, vault) => vault.restore(str((await body(req)).path, 'path')))
/** Fără cale, golește tot gunoiul. */
export const DELETE = api(async (req, vault) => {
  const { path } = await body(req)
  return vault.purge(path === undefined ? undefined : str(path, 'path'))
})
