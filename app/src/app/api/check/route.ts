import { api, str, body } from '../../../server/store'
export const POST = api(async (req, vault) => {
  const b = await body(req)
  return vault.check(str(b.path, 'path'), { at: Number(b.at) || 0, text: str(b.text, 'text') }, b.done === true)
})
