import type { ReactNode } from 'react'
import { Root, site, view } from '../../../src/ui/root'

export const metadata = site
export const viewport = view
export default function Layout({ children }: { children: ReactNode }) {
  return <Root lang="en">{children}<script src="/site.js" defer /></Root>
}
