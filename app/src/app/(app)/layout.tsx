import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { learned, pick } from '../../core/lang'
import { pageLang } from '../../server/page-lang'
import { oldNames } from '../../server/store'
import { BOOT } from '../../ui/boot'
import { Root, inside, site } from '../../ui/root'
import { Shell } from '../../ui/shell'
import { Speak } from '../../ui/speak'

export async function generateMetadata(): Promise<Metadata> {
  return { ...site, description: pick(await pageLang())(site.description!, 'A second brain for anything: you write, you draw, and your ideas link up.') }
}
export const viewport = inside
export default async function Layout({ children }: { children: ReactNode }) {
  const lang = await pageLang()
  return <Root lang={lang} boot={BOOT} names={oldNames() ? 'ro' : undefined}><Speak lang={lang} dict={learned(lang)}><Shell>{children}</Shell></Speak></Root>
}
