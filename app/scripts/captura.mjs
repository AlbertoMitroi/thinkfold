// Reface toate pozele aplicației de pe paginile publice, în română și în engleză. Cere `pnpm build` înainte, apoi `pnpm build:site`.
// Notițele de probă sunt aceleași cu ale demo-ului, din `demo/seed.ts`.
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'
import { createServer } from 'vite'
import { browser } from '../tests/browser.mjs'
import { fakes } from '../tests/motor.mjs'
import { serve } from '../tests/server.mjs'

const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp')
const root = path.join(import.meta.dirname, '..')
const NOTE = '[data-ready] .ProseMirror'
/** Bucăți de ecran, pentru pozele care stau pe jumătate de pagină. */
const WINDOW = { x: 240, y: 40, width: 800, height: 580 }, SMALL = { ...WINDOW, height: 370 }, PAGE = { x: 248, y: 62, width: 1032, height: 738 }
const NAMES = {
  ro: { forget: 'De ce uităm', japan: 'Drum prin Japonia', bread: 'Pâine cu maia', curve: 'Curba uitării', route: 'Traseu Japonia', cooking: 'Gătit', lease: 'Contract de chirie', quick: 'De încercat: aluatul lângă calorifer', welcome: 'Începe aici' },
  en: { forget: 'Why we forget', japan: 'Trip through Japan', bread: 'Sourdough bread', curve: 'Forgetting curve', route: 'Japan route', cooking: 'Cooking', lease: 'Lease', quick: 'To try: dough next to the radiator', welcome: 'Start here' },
}
const note = (n) => '/notite/' + encodeURI(`Notițe/${n}.md`)
const board = (n) => '/planse/' + encodeURI(`Planșe/${n}.excalidraw`)
/** [fișierul, adresa, ce trebuie să apară, ce mai faci înainte de poză, ce fel de ecran, ce bucată]. Ce lipsește din aplicație se sare și se spune. */
const shots = (n) => [
  ['aplicatia', note(n.forget), '.embed svg'],
  ['notita', note(n.japan), '.embed svg'],
  ['plansa', board(n.curve), 'canvas'],
  ['harta', '/harta', '.map canvas[data-layout]', async (p) => { await p.keyboard.press('Escape'); await p.waitForTimeout(900) }],
  ['harta-aproape', '/harta', '.map canvas[data-layout]', async (p) => { const c = await p.locator('.map canvas').boundingBox(); const at = await p.evaluate((name) => document.querySelector('.map canvas').spot(name), n.cooking); await p.mouse.click(c.x + at.x, c.y + at.y); await p.waitForTimeout(1600) }, 'light', PAGE],
  ['surse', '/surse', '.src >> text=' + n.lease, null, 'light', PAGE],
  ['azi', '/azi', NOTE],
  ['notare', note(n.bread), NOTE, async (p) => { await p.keyboard.press('ControlOrMeta+j'); await p.waitForSelector('.layer :is(input, textarea)'); await p.keyboard.type(n.quick) }, 'light', SMALL],
  ['cautare', '/acasa', 'main h1', async (p) => { await p.keyboard.press('ControlOrMeta+k'); await p.waitForSelector('.layer input'); await p.keyboard.type('repet'); await p.waitForTimeout(600) }, 'light', WINDOW],
  ['de-facut', '/de-facut', '.todos li', null, 'light', PAGE],
  ['zile', '/zile', '.cal-grid .tile', null, 'light', PAGE],
  ['intunecat', note(n.forget), '.embed svg', null, 'dark'],
  ['telefon', note(n.japan), '.embed svg', null, 'phone'],
]
const luma = async (png) => { const { channels } = await sharp(png).stats(); return (channels[0].mean + channels[1].mean + channels[2].mean) / 3 }

const vite = await createServer({ configFile: false, root, appType: 'custom', logLevel: 'error', server: { middlewareMode: true, ws: false }, optimizeDeps: { noDiscovery: true } })
const { speak } = await vite.ssrLoadModule('/src/core/lang.ts')
const { seed } = await vite.ssrLoadModule('/demo/seed.ts')
const b = await browser()
const sizes = {}, missing = []

