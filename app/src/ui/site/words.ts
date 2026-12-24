import { LANGS, type Lang } from '../../core/lang'

/** Data, scrisă cu litere: „23 decembrie 2026”, „December 23, 2026”. */
export const day = (iso: string, l: Lang) => new Intl.DateTimeFormat(l === 'en' ? 'en-US' : LANGS[l].locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso))
