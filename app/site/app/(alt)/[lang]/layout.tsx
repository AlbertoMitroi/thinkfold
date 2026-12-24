import type { ReactNode } from 'react'
import { Root, site, view } from '../../../../src/ui/root'
import { languages, ready } from '../../../../src/ui/site/other'

export const metadata = site
export const viewport = view
export const dynamicParams = false
export const generateStaticParams = languages

export default async function Layout({ children, params }: { children: ReactNode; params: Promise<{ lang: string }> }) {
  const lang = await ready((await params).lang)
  return <Root lang={lang}>{children}<script src="/site.js" defer /></Root>
}
