import { readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8', '.xml': 'application/xml', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon' }

/**
 * Servește `site/out` după `site/vercel.json`, cum face Vercel: mutări, adrese fără `.html`, antete și pagina 404.
 * Știe doar ce folosim noi. Regulile sunt expresii regulate, fără `:nume`, iar două reguli nu au voie să pună același antet pe aceeași adresă.
 */
export async function serveSite(port, dir = 'site') {
  const config = JSON.parse(readFileSync(path.join(dir, 'vercel.json'), 'utf8'))
  const root = path.resolve(dir, config.outputDirectory)
  const match = (source) => {
    if (/(?<!\?):\w/.test(source)) throw new Error('Serverul de probă nu știe regula ' + source)
    return new RegExp(`^${source}$`)
  }
  const redirects = config.redirects.map((r) => ({ ...r, test: match(r.source) }))
  const rules = config.headers.map((r) => ({ ...r, test: match(r.source) }))
  const rewrites = (config.rewrites ?? []).map((r) => ({ ...r, test: match(r.source) }))
  const file = (p) => { const f = path.join(root, p); return f.startsWith(root) && statSync(f, { throwIfNoEntry: false })?.isFile() ? f : null }

  const server = createServer((req, res) => {
    const { pathname, search } = new URL(req.url, 'http://x')
    const url = decodeURIComponent(pathname)
    const move = (status, to) => res.writeHead(status, { location: to + search }).end()
    const cookies = Object.fromEntries((req.headers.cookie ?? '').split(/; */).filter(Boolean).map((c) => c.split('=')))
    const met = (c) => { const v = c.type === 'cookie' ? cookies[c.key] : req.headers[c.key]; return v !== undefined && (!c.value || new RegExp(`^${c.value}$`).test(v)) }
    const to = redirects.find((r) => r.test.test(url) && (r.has ?? []).every(met) && !(r.missing ?? []).some(met))
    if (to) return move(to.permanent ? 308 : 307, to.destination)
    if (config.cleanUrls && url.endsWith('.html')) return move(308, url.replace(/(\/index)?\.html$/, '') || '/')
    if (!config.trailingSlash && url !== '/' && url.endsWith('/')) return move(308, url.slice(0, -1))
    const look = (p) => file(p === '/' ? 'index.html' : p) ?? file(p + '.html') ?? file(p + '/index.html')
    // Ca la Vercel: mutarea în interior se face doar când nu există fișierul cerut.
    const found = look(url) ?? rewrites.filter((r) => r.test.test(url)).map((r) => look(r.destination))[0]
    const at = found ?? file('404.html')
    const headers = { 'content-type': TYPES[path.extname(at)] ?? 'application/octet-stream', 'cache-control': 'public, max-age=0, must-revalidate' }
    const ours = new Set()
    for (const r of rules) if (r.test.test(url)) for (const h of r.headers) {
      const key = h.key.toLowerCase()
      if (ours.has(key)) throw new Error(`Două reguli pun ${h.key} pe ${url}.`)
      ours.add(key)
      headers[key] = h.value
    }
    res.writeHead(found ? 200 : 404, headers).end(readFileSync(at))
  })
  await new Promise((ok, no) => { server.once('error', no); server.listen(port, '127.0.0.1', ok) })
  return { url: `http://127.0.0.1:${port}`, config, stop: () => new Promise((ok) => { server.close(ok); server.closeAllConnections() }) }
}
