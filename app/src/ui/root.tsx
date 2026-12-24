import '@fontsource-variable/onest/index.css'
import '@fontsource-variable/shantell-sans/index.css'
import '@fontsource/caveat-brush/latin.css'
import '@fontsource/caveat-brush/latin-ext.css'
import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { LANGS, type Lang } from '../core/lang'
import '../app/globals.css'
import '../app/limbi.css'
import './site/continut.css'
import { SITE } from './public'

/** Rădăcina paginilor. Există câte una pe limbă, ca `<html lang>` să fie corect. */
export const site: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Thinkfold', template: '%s · Thinkfold' },
  description: 'Al doilea creier, pentru orice: scrii, desenezi, iar ideile se leagă între ele.',
}
export const view: Viewport = { themeColor: '#8edfff', colorScheme: 'light' }
/** Aplicația are și mod întunecat; paginile publice nu. */
export const inside: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#e3f1ff' }, { media: '(prefers-color-scheme: dark)', color: '#17283c' }], colorScheme: 'light dark' }

/** `boot` e un script scurt care rulează înainte de prima desenare. */
export function Root({ lang, boot, names, children }: { lang: Lang; boot?: string; /** `ro` pentru un folder de notițe vechi, cu nume românești. */ names?: 'ro'; children: ReactNode }) {
  return (
    // `boot` și unele extensii de browser scriu atribute pe <html> înainte să pornească React. Nu e o greșeală de-a paginii.
    <html lang={LANGS[lang].tag} data-names={names} suppressHydrationWarning>
      {boot && <head><script dangerouslySetInnerHTML={{ __html: boot }} /></head>}
      <body>{children}</body>
    </html>
  )
}
