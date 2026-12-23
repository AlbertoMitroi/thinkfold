import { t } from '../../../../core/lang'
import { type PathCtx, api, pathOf, str, body } from '../../../../server/store'
import type { Kind } from '../../../../core/doc'
import { VaultError } from '../../../../server/vault'

export const GET = api<PathCtx>(async (_, vault, ctx) => vault.read(await pathOf(ctx)))
export const PUT = api<PathCtx>(async (req, vault, ctx) => {
  const b = await body(req)
  return vault.write(await pathOf(ctx), str(b.text, 'text'), b.base === null ? null : str(b.base, 'base'))
})
/** Creează după nume: /api/doc/note sau /api/doc/board. */
export const POST = api<PathCtx>(async (req, vault, ctx) => {
  const kind = await pathOf(ctx)
  if (kind !== 'note' && kind !== 'board') throw new VaultError(400, t('Tip necunoscut.', 'Unknown type.'))
  const b = await body(req)
  return vault.create(str(b.name, 'name'), kind as Kind, b.text === undefined ? undefined : str(b.text, 'text'), str(b.inside ?? '', 'inside'))
})
export const DELETE = api<PathCtx>(async (_, vault, ctx) => vault.trash(await pathOf(ctx)))
