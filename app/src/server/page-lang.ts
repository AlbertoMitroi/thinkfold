// Limba paginilor din aplicație. `headers()` le face să se deseneze la cerere, deci alegerea din Setări se vede imediat.
import { headers } from 'next/headers'
import { pick } from '../core/lang'
import { appLang } from './lang'

export const pageLang = async () => appLang((await headers()).get('accept-language'))
/** Titlul filei, în limba paginii. */
export const titled = (ro: string, en: string) => async () => ({ title: pick(await pageLang())(ro, en) })
