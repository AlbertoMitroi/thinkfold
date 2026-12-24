/** Limbile oferite omului: româna, engleza și cele traduse până la capăt. Lista o scrie `pnpm limbi` în `gata.json`. Stă separat, ca o pagină care arată doar lista să nu care și dicționarele. */
import { CODES, type Lang } from '../core/lang'
import done from './gata.json'

export const READY: Lang[] = CODES.filter((c) => c === 'ro' || c === 'en' || (done as string[]).includes(c))
/** Lista din care se alege la instalare: cea propusă întâi, apoi engleza, limba sistemului și restul. */
export const listed = (now: Lang, system: Lang): Lang[] => [...new Set<Lang>([now, 'en', system, ...READY])]