for (const lang of ['ro', 'en']) {
  const n = NAMES[lang]
  const home = mkdtempSync(path.join(os.tmpdir(), 'thinkfold-')), vault = path.join(home, 'Thinkfold')
  speak(lang)
  seed({ put(name, text, at = Date.now()) {
    // Notița de bun venit vorbește despre demo.
    if (name.endsWith(`/${n.welcome}.md`)) return
    const f = path.join(vault, name)
    mkdirSync(path.dirname(f), { recursive: true })
    writeFileSync(f, text)
    utimesSync(f, new Date(at), new Date(at))
  } })
  // Asistenți inventați: poza nu depinde de ce e instalat aici, și nimic nu pornește unul adevărat.
  fakes(path.join(home, 'bin'), [])
  const s = await serve(vault, (Number(process.env.THINKFOLD_TEST_PORT) || 4392) + 5, { HOME: home, THINKFOLD_USER: home, THINKFOLD_LANG: lang, PATH: path.join(home, 'bin') + path.delimiter + process.env.PATH })
  try {
    mkdirSync(path.join(root, 'site/public/capturi', lang), { recursive: true })
    const locale = lang === 'en' ? 'en-US' : 'ro-RO'
    const contexts = {
      light: await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: 'light', locale }),
      dark: await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: 'dark', locale }),
      phone: await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: 2, colorScheme: 'light', locale, hasTouch: true }),
    }
    // „Deschise recent” se umple ca la un om care a lucrat puțin.
    for (const c of Object.values(contexts)) {
      const p = await c.newPage()
      for (const u of [board(n.route), note(n.japan), note(n.bread), note(n.forget)]) { await p.goto(s.url + u); await p.waitForSelector(u.startsWith('/planse') ? 'canvas' : NOTE) }
      await p.close()
    }
    for (const [name, url, ready, act, look = 'light', clip] of shots(n)) {
      const p = await contexts[look].newPage()
      try {
        const r = await p.goto(s.url + url)
        if (r.status() !== 200) throw new Error('răspuns ' + r.status())
        await p.waitForSelector(ready, { timeout: 8000 })
        // Calea folderului de probă nu spune nimic nimănui.
        await p.addStyleTag({ content: '.where { visibility: hidden } nextjs-portal { display: none }' })
        await p.evaluate(() => document.fonts.ready)
        await p.waitForTimeout(name === 'harta' ? 2500 : 900)
        await act?.(p)
        await p.waitForTimeout(300)
        const png = await p.screenshot({ clip })
        if (look === 'dark' && (await luma(png)) > 128) throw new Error('aplicația nu are mod întunecat')
        const out = `site/public/capturi/${lang}/${name}.webp`
        const { width, height } = await sharp(png).webp({ quality: 84 }).toFile(path.join(root, out))
        sizes[name] = [width, height]
        // Variante mici, pentru `srcset`.
        if (width > 1280) for (const w of [800, 1280]) await sharp(png).resize(w).webp({ quality: 84 }).toFile(path.join(root, out.replace('.webp', `-${w}.webp`)))
        console.log('✓', out)
      } catch (e) { missing.push(`${lang}/${name}`); console.log('✗', lang, name, 'lipsește:', e.message.split('\n')[0]) }
      await p.close()
    }
    for (const c of Object.values(contexts)) await c.close()
  } finally {
    await s.stop()
    rmSync(home, { recursive: true, force: true })
  }
}
await b.close()
await vite.close()
writeFileSync(path.join(root, 'src/ui/site/shots.json'), JSON.stringify(sizes, null, 2) + '\n')
console.log(missing.length ? `Fără: ${missing.join(', ')}. Paginile publice le sar.` : 'Toate pozele sunt noi.')
process.exit(missing.some((m) => m.endsWith('/aplicatia')) ? 1 : 0)
