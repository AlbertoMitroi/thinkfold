import { api, str, body } from '../../../server/store'
export const POST = api(async (req, vault) => vault.search(str((await body(req)).query, 'query')))
