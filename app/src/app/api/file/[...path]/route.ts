import { type PathCtx, api, pathOf } from '../../../../server/store'
export const GET = api<PathCtx>(async (_, vault, ctx) => {
  const { bytes, type } = await vault.image(await pathOf(ctx))
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=3600' } })
})
