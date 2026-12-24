import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { FC } from 'react'
import { isLang, type Lang } from '../../core/lang'
import { loadAll } from '../../limbi/tot'
import History from '../history/page'
import { articles } from './articles'
import { speak } from './lang'
import Home from './pagini/acasa'
import Help from './pagini/ajutor'
import { Post } from './pagini/articol'
import Assistants from './pagini/asistenti'
import Blog from './pagini/blog'
import Compare from './pagini/comparatie'
import Privacy from './pagini/confidentialitate'
import Contact from './pagini/contact'
import About from './pagini/despre'
import Documents from './pagini/documente'
import Companies from './pagini/firme'
import Features from './pagini/functii'
import Install from './pagini/instalare'
import Questions from './pagini/intrebari'
import License from './pagini/licenta'
import Security from './pagini/securitate'
import Phone from './pagini/telefon'
import { MORE, type Key, find, meta, pages, pathOf } from './pages'

// Paginile limbilor de sub `/<cod>/`. Româna și engleza au fiecare rutele lor, sub `site/app/(ro)` și `(en)`.
const BODIES: Record<string, FC> = {
  '/': Home, '/instalare': Install, '/functii': Features, '/asistenti': Assistants, '/documente': Documents, '/telefon': Phone,
  '/firme': Companies, '/securitate': Security, '/comparatie': Compare, '/intrebari': Questions, '/ajutor': Help, '/despre': About,
  '/blog': Blog, '/second-brain': History, '/licenta': License, '/confidentialitate': Privacy, '/contact': Contact,
}

/** Limbile de construit. Next cere cel puțin una: când nu e niciuna, se face `xx`, pe care `scripts/static.mjs` o șterge. */
export const languages = () => (MORE.length ? MORE : ['xx']).map((lang) => ({ lang }))
/** Limba din adresă, cu dicționarul adus. */
export async function ready(code: string): Promise<Lang> {
  if (!isLang(code)) notFound()
  await loadAll(code)
  speak(code)
  return code
}

type Props = { params: Promise<{ lang: string; slug?: string[] }> }
const address = (lang: string, slug?: string[]) => '/' + [lang, ...(slug ?? [])].join('/')

export function paths({ params }: { params: { lang: string } }) {
  const l = params.lang as Lang
  return pages(l).map((p) => ({ slug: p.path.split('/').slice(2) }))
}
async function at({ params }: Props) {
  const { lang, slug } = await params
  const l = await ready(lang)
  const found = pages(l).find((p) => p.path === address(lang, slug))
  if (!found) notFound()
  return { l, key: found.key }
}
export async function metadata(props: Props): Promise<Metadata> {
  const { l, key } = await at(props)
  if (key.startsWith('/blog/')) {
    const a = articles(l).find((x) => find(key, l).path.endsWith('/' + x.slug))!
    return meta(key, l, { openGraph: { type: 'article', publishedTime: a.date, modifiedTime: a.updated ?? a.date, authors: ['Thinkfold'] } })
  }
  return meta(key as Key, l, key === '/blog' ? { alternates: { types: { 'application/rss+xml': pathOf('/blog', l) + '/rss.xml' } } } : key === '/second-brain' ? { openGraph: { type: 'article' } } : {})
}
export async function Page(props: Props) {
  const { l, key } = await at(props)
  if (key.startsWith('/blog/')) {
    const path = find(key, l).path
    return <Post a={articles(l).find((a) => path.endsWith('/' + a.slug))!} />
  }
  const Body = BODIES[key]
  return <Body />
}
