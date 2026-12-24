// node scripts/electron.mjs     scrie cli/electron.json după versiunea de Electron din package.json: suma de control și mărimea fiecărei arhive.
// Versiunea nouă se ia întâi cu `pnpm add -D -E electron@<versiune>`. Sumele vin din pachetul npm, nu de la adresa de unde se descarcă arhiva.
import { readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

const need = createRequire(import.meta.url)
const { version } = need('electron/package.json')
const sums = JSON.parse(readFileSync(path.join(path.dirname(need.resolve('electron/package.json')), 'checksums.json'), 'utf8'))
const files = {}
await Promise.all(['darwin-arm64', 'darwin-x64', 'win32-x64', 'win32-arm64', 'linux-x64', 'linux-arm64'].map(async (p) => {
  const name = `electron-v${version}-${p}.zip`
  const r = await fetch(`https://github.com/electron/electron/releases/download/v${version}/${name}`, { method: 'HEAD' })
  if (!r.ok || !sums[name]) throw new Error(`${name}: ${r.status}`)
  files[p] = { sha256: sums[name], mb: Math.round(Number(r.headers.get('content-length')) / 1e6) }
}))
const sorted = Object.fromEntries(Object.entries(files).sort(([a], [b]) => a.localeCompare(b)))
writeFileSync(path.join(import.meta.dirname, '..', 'cli', 'electron.json'), JSON.stringify({ version, files: sorted }, null, 2) + '\n')
console.log(`Electron ${version}: ${Object.entries(sorted).map(([p, f]) => `${p} ${f.mb} MB`).join(', ')}`)
