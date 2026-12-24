// Face pachetul instalabil: `pachet/thinkfold` și arhiva .tgz. Are în el serverul, comanda și tot ce le trebuie, deci instalarea nu mai descarcă nimic.
import { execFileSync } from 'node:child_process'
import { existsSync, promises as fs, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { source } from './lansare-lib.mjs'

const app = path.join(import.meta.dirname, '..')
const out = path.join(app, 'pachet', 'thinkfold')
const from = path.join(app, '.next-pachet')
const WIN = process.platform === 'win32'
const sh = (cmd, args, env = {}) => execFileSync(cmd, args, { cwd: app, stdio: ['ignore', 'ignore', 'inherit'], shell: WIN, env: { ...process.env, ...env } })
const json = (f) => JSON.parse(readFileSync(f, 'utf8'))

if (!process.argv.includes('--fara-build')) {
  sh('node', ['scripts/assets.mjs'])
  sh('pnpm', ['exec', 'next', 'build'], { THINKFOLD_PACK: '1', NEXT_TELEMETRY_DISABLED: '1' })
  sh('pnpm', ['exec', 'vite', 'build', '-c', 'vite.cli.ts', '--logLevel', 'warn'])
}
await fs.rm(path.join(app, 'pachet'), { recursive: true, force: true })
await fs.mkdir(out, { recursive: true })

// Serverul, fără node_modules: npm nu împachetează unul care stă mai jos în folder.
const alone = path.join(from, 'standalone')
await fs.cp(path.join(alone, '.next-pachet'), path.join(out, 'server', '.next-pachet'), { recursive: true })
await fs.cp(path.join(from, 'static'), path.join(out, 'server', '.next-pachet', 'static'), { recursive: true })
await fs.cp(path.join(app, 'public'), path.join(out, 'server', 'public'), { recursive: true })
// Next lasă în server.js calea folderului în care s-a construit. Nu are ce căuta în pachetul public.
const clean = async (src, to) => fs.writeFile(to, (await fs.readFile(src, 'utf8')).replaceAll(JSON.stringify(app).slice(1, -1), '.'))
await clean(path.join(alone, 'server.js'), path.join(out, 'server', 'server.js'))
const files0 = path.join(out, 'server', '.next-pachet', 'required-server-files.json')
await clean(files0, files0)
await fs.writeFile(path.join(out, 'server', 'package.json'), '{ "type": "module" }\n')

await fs.cp(path.join(app, 'dist'), path.join(out, 'cli'), { recursive: true })
await fs.cp(path.join(app, 'icons'), path.join(out, 'icons'), { recursive: true })

// Bibliotecile de care are nevoie serverul. pnpm le ține prin legături; aici stau simplu, una lângă alta.
const store = path.join(alone, 'node_modules', '.pnpm')
const deps = {}
const NOT = /^(sharp|@img\/.*|detect-libc|semver|typescript)$/ // Doar pentru micșorat imagini, ceea ce nu facem.
for (const slot of await fs.readdir(store)) {
  const dir = path.join(store, slot, 'node_modules')
  if (slot === 'node_modules' || !existsSync(dir)) continue
  const names = (await fs.readdir(dir)).flatMap((n) => (n.startsWith('@') ? [] : [n]))
  for (const s of (await fs.readdir(dir)).filter((n) => n.startsWith('@'))) names.push(...(await fs.readdir(path.join(dir, s))).map((n) => `${s}/${n}`))
  for (const name of names) {
    const src = path.join(dir, name)
    if ((await fs.lstat(src)).isSymbolicLink() || NOT.test(name)) continue
    const to = path.join(out, 'node_modules', name)
    const pkg = json(path.join(src, 'package.json'))
    if (deps[name] && deps[name] !== pkg.version && deps[name].localeCompare(pkg.version, 'en', { numeric: true }) > 0) continue
    deps[name] = pkg.version
    await fs.rm(to, { recursive: true, force: true })
    await fs.cp(src, to, { recursive: true, dereference: true })
    // Ce le trebuie e deja aici. Fără rândurile astea, npm ar încerca să descarce restul.
    for (const k of ['dependencies', 'optionalDependencies', 'peerDependencies', 'peerDependenciesMeta', 'devDependencies', 'scripts', 'bin']) delete pkg[k]
    await fs.writeFile(path.join(to, 'package.json'), JSON.stringify(pkg, null, 2) + '\n')
  }
}

const me = json(path.join(app, 'package.json'))
// Ce e nou, în fiecare limbă: `thinkfold` și aplicația îl arată înainte de actualizare, din răspunsul lui npm.
const news = {}
for (const l of ['en', 'ro', ...json(path.join(app, 'src', 'limbi', 'gata.json'))]) {
  const all = JSON.parse(execFileSync(process.execPath, [path.join(app, 'dist', 'thinkfold.mjs'), 'news', '--json'], { encoding: 'utf8', env: { ...process.env, THINKFOLD_LANG: l, THINKFOLD_HOME: path.join(app, 'pachet', '.acasa') } }))
  if (all[0].version !== me.version) throw new Error(`src/core/news.ts nu spune ce e nou în ${me.version}.`)
  news[l] = all[0].items
}
await fs.writeFile(path.join(out, 'package.json'), JSON.stringify({
  name: 'thinkfold', version: me.version, description: me.description, type: 'module', license: me.license, homepage: 'https://thinkfold.app',
  repository: me.repository, bugs: me.bugs, keywords: me.keywords,
  bin: { thinkfold: 'cli/thinkfold.mjs' }, engines: { node: '>=22' }, files: ['cli', 'server', 'icons', 'LICENSE', 'THIRD-PARTY.md'],
  dependencies: deps, bundleDependencies: Object.keys(deps), news,
}, null, 2) + '\n')

// Licențele bibliotecilor din pachet, inclusiv ale celor topite în paginile construite.
const seen = new Map()
const add = (dir) => {
  const pkg = json(path.join(dir, 'package.json'))
  const id = `${pkg.name}@${pkg.version}`
  if (!pkg.name || pkg.name === 'thinkfold' || NOT.test(pkg.name) || pkg.name.startsWith('@next/swc') || seen.has(id)) return
  const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'LICENCE', 'license', 'license.md', 'License', 'OFL.txt', 'LICENSE-MIT', 'LICENSE-MIT.txt'].map((f) => path.join(dir, f)).find((f) => existsSync(f))
  const text = file ? readFileSync(file, 'utf8').trim() : ''
  seen.set(id, { license: typeof pkg.license === 'string' ? pkg.license : pkg.license?.type ?? (/Permission is hereby granted, free of charge/.test(text) ? 'MIT' : 'necunoscută'), text })
  for (const n of Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies })) {
    // Fiecare bibliotecă își vede dependențele de la locul ei.
    for (let d = realpathSync(dir); d !== path.dirname(d); d = path.dirname(d)) { const f = path.join(d, 'node_modules', n); if (existsSync(path.join(f, 'package.json'))) { add(realpathSync(f)); break } }
  }
}
for (const n of [...Object.keys(me.dependencies), '@modelcontextprotocol/server', 'zod']) add(realpathSync(path.join(app, 'node_modules', n)))
const all = [...seen].sort(([a], [b]) => a.localeCompare(b))
await fs.writeFile(path.join(out, 'THIRD-PARTY.md'), `# Third-party libraries\n\nThinkfold is built on other people’s work. Here are ${all.length} libraries and their licenses.\n\n${all.map(([id, l]) => `## ${id}\n\nLicense: ${l.license}\n${l.text ? `\n\`\`\`\n${l.text.replaceAll('```', "'''")}\n\`\`\`\n` : ''}`).join('\n')}`)
const unsure = all.filter(([, l]) => l.license === 'necunoscută').map(([id]) => id)
if (unsure.length) console.error(`Fără licență scrisă: ${unsure.join(', ')}`)
const kinds = {}
for (const [, l] of all) kinds[l.license] = (kinds[l.license] ?? 0) + 1
if (existsSync(path.join(app, '..', 'LICENSE'))) await fs.copyFile(path.join(app, '..', 'LICENSE'), path.join(out, 'LICENSE'))
await fs.writeFile(path.join(out, 'README.md'), await fs.readFile(path.join(app, 'cli', 'README.md'), 'utf8'))

const packed = JSON.parse(execFileSync('npm', ['pack', '--json', '--pack-destination', path.join(app, 'pachet')], { cwd: out, encoding: 'utf8', shell: WIN, maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }))
const info = Array.isArray(packed) ? packed[0] : Object.values(packed)[0]
const files = info.files.map((f) => f.path)
// Lângă arhivă, nu în ea: din ce cod s-a făcut. După publicare, `pnpm lansare` pune tag-ul exact pe codul ăsta.
await fs.writeFile(path.join(app, 'pachet', 'sursa.json'), JSON.stringify({ version: me.version, integrity: info.integrity, app: source(path.join(app, '..')) }, null, 2) + '\n')
// Un pachet public nu are voie să conțină căi sau nume de pe calculatorul pe care s-a construit.
const leaks = []
for (const f of files) { const t = await fs.readFile(path.join(out, f), 'latin1'); if (t.includes(app) || t.includes(process.env.HOME ?? '\0')) leaks.push(f) }
if (leaks.length) { console.error(`Căi de pe calculatorul ăsta în: ${leaks.slice(0, 10).join(', ')} (${leaks.length})`); process.exitCode = 1 }
console.log(`${info.filename}: ${(info.size / 1e6).toFixed(1)} MB, ${(info.unpackedSize / 1e6).toFixed(1)} MB desfăcut, ${files.length} fișiere`)
console.log(`Licențe: ${Object.entries(kinds).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} (${n})`).join(', ')}`)
