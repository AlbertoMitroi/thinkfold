// După `npm publish`: tag-ul `v<versiune>` și release-ul de pe GitHub, cu noutățile din src/core/news.ts.
//   pnpm lansare                      versiunea de acum, din package.json
//   pnpm lansare 0.1.0 --din <commit> o versiune mai veche, al cărei pachet nu mai e aici
//   pnpm lansare --scrie              doar rescrie CHANGELOG.md și CHANGELOG.ro.md
// Verifică tot, arată ce ar publica și întreabă. Fără terminal, nu publică nimic decât cu `--da`.
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline/promises'
import { Stop, changelog, plan, release } from './lansare-lib.mjs'

const app = path.join(import.meta.dirname, '..'), root = path.join(app, '..')
const pkg = JSON.parse(readFileSync(path.join(app, 'package.json'), 'utf8'))
const url = pkg.repository.url.replace(/^git\+/, ''), repo = url.match(/github\.com\/(.+?)(\.git)?$/)[1]
const WIN = process.platform === 'win32'
const run = (cmd, args, input) => { const r = spawnSync(cmd, args, { cwd: app, encoding: 'utf8', input, timeout: 60_000, shell: WIN && cmd === 'npm' }); return { ok: r.status === 0, out: r.stdout ?? '', err: (r.stderr || r.error?.message) ?? '' } }
/** Noutățile, spuse de comanda construită: ea știe limbile. Folderul inventat o ține departe de setările omului. */
const releases = (l) => JSON.parse(execFileSync(process.execPath, [path.join(app, 'dist', 'thinkfold.mjs'), 'news', '--json'], { encoding: 'utf8', env: { ...process.env, THINKFOLD_LANG: l, THINKFOLD_HOME: path.join(app, 'dist', '.acasa') } }))

const args = process.argv.slice(2), at = args.indexOf('--din')
const from = at < 0 ? undefined : args[at + 1]
const version = args.find((a, i) => !a.startsWith('--') && (at < 0 || i !== at + 1)) ?? pkg.version
try {
  const odd = args.find((a) => a.startsWith('--') && !['--din', '--da', '--scrie'].includes(a))
  if (odd || (at >= 0 && !from)) throw new Stop(odd ? `Nu știu ${odd}.` : 'După --din vine un commit.')
  if (args.includes('--scrie')) {
    for (const [l, f] of [['en', 'CHANGELOG.md'], ['ro', 'CHANGELOG.ro.md']]) { writeFileSync(path.join(root, f), changelog(releases(l), l)); console.log(`Am scris ${f}.`) }
    process.exit()
  }
  const o = { root, url, repo, version, releases: releases('en'), from, run }
  const p = plan(o)
  if (p.tagged && p.released) { console.log(`${p.tag} e deja publicat: ${p.released}`); process.exit() }
  console.log(`${p.title}, din ${p.commit.slice(0, 7)} (${p.subject})\n${from ? 'Commit-ul e cel spus de tine.' : 'Pachetul de pe npm e cel construit din commit-ul ăsta.'}\n\n${p.text.replace(/^/gm, '  ')}`)
  console.log(`${p.tagged ? 'Tag-ul e deja pus. Fac' : `Pun tag-ul ${p.tag} și fac`} release-ul public în ${repo}${p.latest ? '' : ', fără să îl marchez ca ultima versiune'}.`)
  let yes = args.includes('--da')
  if (!yes) {
    if (!process.stdin.isTTY) { console.log('Nu am publicat nimic. Pentru confirmare: --da'); process.exit(2) }
    const ask = createInterface({ input: process.stdin, output: process.stdout })
    yes = /^d(a)?$/i.test((await ask.question('Public? (da/nu) ')).trim()); ask.close()
  }
  console.log(yes ? `Gata: ${release(o, p)}` : 'Nu am publicat nimic.')
} catch (e) {
  if (!(e instanceof Stop)) throw e
  console.error(e.message); process.exit(1)
}
