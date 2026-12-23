import { type ComponentProps, type FC, cache } from 'react'
import { type Lang, pick } from '../../core/lang'
import { type Key, meta, pathOf } from './pages'

/** Limba paginii care se construiește acum. `cache` ține câte una pe pagină, deci două pagini construite deodată nu se încurcă. */
const now = cache(() => ({ lang: 'ro' as Lang }))
export const lang = () => now().lang
/** Textul în limba paginii: `t('Funcții', 'Features')`. Merge și cu liste sau bucăți de pagină. */
export const t = <T,>(ro: T, en: T): T => pick(lang())(ro, en)

/** Ancorele la care trimit alte pagini. Restul ies din titluri. */
const IDS: Record<string, string> = {
  'de-mana': 'by-hand', asistenti: 'assistants', 'cat-de-sigur': 'how-safe', actualizare: 'update', documente: 'documents', telefon: 'phone', continut: 'content', surse: 'sources',
  'cu-asistentul': 'with-your-assistant', 'nu-merge': 'troubleshooting', dezinstalezi: 'uninstall', verifici: 'verify',
  pornire: 'getting-started', scurtaturi: 'shortcuts', legaturi: 'links', planse: 'boards', zile: 'days', 'de-facut': 'todos', dosare: 'folders', etichete: 'tags', sabloane: 'templates', comenzi: 'commands', gunoi: 'trash', setari: 'settings', probleme: 'problems',
  politici: 'rules', vulnerabilitate: 'vulnerability', 'ce-nu-exista-azi': 'not-yet', 'ce-se-intampla-cu-o-contributie': 'what-happens-to-a-contribution',
}
export const id = (ro: string) => t(ro, IDS[ro] ?? ro)
/** Adresa unei pagini în limba de acum. Peste tot scriem adresa românească fără `/ro`: `/instalare#de-mana`. */
export function to(href: string, l = lang()) {
  const [page, hash] = href.split('#')
  return (page && pathOf(page as Key, l)) + (hash ? '#' + (l === 'en' ? (IDS[hash] ?? hash) : hash) : '')
}
/** Site-ul public nu are React în browser, deci o legătură e un `<a>` obișnuit. */
export const Link = ({ href, ...rest }: ComponentProps<'a'> & { href: string }) => <a href={href.startsWith('/') ? to(href) : href} {...rest} />

/** O pagină într-o limbă: ce cere Next de la un `page.tsx`. */
export function route(key: Key, l: Lang, Body: FC, more?: Parameters<typeof meta>[2]) {
  function Page() { now().lang = l; return <Body /> }
  return { metadata: meta(key, l, more), Page }
}
/** Pentru paginile care își află adresa abia când se construiesc. */
export const speak = (l: Lang) => { now().lang = l }
