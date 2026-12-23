import { zipSync } from 'fflate'
import { api } from '../../../server/store'
/** Tot folderul, ca arhivă: notițe, planșe, imagini și gunoiul. */
export const GET = api(async (_, vault) => {
  const files = await vault.everything()
  const zip = zipSync(Object.fromEntries(files.map((f) => [f.path, [f.data, { mtime: new Date(f.mtime) }]])))
  return new Response(new Uint8Array(zip), { headers: { 'Content-Type': 'application/zip', 'Cache-Control': 'no-store' } })
})
