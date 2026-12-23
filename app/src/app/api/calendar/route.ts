import { type Fields } from '../../../core/calendar'
import { api, str } from '../../../server/store'

const fields = (v: unknown): Fields => (v && typeof v === 'object' ? (v as Fields) : {})
export const POST = api(async (req, vault) => {
  const b = await req.json()
  return vault.addEntry(str(b.name, 'name'), fields(b.fields))
})
export const PUT = api(async (req, vault) => {
  const b = await req.json()
  return vault.editEntry(str(b.path, 'path'), fields(b.fields))
})
/** Bifează o plată dintr-o zi. */
export const PATCH = api(async (req, vault) => {
  const b = await req.json()
  return vault.tick(str(b.path, 'path'), str(b.day, 'day'), b.paid === true)
})
