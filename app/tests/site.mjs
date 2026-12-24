// Verifică varianta publică: exact fișierele din `site/out`, cu regulile din `site/vercel.json`. Cere `pnpm build:site` înainte.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { browser } from './browser.mjs'
import { serveSite } from './static.mjs'
import { LANGS } from '../src/core/lang.ts'

const SITE = 'https://thinkfold.app'
/** Aceeași pagină în engleză și în română. Celelalte limbi au numele englezești, sub codul lor: `/es/features`. */
const POSTS = [['what-is-an-llm-wiki', 'ce-e-un-llm-wiki'], ['mcp-in-plain-words', 'mcp-pe-intelesul-tuturor'], ['local-or-cloud-notes', 'notite-locale-sau-in-cloud'], ['what-is-a-second-brain', 'ce-e-al-doilea-creier'], ['daily-notes', 'pagina-zilei'], ['links-instead-of-folders', 'legaturi-in-loc-de-foldere'], ['zettelkasten-in-plain-words', 'zettelkasten-pe-intelesul-tuturor'], ['why-we-forget', 'de-ce-uitam'], ['thinking-by-drawing', 'gandit-prin-desen']].map(([en, ro]) => ['/blog/' + en, '/ro/blog/' + ro])
const PAIRS = [['/', '/ro'], ['/install', '/ro/instalare'], ['/features', '/ro/functii'], ['/assistants', '/ro/asistenti'], ['/documents', '/ro/documente'], ['/phone', '/ro/telefon'], ['/companies', '/ro/firme'], ['/security', '/ro/securitate'], ['/compare', '/ro/comparatie'], ['/faq', '/ro/intrebari'], ['/help', '/ro/ajutor'], ['/about', '/ro/despre'], ['/blog', '/ro/blog'], ['/second-brain', '/ro/second-brain'], ['/license', '/ro/licenta'], ['/privacy', '/ro/confidentialitate'], ['/contact', '/ro/contact'], ...POSTS]
/** Limbile complete, cele de pe site. Engleza și româna au și verificări pe text. */
const ALL = ['en', 'ro', ...JSON.parse(readFileSync('src/limbi/gata.json', 'utf8'))]
const base = (l) => (l === 'en' ? '' : '/' + l)
const lang = (u) => ALL.find((l) => l !== 'en' && (u === '/' + l || u.startsWith(`/${l}/`))) ?? 'en'
/** Chineza, japoneza și coreeana spun același lucru în mult mai puține semne. */
const DENSE = ['ja', 'ko', 'zh']
/** Pagina în limba cerută, după adresa ei englezească. */
const at = (en, l) => (l === 'ro' ? PAIRS.find(([x]) => x === en)[1] : base(l) + (l !== 'en' && en === '/' ? '' : en))
const own = (l) => PAIRS.map(([en]) => at(en, l))
const pages = ALL.flatMap(own)
/** Pagina englezească a unei pagini din orice limbă. */
const source = (u) => PAIRS[own(lang(u)).indexOf(u)][0]
const BOTH = ['en', 'ro']
/** Pașii pentru asistenți. */
const stepsOf = (l) => (l === 'ro' ? '/ro' : '') + '/install.md'
/** Portugheza e scrisă ca în Brazilia, dar e pentru oricine o citește. */
const tagOf = (l) => (l === 'pt' ? 'pt' : LANGS[l].tag)
/** Ce rămâne la fel în orice limbă: comenzi și căi. */
const SAME = /^(npm|thinkfold|claude|codex|node|tailscale|\$|~|\{|\/|https?:)/i
const canonical = (u) => SITE + (u === '/' ? '' : u)

const s = await serveSite((Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 3)
const b = await browser()
const problems = []
/** O filă care notează orice eroare și orice cerere în afară. */
async function tab(options) {
  const p = await b.newPage(options)
  p.on('pageerror', (e) => problems.push(e.message))
  p.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/nu-exista')) problems.push(m.text().slice(0, 200)) })
  p.on('request', (r) => { if (!r.url().startsWith(s.url) && !/^(data|blob):/.test(r.url())) problems.push('cerere în afară: ' + r.url()) })
  p.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/nu-exista')) problems.push(`${r.status()}: ${r.url()}`) })
  return p
}
const page = await tab({ viewport: { width: 1440, height: 900 } })
const get = async (u) => { const r = await fetch(s.url + u); assert.equal(r.status, 200, u); return r }
const text = async (u) => (await get(u)).text()

/** Ce spune fiecare pagină despre ea, citit din HTML-ul livrat, fără JavaScript. */
const seen = {}
for (const u of pages) {
  await page.setContent(await text(u), { waitUntil: 'commit' }).catch(() => {})
  seen[u] = await page.evaluate(() => {
    const all = (q, f) => [...document.querySelectorAll(q)].map(f)
    return {
      title: document.title, meta: Object.fromEntries(all('meta[name], meta[property]', (m) => [m.getAttribute('property') ?? m.name, m.content])), canonical: document.querySelector('link[rel=canonical]')?.getAttribute('href'), lang: document.documentElement.lang,
      langs: Object.fromEntries(all('link[rel=alternate][hreflang]', (l) => [l.hreflang, l.getAttribute('href')])), ld: all('script[type="application/ld+json"]', (x) => x.textContent), heads: all('h1, h2, h3, h4', (h) => +h.tagName[1]),
      ids: all('[id]', (e) => e.id), cited: all('main a[href^="https:"]', (a) => a.innerText.trim()).filter((x) => x.length > 6), links: [...new Set(all('a[href]', (a) => a.getAttribute('href')))], alts: all('img', (i) => i.getAttribute('alt')), words: document.body.innerText, full: document.body.textContent, inside: all('main a[href], header a[href]', (a) => a.getAttribute('href').split('#')[0]),
      scripts: all('script:not([type="application/ld+json"])', (x) => x.getAttribute('src') ?? 'în pagină'),
    }
  })
}
problems.length = 0

const steps = {
  'doar paginile publice, fără aplicație și fără /api': async () => {
    const html = readdirSync('site/out', { recursive: true }).filter((f) => f.endsWith('.html') && !/^(\w\w[\\/])?demo[\\/]/.test(f)).sort()
    assert.deepEqual(html, ['404.html', '_not-found.html', ...pages.map((u) => (u === '/' ? 'index' : u.slice(1)) + '.html')].sort())
    for (const u of ['/api/vault', '/api/search', '/acasa', '/notite', '/planse', '/harta', '/azi', '/zile', '/de-facut', '/setari', '/gunoi', '/cont', '/vercel.json']) assert.equal((await fetch(s.url + u)).status, 404, u)
  },
  'antetele de securitate sunt pe toate răspunsurile': async () => {
    const want = { 'x-frame-options': 'DENY', 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'cross-origin-resource-policy': 'same-origin' }
    for (const u of [...pages, '/nu-exista', '/sitemap.xml', '/nori.webp', '/capturi/ro/harta.webp']) {
      const r = await fetch(s.url + u)
      for (const [k, v] of Object.entries(want)) assert.equal(r.headers.get(k), v, `${u}: ${k}`)
      const csp = r.headers.get('content-security-policy')
      assert.ok(!/https?:|\*/.test(csp), `${u}: politica lasă alte adrese`)
      for (const rule of ["default-src 'none'", "script-src 'self';", "style-src 'self';", "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"]) assert.ok(csp.includes(rule), `${u}: ${rule}`)
    }
    for (const [dir, end] of [['chunks', '.css'], ['media', '.woff2']]) {
      const file = readdirSync('site/out/_next/static/' + dir).find((f) => f.endsWith(end))
      assert.equal((await get(`/_next/static/${dir}/${file}`)).headers.get('cache-control'), 'public, max-age=31536000, immutable')
    }
    for (const u of ['/nori.webp', '/capturi/ro/harta.webp', '/og/en-blog.jpg', '/icon-192.png']) assert.match((await get(u)).headers.get('cache-control'), /max-age=604800/, u)
  },
  'adresele cu .html și cu bară la capăt duc unde trebuie': async () => {
    for (const [from, to] of [...['/features', '/ro/functii', POSTS[0][0]].map((u) => [u + '.html', u]), ['/features/', '/features'], ['/ro/', '/ro']]) {
      const r = await fetch(s.url + from, { redirect: 'manual' })
      assert.deepEqual([r.status, r.headers.get('location')], [308, to], from)
      assert.ok(seen[to], to)
    }
  },
  'limba se alege după țară, iar alegerea omului câștigă': async () => {
    const go = async (path, headers) => { const r = await fetch(s.url + path, { redirect: 'manual', headers }); return r.status === 307 ? r.headers.get('location') : r.status }
    const from = (c, more) => ({ 'x-vercel-ip-country': c, 'accept-language': 'en-US,en;q=0.9', ...more })
    for (const [c, l] of [['RO', 'ro'], ['MD', 'ro'], ['MX', 'es'], ['BR', 'pt'], ['FR', 'fr'], ['AT', 'de'], ['IT', 'it'], ['PL', 'pl'], ['KZ', 'ru'], ['TR', 'tr'], ['ID', 'id'], ['JP', 'ja'], ['KR', 'ko'], ['CN', 'zh']]) assert.equal(await go('/', from(c)), '/' + l, c)
    // Țările cu mai multe limbi rămân la limba browserului.
    for (const c of ['US', 'GB', 'OM', 'MO', 'IN', 'CH', 'BE', 'CA']) assert.equal(await go('/', from(c)), 200, c)
    for (const l of ALL.slice(1)) {
      assert.equal(await go('/', from('US', { 'accept-language': `${l}-XX,${l};q=0.9,en;q=0.8` })), '/' + l, 'browserul e în ' + l)
      assert.equal(await go('/', from('US', { cookie: 'limba=' + l })), '/' + l, 'a ales ' + l)
    }
    assert.equal(await go('/', from('GB', { 'accept-language': 'ro-RO,ro;q=0.9,en;q=0.8' })), '/ro', 'browser în română, în altă țară')
    assert.equal(await go('/', from('RO', { cookie: 'limba=en' })), 200, 'a ales engleza')
    assert.equal(await go('/', from('US', { cookie: 'a=1; limba=ro' })), '/ro', 'a ales româna')
    // O adresă primită de la cineva rămâne în limba ei, iar un robot fără țară și fără limbă vede engleza.
    for (const u of ['/features', '/ro', '/ro/functii', '/blog']) assert.equal(await go(u, from('RO')), 200, u)
    assert.equal(await go('/', { 'x-vercel-ip-country': 'US', 'accept-language': '*' }), 200)
  },
  'titlu, descriere, adresă canonică și un singur h1, peste tot': async () => {
    for (const u of pages) {
      const p = seen[u]
      const [shortest, brief, longest] = DENSE.includes(lang(u)) ? [8, 28, 130] : [20, 70, 165]
      assert.equal(p.lang, LANGS[lang(u)].tag, u)
      assert.equal(p.canonical, canonical(u), u)
      assert.ok(p.title.length >= shortest && p.title.length <= 65, `${u}: titlu de ${p.title.length}`)
      assert.ok(p.meta.description.length >= brief && p.meta.description.length <= longest, `${u}: descriere de ${p.meta.description.length}`)
      assert.equal(p.heads.filter((h) => h === 1).length, 1, `${u}: h1`)
      p.heads.forEach((h, i) => assert.ok(i === 0 ? h === 1 : h <= p.heads[i - 1] + 1, `${u}: titlul ${i + 1} sare un nivel`))
      assert.ok(p.alts.every((a) => a !== null), `${u}: imagine fără alt`)
      assert.ok(!/\u2014/.test(p.words + p.title + p.meta.description), `${u}: liniuță lungă`)
      assert.deepEqual(p.words.match(/`[\w. -]+`/g), null, `${u}: semne de cod rămase în text`)
    }
    for (const f of [(p) => p.title, (p) => p.meta.description, (p) => p.meta['og:image']]) assert.equal(new Set(pages.map((u) => f(seen[u]))).size, pages.length)
  },
  'fiecare pagină își știe perechile din celelalte limbi': async () => {
    for (const u of pages) {
      const en = source(u)
      assert.deepEqual(seen[u].langs, { ...Object.fromEntries(ALL.map((l) => [tagOf(l), canonical(at(en, l))])), 'x-default': canonical(en) }, u)
      for (const l of ALL) if (l !== lang(u)) assert.ok(seen[u].links.includes(at(en, l)), `${u}: butonul de limbă, spre ${l}`)
    }
  },
  'fiecare pagină e scrisă în limba ei': async () => {
    for (const [en, ro] of PAIRS) {
      const left = seen[en].words.replace(/Română|thinkfold phone|Notițe\/|Planșe\//g, '').match(/.{0,30}[ăâîșțĂÂÎȘȚ].{0,30}/g)
      assert.deepEqual(left?.slice(0, 4) ?? [], [], `${en}: text în română`)
      const words = (u) => seen[u].words.split(/\s+/).length
      assert.ok(words(en) > words(ro) * 0.7, `${en}: ${words(en)} cuvinte față de ${words(ro)}`)
    }
    // Propozițiile englezești care apar la fel și în altă limbă au rămas netraduse. Titlurile lucrărilor citate rămân cum sunt.
    const rows = (u) => new Set(seen[u].words.split('\n').map((x) => x.trim()).filter((x) => x.split(/\s+/).length > 4))
    const left = []
    for (const u of pages.filter((x) => !['en', 'ro'].includes(lang(x)))) {
      const english = rows(source(u)), same = [...rows(u)].filter((x) => english.has(x) && !SAME.test(x) && !seen[u].cited.some((c) => x.includes(c)))
      if (same.length) left.push(`${u}: ${same.slice(0, 2).join(' | ')}`)
      const letters = seen[u].words.match(/\p{L}/gu), script = { ru: /\p{sc=Cyrl}/u, hi: /[\p{sc=Deva}]/u, ja: /[\p{sc=Han}\p{sc=Hira}\p{sc=Kana}]/u, ko: /\p{sc=Hang}/u, zh: /\p{sc=Han}/u }[lang(u)]
      if (script) { const share = letters.filter((c) => script.test(c)).length / letters.length; if (share < 0.35) left.push(`${u}: doar ${Math.round(share * 100)}% în alfabetul ei`) }
    }
    assert.deepEqual(left, [])
  },
  'imaginea de previzualizare': async () => {
    for (const u of pages) {
      const m = seen[u].meta
      assert.ok(m['og:image'].startsWith(SITE + '/og/'), u)
      assert.equal(m['twitter:card'], 'summary_large_image')
      assert.equal(m['og:url'], canonical(u))
      assert.ok(m['og:image:alt'] && m['og:title'] && m['og:description'], u)
      const r = await get(m['og:image'].slice(SITE.length))
      assert.equal(r.headers.get('cross-origin-resource-policy'), 'cross-origin')
      const [w, h] = jpeg(Buffer.from(await r.arrayBuffer()))
      assert.deepEqual([w, h], [1200, 630], u)
    }
    assert.equal(readdirSync('site/public/og').length, pages.length, 'imagini rămase de la pagini vechi')
  },
  'datele structurate se citesc și spun ce trebuie': async () => {
    const want = { '/': ['WebSite', 'SoftwareApplication', 'SoftwareSourceCode'], '/install': ['SoftwareApplication', 'SoftwareSourceCode'], '/faq': ['FAQPage'], '/blog': ['Blog'], '/about': ['AboutPage'], '/contact': ['ContactPage'], '/second-brain': ['Article'], ...Object.fromEntries(POSTS.map(([en]) => [en, ['BlogPosting']])) }
    for (const u of pages) {
      assert.equal(seen[u].ld.length, 1, u)
      const { '@context': context, '@graph': graph } = JSON.parse(seen[u].ld[0])
      assert.equal(context, 'https://schema.org')
      const types = graph.map((n) => n['@type'])
      for (const t of ['Organization', ...(source(u) === '/' ? [] : ['BreadcrumbList']), ...(want[source(u)] ?? [])]) assert.ok(types.includes(t), `${u}: lipsește ${t}`)
      assert.ok(!/"(aggregateRating|review)"/.test(seen[u].ld[0]), `${u}: note sau recenzii`)
      for (const n of graph.filter((x) => x['@type'] === 'SoftwareApplication')) {
        assert.equal(n.offers.price, 0)
        assert.equal(n.operatingSystem, 'macOS, Windows, Linux')
        assert.match(n.license, /^https:\/\/spdx\.org\/licenses\/[\w.-]+\.html$/)
      }
      for (const n of graph.find((x) => x['@type'] === 'BreadcrumbList')?.itemListElement ?? []) assert.ok(pages.map(canonical).includes(n.item), n.item)
    }
    for (const l of ALL) {
      const u = at('/faq', l), faq = JSON.parse(seen[u].ld[0])['@graph'].find((n) => n['@type'] === 'FAQPage').mainEntity
      assert.ok(faq.length >= 10)
      for (const q of faq) assert.ok(seen[u].full.includes(q.name) && seen[u].full.includes(q.acceptedAnswer.text), q.name)
    }
    for (const u of POSTS.flatMap(([en]) => ALL.map((l) => at(en, l)))) {
      const post = JSON.parse(seen[u].ld[0])['@graph'].find((n) => n['@type'] === 'BlogPosting')
      for (const k of ['headline', 'description', 'datePublished', 'dateModified', 'image', 'author', 'publisher', 'mainEntityOfPage']) assert.ok(post[k], `${u}: ${k}`)
      assert.ok(post.headline.length <= 110 && post.citation.length > 0, u)
      await get(post.image.slice(SITE.length))
    }
    for (const l of ALL) {
      const list = JSON.parse(seen[at('/blog', l)].ld[0])['@graph'].find((n) => n['@type'] === 'ItemList').itemListElement
      assert.deepEqual(list.map((x) => x.url).sort(), POSTS.map(([en]) => canonical(at(en, l))).sort())
    }
  },
  'nicio urmă din varianta cu cont și cloud': async () => {
    for (const u of pages) {
      assert.ok(!seen[u].meta.robots, `${u}: robots`)
      assert.ok(!/firebase|fă-ți cont|ai deja cont|nu e deschisă|not open to the public|sign up|log in|\b1 MB/i.test(seen[u].words), u)
      assert.ok(!seen[u].links.some((l) => /^\/(intra|cont|cont-nou|acasa|termeni)$/.test(l)), `${u}: link vechi`)
    }
  },
  'sitemap, robots, llms.txt și RSS spun același lucru ca paginile': async () => {
    const map = await text('/sitemap.xml')
    assert.deepEqual([...map.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]).sort(), pages.map(canonical).sort())
    assert.equal([...map.matchAll(/<lastmod>\d{4}-\d{2}-\d{2}/g)].length, pages.length)
    const robots = await text('/robots.txt')
    assert.match(robots, /User-Agent: \*\nAllow: \/\n[^]*Sitemap: https:\/\/thinkfold\.app\/sitemap\.xml/)
    for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended', 'Applebot-Extended']) assert.match(robots, new RegExp(`User-Agent: ${bot}\\n`))
    assert.ok(!/Disallow/i.test(robots))
    for (const t of [map, robots]) assert.ok(!/\u2014/.test(t))
    for (const l of ALL) {
      const llms = await text(base(l) + '/llms.txt')
      assert.match(llms, /^# Thinkfold\n\n> /)
      assert.deepEqual([...llms.matchAll(/\]\((https:[^)]+)\)/g)].map((m) => m[1]).sort(), [...own(l).map(canonical), SITE + stepsOf(l), SITE + base(l) + '/llms-full.txt', ...ALL.filter((x) => x !== l).map((x) => SITE + base(x) + '/llms.txt'), 'https://github.com/AlbertoMitroi/thinkfold'].sort())
      assert.ok(robots.includes('Allow: ' + stepsOf(l)) && llms.includes('npm install -g thinkfold'))
      const rss = await get(base(l) + '/blog/rss.xml')
      assert.match(rss.headers.get('content-type'), /application\/rss\+xml/)
      const feed = await rss.text()
      const bad = await page.evaluate((x) => new DOMParser().parseFromString(x, 'text/xml').querySelector('parsererror')?.textContent, feed)
      assert.ok(!bad, bad)
      assert.deepEqual([...feed.matchAll(/<item>.*?<link>(.*?)<\/link>/g)].map((m) => m[1]), POSTS.map(([en]) => canonical(at(en, l))))
      for (const t of [llms, feed]) assert.ok(!/\u2014/.test(t))
    }
  },
  'llms-full.txt are textul întreg, iar security.txt e valabil': async () => {
    for (const l of ALL) {
      const file = base(l) + '/llms-full.txt', full = await text(file)
      assert.match((await get(file)).headers.get('content-type'), /^text\/plain/)
      assert.deepEqual([...full.matchAll(/^URL: (\S+)$/gm)].map((m) => m[1]).sort(), own(l).map(canonical).sort())
      assert.ok(!/<\/?[a-z]|"@context"|\u2014|&(amp|lt|gt|quot|#x27);|firebase/i.test(full.replace(/```[\s\S]*?```|`[^`\n]*`|<[^>\n]*\.\.\.>/g, '')), 'HTML sau semne rămase')
      const squash = (t) => t.replace(/\[([^[\]]*)\]\([^)\s]*\)/g, '$1').replace(/[#|`*_>-]|\s+/g, '')
      const flat = squash(full)
      for (const q of JSON.parse(seen[at('/faq', l)].ld[0])['@graph'].find((n) => n['@type'] === 'FAQPage').mainEntity) assert.ok(flat.includes(squash(q.acceptedAnswer.text)), q.name)
    }
    const safe = await text('/.well-known/security.txt')
    assert.match(safe, /^Contact: https:\/\/github\.com\/AlbertoMitroi\/thinkfold\/security\/advisories\/new$/m)
    assert.ok(new Date(safe.match(/^Expires: (.*)$/m)[1]) > new Date(), 'security.txt a expirat')
  },
  'singurul JavaScript e site.js': async () => {
    for (const u of pages) {
      assert.deepEqual(seen[u].scripts, ['/site.js'], u)
    }
    assert.ok(readFileSync('site/out/site.js').length < 5500)
    assert.ok(!readdirSync('site/out', { recursive: true }).some((f) => f.startsWith('_next') && f.endsWith('.js')))
    // O componentă cu JavaScript adăugată paginilor publice nu ar mai porni: trebuie scrisă și în `site/public/site.js`.
    const client = ['src/ui/site', 'src/ui/history', 'site/app'].flatMap((d) => readdirSync(d, { recursive: true }).filter((f) => /\.tsx?$/.test(f) && /^['"]use client/.test(readFileSync(`${d}/${f}`, 'utf8'))))
    assert.deepEqual(client, [])
  },
  'nicio pagină orfană și ancore care spun unde duc': async () => {
    for (const u of pages) assert.ok(source(u) === '/' || pages.some((v) => v !== u && seen[v].inside.includes(u)), `${u}: nicio pagină nu trimite la ea, în afară de subsol`)
    for (const u of pages) {
      await page.goto(s.url + u)
      const vague = await page.$$eval('main a[href]', (all) => all.map((a) => (a.getAttribute('aria-label') || a.textContent).trim().toLowerCase()).filter((t) => /^(aici|click|click aici|citește|mai mult|link|here|read more)?$/.test(t)))
      assert.deepEqual(vague, [], u)
    }
  },
  'întrebările se caută, iar legătura spre una o deschide': async () => {
    for (const [l, hash, word, none] of [['ro', 'cum-dezinstalez', 'dezinstalez', 'Nicio întrebare'], ['en', 'how-do-i-uninstall-it', 'uninstall it', 'No question']]) {
      const url = s.url + at('/faq', l), p = await tab({ viewport: { width: 390, height: 844 } })
      await p.goto(url + '#' + hash)
      assert.equal(await p.locator('#' + hash).getAttribute('open'), '')
      const all = await p.locator('.faq details').count()
      await p.fill('.seek input', word)
      assert.equal(await p.locator('.faq details:not([hidden])').count(), 1)
      assert.equal(await p.locator('.faq section:not([hidden])').count(), 1)
      await p.fill('.seek input', 'xyzq')
      await p.waitForSelector(`.faq .none:text("${none}")`)
      await p.fill('.seek input', '')
      assert.equal(await p.locator('.faq details:not([hidden])').count(), all)
      await p.close()
      const plain = await b.newPage({ javaScriptEnabled: false })
      await plain.goto(url)
      assert.equal(await plain.locator('.seek').isVisible(), false)
      assert.equal(await plain.locator('.faq details:visible').count(), all)
      await plain.close()
    }
  },
  'manifest și iconuri': async () => {
    const m = await (await get('/manifest.webmanifest')).json()
    assert.equal(m.start_url, '/')
    for (const i of m.icons) await get(i.src)
    for (const [u, n] of [['/icon-192.png', 192], ['/icon-512.png', 512], ['/apple-icon.png', 180]]) assert.equal(Buffer.from(await (await get(u)).arrayBuffer()).readUInt32BE(16), n, u)
  },
  'fiecare link intern duce undeva, inclusiv la bucata de pagină': async () => {
    const files = new Set(), dead = []
    for (const u of pages) for (const l of seen[u].links) {
      if (/^(https|mailto):/.test(l)) continue
      const [path, hash] = l.split('#')
      const to = path || u
      if (!seen[to]) { if (!files.has(to)) await get(to); files.add(to) }
      if (hash && !seen[to]?.ids.includes(hash)) dead.push(`${u}: ${l}`)
    }
    assert.deepEqual(dead, [])
  },
  'pagina 404 e a noastră': async () => {
    for (const u of ['/nu-exista', '/ro/nu-exista', '/blog/nu-exista']) {
      const r = await page.goto(s.url + u)
      assert.equal(r.status(), 404)
      await page.waitForSelector('.lost h1')
      assert.equal(await page.locator('meta[name=robots]').first().getAttribute('content'), 'noindex')
      for (const l of await page.$$eval('a[href]', (all) => all.map((a) => a.getAttribute('href')))) await get(l)
    }
  },
  'nimic nu iese din ecran, de la 320 la 1440 px': async () => {
    const wide = []
    await Promise.all([0, 1, 2, 3, 4].map(async (n) => {
      const p = await tab({ reducedMotion: 'reduce' })
      for (const [u, width] of pages.filter((_, i) => i % 5 === n).flatMap((x) => [320, 375, 768, 1024, 1440].map((w) => [x, w]))) {
        await p.setViewportSize({ width, height: 800 })
        if (width === 320) { await p.goto(s.url + u); await p.evaluate(() => document.fonts.ready) }
        const out = await p.evaluate(() => {
          const wide = document.documentElement.scrollWidth - innerWidth
          const over = [...document.querySelectorAll('h1, h2, h3, p, li, a, summary, code, td, th, img')].filter((e) => { if (!e.checkVisibility({ visibilityProperty: true }) || e.matches('.skip, .versus thead *')) return false; if (e.tagName === 'IMG' && e.closest('.idea')) return false /* tăiate dinadins, în panou */; const r = e.getBoundingClientRect(); return r.width > 1 && (r.right > innerWidth + 1 || r.left < -1) })
          // Panoul albastru își taie marginile: un titlu prea lat s-ar vedea retezat, fără să lățească pagina.
          const free = document.querySelector('.free'), edge = free && free.getBoundingClientRect().right - 8
          if (free) for (const e of free.querySelectorAll('.mark, li, a')) { const q = document.createRange(); q.selectNodeContents(e); if (q.getBoundingClientRect().right > edge) over.push(e) }
          return [...(wide > 0 ? [`pagina cu ${wide} px`] : []), ...over.map((e) => `${e.tagName} ${(e.textContent || e.src || '').slice(0, 40)}`)].slice(0, 3)
        })
        if (out.length) wide.push(`${u} la ${width} px: ${out.join(', ')}`)
      }
      await p.close()
    }))
    assert.deepEqual(wide, [])
  },
  'scrisul din desene încape în forma lui, în toate limbile': async () => {
    const bad = []
    await Promise.all([0, 1, 2, 3].map(async (n) => {
      const p = await tab({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
      for (const u of pages.filter((_, i) => i % 4 === n)) {
        await p.goto(s.url + u)
        await p.evaluate(() => document.fonts.ready)
        const out = await p.evaluate(() => [...document.querySelectorAll('svg')].flatMap((svg) => {
          const S = svg.getBoundingClientRect(), k = S.width / (svg.viewBox.baseVal?.width || S.width) || 1, clip = getComputedStyle(svg).overflow !== 'visible'
          return [...svg.querySelectorAll('text')].flatMap((t) => {
            const q = t.getBoundingClientRect(), cx = (q.left + q.right) / 2, cy = (q.top + q.bottom) / 2
            if (!q.width) return []
            // Forma: cel mai mic contur plin desenat înaintea textului și care îi cuprinde mijlocul.
            const box = [...svg.querySelectorAll('path, rect, ellipse, circle')].filter((e) => getComputedStyle(e).fill !== 'none' && e.compareDocumentPosition(t) & 4).map((e) => e.getBoundingClientRect())
              .filter((r) => r.left < cx && r.right > cx && r.top < cy && r.bottom > cy).sort((a, b) => a.width * a.height - b.width * b.height)[0]
            const cut = clip && (q.left < S.left - 1 || q.right > S.right + 1)
            return cut || (box && box.height > q.height * 0.8 && q.width > box.width) ? [t.textContent.slice(0, 40)] : []
          })
        }))
        if (out.length) bad.push(`${u}: ${out.join(', ')}`)
      }
      await p.close()
    }))
    assert.deepEqual(bad, [])
  },
  'meniul de pe telefon și saltul la conținut': async () => {
    const p = await tab({ viewport: { width: 375, height: 800 } })
    await p.goto(s.url + '/ro')
    await p.keyboard.press('Tab')
    assert.equal(await p.evaluate(() => document.activeElement.getAttribute('href')), '#continut')
    const nav = p.locator('.site-menu nav')
    assert.equal(await nav.isVisible(), false)
    await p.click('.site-menu summary')
    assert.equal(await nav.isVisible(), true)
    await p.keyboard.press('Escape')
    assert.equal(await nav.isVisible(), false)
    await p.click('.site-menu summary')
    await p.click('.site-menu a[href="/ro/functii"]')
    await p.waitForURL(s.url + '/ro/functii')
    await p.waitForFunction(() => !document.querySelector('.site-menu').open)
    assert.equal(await p.locator('.site-menu a[aria-current=page]').getAttribute('href'), '/ro/functii')
    await p.close()
  },
  'demo-ul din fereastră: poza rămâne până se încarcă, apoi se poate închide': async () => {
    await page.goto(s.url + '/')
    const open = page.locator('.window a[data-live]'), shot = page.locator('.window > img')
    await open.click()
    await page.waitForSelector('.window.live iframe')
    assert.equal(await shot.isVisible(), false)
    assert.equal(await open.innerText(), 'Close the demo')
    await open.click()
    assert.equal(await page.locator('.window iframe').count(), 0)
    assert.equal(await shot.isVisible(), true)
    assert.match(await open.innerText(), /^Open the live demo/)
  },
  'la scroll, creierul și foaia devin logoul, iar cu mișcare redusă rămân pe loc': async () => {
    const read = () => {
      const m = document.querySelector('.meet'), at = (q) => m.querySelector(q).getBoundingClientRect(), [brain, paper, name, box] = [at('.thought .rim'), at('.paper .rim'), at('.name'), m.getBoundingClientRect()]
      return { apart: paper.left - brain.right, off: (brain.left + name.right) / 2 - innerWidth / 2, gap: name.left - paper.right, inside: brain.top > box.top && name.bottom < box.bottom, d: [...m.querySelectorAll('[data-to]')].map((e) => e.getAttribute('d').match(/-?[\d.]+/g).map(Number)), to: [...m.querySelectorAll('[data-to]')].map((e) => e.dataset.to.match(/-?[\d.]+/g).map(Number)), wide: document.documentElement.scrollWidth - innerWidth }
    }
    const down = async (p, y) => { await p.evaluate((top) => scrollTo({ top, behavior: 'instant' }), y); await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); return p.evaluate(read) }
    for (const viewport of [{ width: 1440, height: 900 }, { width: 820, height: 1100 }, { width: 390, height: 844 }]) {
      const p = await tab({ viewport }), said = `la ${viewport.width}`
      await p.goto(s.url + '/')
      const start = await down(p, 0), end = await down(p, 700)
      assert.ok(start.apart > 120, `${said}: pornesc prea aproape`)
      // Conturul e gros, deci cele două jumătăți se suprapun exact cât linia din mijloc.
      assert.ok(Math.abs(end.apart) < 1.5 && Math.abs(end.off) < 6 && end.gap > 8 && end.inside && end.wide <= 0, `${said}: ${JSON.stringify({ ...end, d: 0, to: 0 })}`)
      end.d.forEach((d, i) => d.forEach((n, j) => assert.ok(Math.abs(n - end.to[i][j]) < 0.02, `${said}: forma ${i}`)))
      assert.deepEqual((await down(p, 0)).d, start.d, `${said}: înapoi sus, scena trebuie să fie ca la început`)
      await p.close()
    }
    const calm = await tab({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
    await calm.goto(s.url + '/')
    assert.deepEqual((await down(calm, 500)).d, (await down(calm, 0)).d)
    await calm.close()
  },
  'pozele se încarcă, iar trecerea între limbi merge': async () => {
    for (const u of ['/', '/ro', '/features', '/ro/functii']) {
      await page.goto(s.url + u)
      await page.evaluate(async () => { for (const i of document.images) { i.loading = 'eager'; await i.decode() } })
    }
    // Selectorul din antet duce la aceeași pagină în altă limbă și ține minte alegerea.
    await page.click('.top .langs summary')
    await page.click('.top a[data-lang=en]')
    await page.waitForURL(s.url + '/features')
    assert.deepEqual((await page.context().cookies()).map((c) => [c.name, c.value]), [['limba', 'en']])
    await page.click('.foot a[href="/second-brain"]')
    await page.click('.top .langs summary')
    await page.click('.top a[data-lang=ro]')
    await page.waitForURL(s.url + '/ro/second-brain')
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'ro')
    assert.equal(await page.locator('.moment .art').count(), 11)
    await page.waitForLoadState('networkidle')
    await page.goto(s.url + '/')
    assert.equal(page.url(), s.url + '/ro', 'alegerea se ține minte')
    await page.context().clearCookies()
  },
  'promptul și comenzile se copiază exact': async () => {
    const ctx = await b.newContext({ permissions: ['clipboard-read', 'clipboard-write'], viewport: { width: 375, height: 800 } })
    const p = await ctx.newPage()
    p.on('pageerror', (e) => problems.push(e.message))
    const held = () => p.evaluate(() => navigator.clipboard.readText())
    for (const [l, done, say] of [['en', 'Copied', /^Install Thinkfold[\s\S]*\/install\.md/], ['ro', 'Copiat', /^Instalează Thinkfold[\s\S]*\/ro\/install\.md/]]) {
      await p.goto(s.url + at('/install', l))
      const shown = await p.locator('.prompt .say').first().innerText()
      assert.match(shown, say)
      await p.locator('.prompt button').first().click()
      await p.waitForSelector(`.prompt [role=status]:text("${done}")`)
      assert.equal(await held(), shown)
      await p.click('.commands .command:first-child button')
      await p.waitForSelector(`.commands .command:first-child [role=status]:text("${done}")`)
      assert.equal(await held(), 'npm install -g thinkfold')
      // În ajutor, fiecare comandă din tabel se copiază.
      await p.goto(s.url + at('/help', l))
      await p.click('.p-table .command button >> nth=0')
      await p.waitForSelector(`.p-table .command [role=status]:text("${done}")`)
      assert.equal(await held(), 'thinkfold open')
      await p.goto(s.url + at('/install', l))
      // Fără acces la clipboard, textul rămâne selectat.
      await p.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('nu')) } }) })
      await p.locator('.prompt button').first().click()
      await p.waitForSelector('.prompt [role=status]:text("Ctrl C")')
      assert.equal(await p.evaluate(() => getSelection().toString()), shown)
      // Butonul de la capăt, pe orice pagină: copiază același prompt, chiar dacă textul lui nu se vede.
      await p.goto(s.url + at('/features', l))
      await p.click('.copy-prompt button')
      await p.waitForSelector(`.copy-prompt [role=status]:text("${done}")`)
      assert.equal(await held(), shown)
    }
    await ctx.close()
  },
  'butoanele principale duc la instalare și la cod': async () => {
    for (const u of pages) {
      assert.ok(seen[u].links.includes(at('/install', lang(u))), `${u}: instalare`)
      assert.ok(seen[u].links.some((l) => l.startsWith('https://github.com/')), `${u}: cod`)
    }
    for (const l of ALL) assert.match(await text(stepsOf(l)), /npm install -g thinkfold/)
  },
}

/** Lățimea și înălțimea unui JPEG, din antetul lui. */
function jpeg(f) {
  for (let i = 2; i < f.length;) { if (f[i + 1] >= 0xc0 && f[i + 1] <= 0xc3) return [f.readUInt16BE(i + 7), f.readUInt16BE(i + 5)]; i += 2 + f.readUInt16BE(i + 2) }
}

let bad = 0
for (const [name, run] of Object.entries(steps)) {
  try { await run(); console.log('✓', name) } catch (e) { bad++; console.log('✗', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    ')) }
}
if (problems.length) { bad++; console.log('✗ probleme în pagină:\n   ', [...new Set(problems)].join('\n    ')) }
await b.close()
await s.stop()
console.log(bad ? `${bad} probleme` : 'Totul merge.')
process.exit(bad ? 1 : 0)
