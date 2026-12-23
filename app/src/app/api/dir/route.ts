import { api, str, body } from '../../../server/store'
export const POST = api(async (req, vault) => {
  const b = await body(req)
  return vault.addDir(str(b.name, 'name'), str(b.inside, 'inside'))
})
/** Cu `name` redenumește, cu `inside` mută în alt dosar. */
export const PUT = api(async (req, vault) => {
  const b = await body(req)
  const path = str(b.path, 'path')
  return b.name === undefined ? vault.placeDir(path, str(b.inside, 'inside')) : vault.renameDir(path, str(b.name, 'name'))
})
/** Notițele din dosar merg la gunoi. */
export const DELETE = api(async (req, vault) => vault.dropDir(str((await body(req)).path, 'path')))
