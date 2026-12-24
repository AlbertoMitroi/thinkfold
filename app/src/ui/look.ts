'use client'
import { useSyncExternalStore } from 'react'
import { KEY } from './boot'

export type Theme = 'auto' | 'light' | 'dark'
export type Size = 'mic' | 'normal' | 'mare'
/** `side`: bara din stânga, ascunsă. `wide`: cât a lățit-o omul. */
export interface Look { theme: Theme; size: Size; side?: 'off'; wide?: number }
const START: Look = { theme: 'auto', size: 'normal' }


let look: Look | null = null
const get = (): Look => {
  if (!look) { try { look = { ...START, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { look = START } }
  return look!
}
const listeners = new Set<() => void>()
function apply() {
  const { theme, size, side, wide } = get()
  const d = document.documentElement.dataset
  if (side) d.side = side
  else delete d.side
  document.documentElement.style.setProperty('--side-w', wide ? wide + 'px' : null)
  d.theme = theme === 'dark' || (theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'
  d.size = size
  listeners.forEach((l) => l())
}
export const getLook = get
export function setLook(next: Partial<Look>) {
  look = { ...get(), ...next }
  localStorage.setItem(KEY, JSON.stringify(look))
  apply()
}
function watch(tell: () => void) {
  if (!listeners.size) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', apply)
  listeners.add(tell)
  return () => { listeners.delete(tell); if (!listeners.size) matchMedia('(prefers-color-scheme: dark)').removeEventListener('change', apply) }
}
export const useLook = () => useSyncExternalStore(watch, get, () => START)
export const useDark = () => useSyncExternalStore(watch, () => document.documentElement.dataset.theme === 'dark', () => false)

const nothing = () => () => {}
/** Tasta de comandă a calculatorului: ⌘ pe Mac, Ctrl în rest. */
export const useMod = () => useSyncExternalStore(nothing, () => (/Mac|iP(hone|ad|od)/.test(navigator.platform) ? '⌘' : 'Ctrl '), () => '⌘')

/** Ce e după # în adresă. Nu ajunge niciodată la server, deci poate conține o etichetă. */
export const useFragment = () => useSyncExternalStore(
  (tell) => { window.addEventListener('hashchange', tell); window.addEventListener('popstate', tell); return () => { window.removeEventListener('hashchange', tell); window.removeEventListener('popstate', tell) } },
  () => { try { return decodeURIComponent(location.hash.slice(1)) } catch { return '' } },
  () => '',
)
