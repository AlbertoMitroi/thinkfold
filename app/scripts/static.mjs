// După `next build site`: paginile publice sunt doar HTML și CSS, deci scoatem React și rămâne doar `site.js`.
// Tot de aici iese `llms-full.txt`, din paginile construite. Fonturile nu se preîncarcă: măsurat la 390 px,
// preîncărcarea întârzia prima desenare cu 300 ms, iar rezervele din `continut.css` țin deja pagina pe loc.
import { readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const out = 'site/out'
// `xx` se construiește și când nu o cere nimeni, fiindcă Next vrea cel puțin o limbă sub `/<cod>/`.
if (!process.env.THINKFOLD_LIMBI?.split(',').includes('xx')) for (const f of ['xx', 'xx.html', 'xx.txt']) rmSync(path.join(out, f), { recursive: true, force: true })
const all = readdirSync(out, { recursive: true }).map(String)
const read = (f) => readFileSync(path.join(out, f), 'utf8')

for (const f of all.filter((f) => f.endsWith('.html'))) {
  const html = read(f)
    .replace(/<script(?![^>]*(?:application\/ld\+json|src="\/site\.js"))[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<link rel="(?:preload" as="script"|preconnect")[^>]*>/g, '')
  writeFileSync(path.join(out, f), html)
}
// Ce folosea doar React: bucățile de JavaScript și datele pentru navigarea fără reîncărcare.
for (const f of all) if ((f.startsWith('_next') && f.endsWith('.js')) || (f.endsWith('.txt') && !/^(([a-z]{2}[\\/])?llms|robots|\.well-known[\\/]security)\.txt$/.test(f))) rmSync(path.join(out, f))

/** HTML-ul unei pagini, ca Markdown simplu. Ajunge pentru ce scrie React: titluri, paragrafe, liste, tabele și legături. */
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#x27': "'", nbsp: ' ' }
function markdown(html, site) {
  return html
    .replace(/<a class="ref"[^>]*>(\d+)<\/a>/g, '[$1]')
    .replace(/<(script|svg|nav|button|aside|label)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->|<p class="(?:hint|none)"[\s\S]*?<\/p>/g, '')
    .replace(/<pre\b[^>]*>([\s\S]*?)<\/pre>/g, (_, t) => `\n\n\`\`\`\n${t.replace(/<[^>]*>/g, '')}\n\`\`\`\n\n`)
    .replace(/<\/?code\b[^>]*>/g, '`')
    .replace(/<a\b[^>]*?href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (_, to, t) => (to.startsWith('#') || !t.replace(/<[^>]*>/g, '').trim() ? t : `[${t}](${to.startsWith('/') ? site + to : to})`))
    .replace(/<h([1-4])\b[^>]*>/g, (_, n) => `\n\n${'#'.repeat(+n + 1)} `)
    .replace(/<li\b[^>]*>/g, '\n- ').replace(/<\/(?:th|td)>/g, ' | ').replace(/<tr\b[^>]*>/g, '\n| ')
    .replace(/<\/?(?:p|h\d|ul|ol|table|section|article|div|figure|figcaption|dl|dt|dd|details|summary|blockquote)\b[^>]*>|<br\/?>/g, '\n\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#?\w+);/g, (m, e) => ENTITIES[e] ?? m)
    .replace(/^[ \t]+|[ \t]+$/gm, '').replace(/^(#+)\s*\n+/gm, '$1 ').replace(/^-\s*\n+/gm, '- ').replace(/\n{3,}/g, '\n\n').trim()
}

const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1])
const site = new URL(urls[0]).origin
const page = (url) => {
  const main = read(url === site ? 'index.html' : url.slice(site.length + 1) + '.html').match(/<main\b[^>]*>([\s\S]*)<\/main>/)[1].replace(/<section class="last">[\s\S]*?<\/section>/, '')
  return `---\n\nURL: ${url}\n\n${markdown(main, site)}`
}
/** Limba unei adrese: `/ro/…`, `/es/…`, iar fără cod e engleză. */
const langOf = (u) => u.slice(site.length).match(/^\/([a-z]{2})(?=\/|$)/)?.[1] ?? 'en'
const ro = urls.filter((u) => langOf(u) === 'ro'), en = urls.filter((u) => langOf(u) === 'en')
// Celelalte limbi își iau antetul din `llms.txt`-ul lor, deja tradus.
for (const code of new Set(urls.map(langOf))) if (code !== 'en' && code !== 'ro')
  writeFileSync(path.join(out, code, 'llms-full.txt'), `${read(`${code}/llms.txt`).split('\n## ')[0].trim()}\n\n${urls.filter((u) => langOf(u) === code).map(page).join('\n\n')}\n`)
writeFileSync(path.join(out, 'llms-full.txt'), `# Thinkfold: the full text of the website\n\n> Thinkfold is a free and open source notes app, installed on your own computer, with a local MCP server for AI assistants. The summary is at ${site}/llms.txt.\n\n${en.map(page).join('\n\n')}\n`)
writeFileSync(path.join(out, 'ro/llms-full.txt'), `# Thinkfold: textul întreg al site-ului\n\n> Thinkfold e o aplicație gratuită și open source pentru notițe, instalată pe calculatorul tău, cu un server MCP local pentru asistenții AI. Rezumatul e la ${site}/ro/llms.txt.\n\n${ro.map(page).join('\n\n')}\n`)
console.log(`site/out: fără React, ${en.length} pagini în engleză și ${ro.length} în română.`)
