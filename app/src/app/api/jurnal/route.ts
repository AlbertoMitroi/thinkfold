import { journal } from '../../../server/journal'
import { api } from '../../../server/store'
export const GET = api(async () => journal(60))
