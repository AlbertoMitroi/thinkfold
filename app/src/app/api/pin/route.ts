import { api, str, body } from '../../../server/store'
export const POST = api(async (req, vault) => {
  const b = await body(req)
  return vault.pin(str(b.path, 'path'), b.on === true)
})
