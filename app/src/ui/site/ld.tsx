import { LICENSE, REPO, SITE } from '../public'
import { type Article, SOURCES_OF } from './articles'
import { lang, t } from './lang'
import { shotDir } from './shot'
import { MENU, find as findIn, full, hreflang, image } from './pages'

const find = (key: string) => findIn(key, lang())
const url = (key: string) => full(find(key).path)

/** Datele structurate (schema.org). Descriu doar ce se vede în pagină: fără note și fără recenzii. Singurul preț e zero. */
type Node = Record<string, unknown>
const ORG = { '@id': SITE + '/#proiect' }
const LICENSE_URL = `https://spdx.org/licenses/${LICENSE}.html`

export function Ld({ of }: { of: Node[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': of }).replace(/</g, '\\u003c') }} />
}

export const organization = (): Node => ({
  '@type': 'Organization', ...ORG, name: 'Thinkfold', url: SITE, logo: { '@type': 'ImageObject', url: SITE + '/icon-512.png', width: 512, height: 512 },
  sameAs: [REPO],
})
export const website = (): Node => ({ '@type': 'WebSite', '@id': SITE + '/#site', name: 'Thinkfold', url: SITE, inLanguage: MENU.map(hreflang), publisher: ORG })
export const software = (features: string[]): Node => ({
  '@type': 'SoftwareApplication', '@id': SITE + '/#aplicatie', name: 'Thinkfold', url: SITE, description: find('/').description, applicationCategory: 'ProductivityApplication', operatingSystem: 'macOS, Windows, Linux',
  softwareRequirements: t('Node.js 22 sau mai nou', 'Node.js 22 or later'), inLanguage: MENU.map(hreflang), screenshot: `${SITE}${shotDir()}/aplicatia.webp`, featureList: features, isAccessibleForFree: true, offers: { '@type': 'Offer', price: 0, priceCurrency: 'EUR' },
  license: LICENSE_URL, installUrl: url('/instalare'), publisher: ORG,
})
/** Codul din care se face aplicația. `codeRepository` ține de el, nu de aplicație. */
export const source = (): Node => ({ '@type': 'SoftwareSourceCode', '@id': SITE + '/#cod', name: 'Thinkfold', codeRepository: REPO, license: LICENSE_URL, programmingLanguage: 'TypeScript', targetProduct: { '@id': SITE + '/#aplicatie' } })

/** Firul de navigare, de la prima pagină până aici. */
export function trail(path: string): Node {
  const up = path.startsWith('/blog/') ? ['/', '/blog', path] : ['/', path]
  return { '@type': 'BreadcrumbList', itemListElement: up.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: find(p).name, item: url(p) })) }
}
export const webpage = (path: string, type = 'WebPage'): Node => {
  const p = find(path)
  return { '@type': type, '@id': full(p.path), url: full(p.path), name: p.title, description: p.description, inLanguage: hreflang(p.lang), dateModified: p.date, isPartOf: { '@id': SITE + '/#site' }, publisher: ORG }
}
export const itemList = (paths: string[]): Node => ({ '@type': 'ItemList', itemListElement: paths.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: url(p), name: find(p).name })) })
export const questions = (path: string, items: { q: string; a: string }[]): Node =>
  ({ ...webpage(path, 'FAQPage'), mainEntity: items.map((x) => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) })
export function posting(a: Article): Node {
  const p = find('/blog/' + a.key)
  return {
    '@type': 'BlogPosting', '@id': full(p.path) + '#articol', headline: a.title, description: a.description, inLanguage: hreflang(p.lang), datePublished: a.date, dateModified: a.updated ?? a.date,
    image: SITE + image(p), mainEntityOfPage: full(p.path), author: ORG, publisher: ORG,
    citation: SOURCES_OF(a, p.lang).map((s) => ({ '@type': 'CreativeWork', name: s.title, author: s.by, url: s.url })),
  }
}
export function essay(path: string): Node {
  const p = find(path)
  return { '@type': 'Article', '@id': full(p.path) + '#articol', headline: p.title, description: p.description, inLanguage: hreflang(p.lang), dateModified: p.date, image: SITE + image(p), mainEntityOfPage: full(p.path), author: ORG, publisher: ORG }
}
