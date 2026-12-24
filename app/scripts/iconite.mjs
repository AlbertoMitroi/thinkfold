// Face iconițele aplicației și ale site-ului. Se rulează doar când se schimbă desenul, pe macOS, iar rezultatul stă în repo.
// Sunt două desene: icons/thinkfold.svg, cu cută și rânduri, și src/app/icon.svg, fără ele, pentru cel mult 24 de pixeli.
import { execFileSync } from 'node:child_process'
import { promises as fs } from 'node:fs'
import path from 'node:path'
import { browser } from '../tests/browser.mjs'
const app = path.join(import.meta.dirname, '..')
const svg = await fs.readFile(path.join(app, 'icons/thinkfold.svg'), 'utf8')
const small = await fs.readFile(path.join(app, 'src/app/icon.svg'), 'utf8')
const wide = 'translate(5.12 5.12) scale(.84)'
// Până la 64 de pixeli desenul întreg umple pătratul, ca linia din mijloc să cadă pe pixeli întregi.
const fit = (n) => (n <= 24 ? small : n <= 64 ? svg.replace(wide, 'scale(1)') : svg)
// Pentru „maskable”, telefonul taie colțurile singur: fundalul merge până la margine, iar desenul stă la mijloc.
const full = (k) => svg.replace('rx="15"', 'rx="0"').replace(wide, `translate(${32 - 32 * k} ${32 - 32 * k}) scale(${k})`)
const b = await browser()
const page = await b.newPage()
const draw = async (s, size, file) => {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<style>*{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${s}`)
  await page.screenshot({ path: file, omitBackground: true })
}
await fs.mkdir(path.join(app, 'icons'), { recursive: true })
const at = (f) => path.join(app, 'icons', f)
for (const n of [192, 512]) await draw(svg, n, path.join(app, 'public', `icon-${n}.png`))
await draw(full(.66), 512, path.join(app, 'public', 'icon-maskable.png'))
await draw(full(.8), 180, path.join(app, 'src/app', 'apple-icon.png'))
for (const n of [192, 512]) await fs.copyFile(path.join(app, 'public', `icon-${n}.png`), path.join(app, 'site/public', `icon-${n}.png`))
await fs.copyFile(path.join(app, 'src/app/apple-icon.png'), path.join(app, 'site/app/apple-icon.png'))
await draw(svg, 512, at('thinkfold.png'))
const set = path.join(app, 'icons', 'thinkfold.iconset')
await fs.mkdir(set, { recursive: true })
for (const n of [16, 32, 128, 256, 512]) for (const x of [1, 2]) await draw(fit(n), n * x, path.join(set, `icon_${n}x${n}${x === 2 ? '@2x' : ''}.png`))
execFileSync('iconutil', ['-c', 'icns', set, '-o', at('thinkfold.icns')])
// .ico cu imagini PNG înăuntru, cum știe Windows de la Vista încoace.
const sizes = [16, 32, 48, 256]
const pngs = []
for (const n of sizes) { const f = path.join(set, `ico-${n}.png`); await draw(fit(n), n, f); pngs.push(await fs.readFile(f)) }
const head = Buffer.alloc(6 + 16 * sizes.length)
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4)
let off = head.length
sizes.forEach((n, i) => { const p = 6 + 16 * i; head[p] = head[p + 1] = n % 256; head.writeUInt16LE(1, p + 4); head.writeUInt16LE(32, p + 6); head.writeUInt32LE(pngs[i].length, p + 8); head.writeUInt32LE(off, p + 12); off += pngs[i].length })
await fs.writeFile(at('thinkfold.ico'), Buffer.concat([head, ...pngs]))
await fs.rm(set, { recursive: true })
await b.close()
