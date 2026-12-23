import { type PathCtx, api, pathOf } from '../../../../server/store'
/** Documentul adus de om, mereu ca descărcare: un HTML străin nu se deschide în pagina noastră. */
export const GET = api<PathCtx>(async (_, vault, ctx) => {
  const { bytes, name } = await vault.original(await pathOf(ctx))
  return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(name).replace(/['()*]/g, (c) => '%' + c.charCodeAt(0).toString(16))}`, 'Cache-Control': 'no-store' } })
})
