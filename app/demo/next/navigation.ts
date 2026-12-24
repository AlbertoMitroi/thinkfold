// Ce folosește interfața din `next/navigation`, peste `history`. Adresele demo-ului stau sub `/demo` sau `/<cod>/demo`.
import { useMemo, useSyncExternalStore } from 'react'

export const BASE = location.pathname.match(/^(\/[a-z]{2})?\/demo/)?.[0] ?? '/demo'
/** Adresa din aplicație (`/notite/...`) ca adresă a paginii. `#...` și adresele întregi rămân cum sunt. */
export const full = (to: string) => (to.startsWith('/') ? BASE + (to === '/' ? '' : to) : to)

export function go(to: string, replace = false) {
  history[replace ? 'replaceState' : 'pushState'](null, '', full(to))
  // `pushState` nu anunță singur, iar paginile ascultă și ce e după #.
  dispatchEvent(new PopStateEvent('popstate'))
}

const watch = (tell: () => void) => { addEventListener('popstate', tell); addEventListener('hashchange', tell); return () => { removeEventListener('popstate', tell); removeEventListener('hashchange', tell) } }
export const usePathname = () => useSyncExternalStore(watch, () => location.pathname.slice(BASE.length) || '/')

const router = { push: (to: string) => go(to), replace: (to: string) => go(to, true), back: () => history.back(), forward: () => history.forward() }
export const useRouter = () => router

/** Doar `[...path]`, singurul parametru din aplicație. */
export function useParams<T>(): T {
  const path = usePathname()
  return useMemo(() => ({ path: path.split('/').slice(2) }) as T, [path])
}
