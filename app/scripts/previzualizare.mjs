// Reface imaginile de distribuire (1200×630) din capul fiecărei pagini publice. Cere `pnpm build:site` înainte și încă o dată după.
// Fără nimic după comandă le face pe toate; cu o bucată din nume, doar pe acelea: `node scripts/previzualizare.mjs despre`.
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { browser } from '../tests/browser.mjs'
import { serveSite } from '../tests/static.mjs'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
/** Paginile și numele imaginilor vin din ce s-a construit, deci o pagină nouă nu se poate uita. */
const pages = readdirSync('site/out', { recursive: true }).filter((f) => f.endsWith('.html') && !/^_|404/.test(f)).flatMap((f) => {
  const name = readFileSync(path.join('site/out', f), 'utf8').match(/property="og:image" content="[^"]*\/og\/([\w-]+)\.jpg"/)?.[1]
  return name ? [[f === 'index.html' ? '/' : '/' + f.slice(0, -5), name]] : []
})
const chosen = pages.filter(([, name]) => name.includes(process.argv[2] ?? ''))
// Rămân sigla, titlul și desenul. Tot ce se apasă sau s-ar tăia jos dispare.
const css = `.landing .top { position: static; margin: 0; background: none; box-shadow: none; border: 0 } .top :is(.lang, .gh, .site-menu, .go), .top > :not(.brand), .hero :is(.open, .cta, .go, .pledges, .works), .stage { display: none !important }
  .top nav, .top .doors, .hero .doors, .hero .prompt, .hero .crumb, .hero .by, .go, .window { display: none !important } .tale, .paper > *, .foot { visibility: hidden }
  .top { justify-content: center; padding-block: 18px 0 } .hero { padding-top: 14px }
  .story .top, .inner .top { justify-content: flex-start; padding-top: 44px } .story .hero { padding-top: 40px }
  .inner .hero { min-height: 520px; padding-top: 10px; align-content: center } .inner .hero h1 { font-size: 104px }`

const out = 'site/public/og'
mkdirSync(out, { recursive: true })
const s = await serveSite((Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 4)
const b = await browser()
try {
  await Promise.all([0, 1, 2, 3].map(async (n) => {
    const p = await b.newPage({ viewport: { width: 1440, height: 756 }, deviceScaleFactor: 2, bypassCSP: true })
    for (const [url, name] of chosen.filter((_, i) => i % 4 === n)) {
      await p.goto(s.url + url)
      await p.addStyleTag({ content: css })
      await p.evaluate(() => document.fonts.ready)
      await p.waitForLoadState('networkidle')
      const png = await p.screenshot({ animations: 'disabled' })
      await sharp(png).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(`${out}/${name}.jpg`)
    }
    await p.close()
  }))
} finally {
  await b.close()
  await s.stop()
}
const names = new Set(pages.map(([, name]) => name + '.jpg'))
for (const f of readdirSync(out)) if (!names.has(f)) rmSync(path.join(out, f))
console.log(`${chosen.length} imagini în ${out}.`, 'Rulează încă o dată pnpm build:site.')
