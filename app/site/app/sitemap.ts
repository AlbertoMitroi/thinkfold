import type { MetadataRoute } from 'next'
import { MENU, full, langs, pages } from '../../src/ui/site/pages'

export const dynamic = 'force-static'
export default function sitemap(): MetadataRoute.Sitemap {
  return MENU.flatMap(pages).map((p) => { const languages = langs(p.key); return { url: full(p.path), lastModified: p.date, ...(languages.en && { alternates: { languages } }) } })
}
