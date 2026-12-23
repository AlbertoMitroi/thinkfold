import type { Lang } from '../../core/lang'
import { ARTICLES } from './articles'
import { find, full } from './pages'

const x = (s: string) => s.replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!)

export function rss(l: Lang) {
  const items = ARTICLES[l].map((a) => {
    const url = full(find('/blog/' + a.key, l).path)
    return `<item><title>${x(a.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><pubDate>${new Date(a.date).toUTCString()}</pubDate><description>${x(a.answer)}</description></item>`
  })
  const blog = find('/blog', l)
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${x(blog.title)}</title><link>${full(blog.path)}</link><description>${x(blog.description)}</description><language>${l}</language><atom:link href="${full(blog.path)}/rss.xml" rel="self" type="application/rss+xml"/>\n${items.join('\n')}\n</channel></rss>\n`,
    { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } },
  )
}
