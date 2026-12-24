import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { changelog, plan, release, source } from '../scripts/lansare-lib.mjs'
import { type Lang, speak } from '../src/core/lang'
import { releases } from '../src/core/news'

it('CHANGELOG.md spune același lucru ca aplicația (altfel: pnpm lansare --scrie)', () => {
  for (const [l, f] of [['en', '../CHANGELOG.md'], ['ro', '../CHANGELOG.ro.md']] as const) { speak(l as Lang); expect(readFileSync(f, 'utf8').replaceAll('\r\n', '\n'), f).toBe(changelog(releases(), l)) }
})

// Un GitHub și un npm inventate: depozitul public e un folder, iar `npm` și `gh` răspund de aici. Lansările se fac de pe Mac, deci pe Windows nu e nimic de încercat.
describe.skipIf(process.platform === 'win32')('o lansare', () => {
  const all: string[] = []
  let home: string, root: string, url: string, asked: string[][], npm: Record<string, string>, made: Record<string, string>, broken: boolean
  const who = { GIT_AUTHOR_NAME: 'Public', GIT_AUTHOR_EMAIL: 'public@users.noreply.github.com', GIT_COMMITTER_NAME: 'Public', GIT_COMMITTER_EMAIL: 'public@users.noreply.github.com' }
  const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...who } }).trim()
  const write = (f: string, text: string) => { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); writeFileSync(path.join(root, f), text) }
  const commit = (what: string) => { git('add', '-A'); git('commit', '-q', '-m', what); return git('rev-parse', 'HEAD') }
  const pack = (version: string) => { npm[version] = `sha512-${version}`; write('app/pachet/sursa.json', JSON.stringify({ version, integrity: npm[version], app: source(root) })) }
  const push = () => git('push', '-q', url, 'main')
  const run = (cmd: 'npm' | 'gh', args: string[], input?: string) => {
    asked.push([cmd, ...args]); const no = (err: string) => ({ ok: false, out: '', err }), yes = (out: string) => ({ ok: true, out, err: '' })
    if (cmd === 'npm') { if (args[2] === 'dist-tags.latest') return yes('"0.2.0"'); const i = npm[args[1].split('@')[1]]; return i ? yes(JSON.stringify(i)) : no('npm error code E404') }
    if (args[1] === 'view') return made[args[2]] ? yes(`https://gh/${args[2]}\n`) : no('release not found')
    if (broken) return no('HTTP 502')
    made[args[2]] = input!; return yes(`https://gh/${args[2]}\n`)
  }
  const o = (version = '0.2.0', from?: string) => ({ root, url, repo: 'x/y', version, from, run, releases: [{ version: '0.2.0', day: '2026-12-24', items: ['A new thing.'] }, { version: '0.1.0', day: '2026-12-23', items: ['The first.'] }] })
  const tags = () => execFileSync('git', ['ls-remote', '--tags', url], { encoding: 'utf8' })

  beforeEach(() => {
    home = mkdtempSync(path.join(tmpdir(), 'thinkfold-lansare-')); all.push(home); root = path.join(home, 'cod'); url = path.join(home, 'public.git'); asked = []; npm = {}; made = {}; broken = false
    mkdirSync(root); execFileSync('git', ['init', '-q', '--bare', '-b', 'main', url]); git('init', '-q', '-b', 'main')
    // Ce are un om pe calculatorul lui, și nu trebuie să ajungă într-un tag public.
    git('config', 'user.name', 'Privat'); git('config', 'user.email', 'privat@acasa.ro')
    write('.gitignore', 'pachet/\n'); write('app/package.json', '{ "version": "0.1.0" }'); commit('prima'); write('app/package.json', '{ "version": "0.2.0" }'); commit('a doua')
  })
  afterAll(() => { for (const d of all) rmSync(d, { recursive: true, force: true, maxRetries: 5 }) })

  it('pune tag-ul pe codul din pachet, chiar dacă main a mers mai departe, și nu publică adresa omului', () => {
    pack('0.2.0'); const right = git('rev-parse', 'HEAD'); write('README.md', 'altceva'); commit('doar un document'); write('app/nou.ts', ''); commit('cod nou'); push()
    // Un commit care schimbă doar documentele are același cod: e la fel de bun ca cel dinaintea lui.
    const p = plan(o()); expect(git('rev-parse', `${p.commit}:app`)).toBe(git('rev-parse', `${right}:app`)); expect(tags()).toBe('')
    expect(release(o(), p)).toBe('https://gh/v0.2.0'); expect(tags()).toContain(`${p.commit}\trefs/tags/v0.2.0^{}`)
    const tag = git('cat-file', 'tag', 'v0.2.0'); expect(tag).toContain('public@users.noreply.github.com'); expect(tag).not.toContain('acasa.ro')
    expect(made['v0.2.0']).toContain('- A new thing.'); expect(made['v0.2.0']).toContain('thinkfold update'); expect(asked.at(-1)).toContain('--latest=true')
    // A doua oară nu mai e nimic de făcut.
    const n = asked.length, again = plan(o()); expect(again).toMatchObject({ tagged: true, released: 'https://gh/v0.2.0' }); release(o(), again); expect(asked.slice(n).some((a) => a[2] === 'create')).toBe(false)
  })
  it('după o întrerupere, continuă de unde a rămas', () => {
    pack('0.2.0'); push(); broken = true; expect(() => release(o(), plan(o()))).toThrow(/din nou/); expect(tags()).toContain('v0.2.0')
    broken = false; const p = plan(o()); expect(p).toMatchObject({ tagged: true, released: null }); expect(release(o(), p)).toBe('https://gh/v0.2.0')
  })
  it('se oprește când tag-ul ar minți', () => {
    push(); expect(() => plan(o())).toThrow(/nu e încă pe npm/)
    pack('0.2.0'); npm['0.2.0'] = 'sha512-altul'; expect(() => plan(o())).toThrow(/nu e cel construit aici/)
    write('app/nesalvat.ts', ''); pack('0.2.0'); expect(() => plan(o())).toThrow(/nesalvat/)
    commit('doar local'); pack('0.2.0'); expect(() => plan(o())).toThrow(/nu e pe ramura main/)
    expect(() => plan(o('0.3.0'))).toThrow(/ce e nou/); push(); expect(plan(o()).commit).toBe(git('rev-parse', 'HEAD'))
    git('tag', 'v0.2.0', 'HEAD~1'); git('push', '-q', url, 'v0.2.0'); expect(() => plan(o())).toThrow(/nu se mută/)
    expect(made).toEqual({})
  })
  it('o versiune mai veche: commit-ul îl spune omul, dar trebuie să fie public și să aibă versiunea aceea', () => {
    push(); npm['0.1.0'] = 'sha512-vechi'; expect(() => plan(o('0.1.0'))).toThrow(/--din/); expect(() => plan(o('0.1.0', 'HEAD'))).toThrow(/versiunea e 0\.2\.0/); expect(() => plan(o('0.1.0', 'nimic'))).toThrow(/nu e pe ramura main/)
    const p = plan(o('0.1.0', 'HEAD~1')); release(o('0.1.0', 'HEAD~1'), p); expect(p.commit).toBe(git('rev-parse', 'HEAD~1')); expect(asked.at(-1)).toContain('--latest=false')
  })
})
