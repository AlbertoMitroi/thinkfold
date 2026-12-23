/** Limbile interfeței. Textele stau perechi, la locul lor: `t('Caută', 'Search')`. */
export type Lang = 'ro' | 'en'

// În browser, limba e cea scrisă de server pe <html>, deci prima desenare e la fel în ambele părți.
// Pe server stă pe `globalThis`: Next poate încărca modulul de mai multe ori, iar toate copiile trebuie să vorbească la fel.
// `__thinkfoldWhose` îl pune serverul: limba cererii de acum, ca doi vizitatori deodată să nu și-o ia unul altuia.
const g = globalThis as typeof globalThis & { __thinkfoldLang?: Lang; __thinkfoldWhose?: () => Lang | undefined }
g.__thinkfoldLang ??= typeof document !== 'undefined' && document.documentElement.lang === 'en' ? 'en' : 'ro'
export const lang = (): Lang => g.__thinkfoldWhose?.() ?? g.__thinkfoldLang!
export const speak = (l: Lang) => { g.__thinkfoldLang = l }
/** Textul în limba de acum. Se cheamă când se desenează, nu într-o constantă de la începutul fișierului. */
export const t = (ro: string, en: string) => (lang() === 'en' ? en : ro)
/** Același lucru cu limba dată, pentru paginile publice, care se construiesc în amândouă limbile deodată. */
export const pick = (l: Lang) => <T,>(ro: T, en: T): T => (l === 'en' ? en : ro)
/** Pentru `Intl`: date și numere în limba de acum. */
export const locale = () => t('ro-RO', 'en-GB')
/** „o notiță”, „5 notițe”, „21 de notițe”; „a note”, „5 notes”. */
export const many = (n: number, ro1: string, ro: string, en1: string, en: string) =>
  n === 1 ? t(ro1, en1) : `${n.toLocaleString(locale())} ${t(n >= 20 && (n % 100 >= 20 || n % 100 === 0) ? 'de ' : '', '')}${t(ro, en)}`
