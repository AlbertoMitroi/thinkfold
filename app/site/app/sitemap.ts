import type { MetadataRoute } from 'next'
import { PAGES, full, langs } from '../../src/ui/site/pages'

export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES.en, ...PAGES.ro].map((p) => { const languages = langs(p.key); return { url: full(p.path), lastModified: p.date, ...(languages.en && { alternates: { languages } }) } })
}
