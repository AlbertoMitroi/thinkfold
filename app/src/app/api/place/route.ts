import { api, str, body } from '../../../server/store'
export const POST = api(async (req, vault) => {
  const b = await body(req)
  return vault.place(str(b.path, 'path'), str(b.inside, 'inside'))
})
