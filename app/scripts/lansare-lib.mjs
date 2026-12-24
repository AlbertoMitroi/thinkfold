// Regulile unei lansări, fără să știe de npm sau de GitHub decât prin `run`. Le folosesc `scripts/lansare.mjs` și testele.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

/** @typedef {{ version: string, day: string, items: string[] }} Release */
/** @typedef {(cmd: 'npm' | 'gh', args: string[], input?: string) => { ok: boolean, out: string, err: string }} Run */
/** O oprire cu motiv, nu o greșeală a programului. */
export class Stop extends Error {}

const list = (items) => items.map((x) => `- ${x}`).join('\n')

/** CHANGELOG.md, întreg, din aceeași listă pe care o arată aplicația. @param {Release[]} all @param {'en' | 'ro'} l */
export const changelog = (all, l) => (l === 'en'
  ? `[Română](CHANGELOG.ro.md)\n\n# Changelog\n\nWhat changed for you, newest first. Version numbers follow [Semantic Versioning](https://semver.org).\n\n<!-- Written by \`pnpm lansare --scrie\` from app/src/core/news.ts. Edit there. -->\n`
  : `[English](CHANGELOG.md)\n\n# Ce s-a schimbat\n\nCe e nou pentru tine, cea mai nouă versiune prima. Numerele urmează [Semantic Versioning](https://semver.org).\n\n<!-- Scris de \`pnpm lansare --scrie\` din app/src/core/news.ts. Se schimbă acolo. -->\n`)
  + all.map((r) => `\n## ${r.version} (${r.day})\n\n${list(r.items)}\n`).join('')

/** Textul release-ului de pe GitHub. @param {Release} r @param {string} repo */
export const notes = (r, repo) => `## What’s new\n\n${list(r.items)}\n\n## Get it\n\nNew here:\n\n\`\`\`bash\nnpm install -g thinkfold\nthinkfold setup\n\`\`\`\n\nAlready have Thinkfold:\n\n\`\`\`bash\nthinkfold update\n\`\`\`\n\nAll versions: [CHANGELOG.md](https://github.com/${repo}/blob/main/CHANGELOG.md)\n`

const git = (root, env = {}) => (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26, env: { ...process.env, ...env } }).trim()
const attempt = (job) => { try { return job() } catch { return null } }

/** Din ce cod s-a făcut pachetul: amprenta folderului `app` din git, aceeași în orice ramură cu același conținut. `null`: cod nesalvat într-un commit, sau fără git. @param {string} root */
export function source(root) {
  const g = git(root)
  return attempt(() => (g('status', '--porcelain', '--', 'app', ':(exclude)app/.next-*') ? null : g('rev-parse', 'HEAD:app')))
}

/**
 * Ce s-ar face, verificat, fără să schimbe nimic în afară. Se oprește dacă tag-ul nu ar arăta exact codul din pachetul publicat.
 * @param {{ root: string, url: string, repo: string, version: string, releases: Release[], from?: string, run: Run }} o
 */
export function plan({ root, url, repo, version, releases, from, run }) {
  const g = git(root), tag = `v${version}`
  const news = releases.find((r) => r.version === version)
  if (!/^\d+\.\d+\.\d+$/.test(version) || !news) throw new Stop(`app/src/core/news.ts nu spune ce e nou în ${version}.`)

  const said = run('npm', ['view', `thinkfold@${version}`, 'dist.integrity', '--json'])
  const integrity = attempt(() => JSON.parse(said.out))
  if (typeof integrity !== 'string') {
    if (said.ok || /E404/.test(said.err + said.out)) throw new Stop(`${version} nu e încă pe npm. Întâi pachetul, apoi tag-ul: altfel oamenii ar vedea o versiune pe care nu o pot instala.`)
    throw new Stop(`npm a răspuns: ${(said.err || said.out).trim().slice(-300)}`)
  }
  const latest = attempt(() => JSON.parse(run('npm', ['view', 'thinkfold', 'dist-tags.latest', '--json']).out)) === version

  if (attempt(() => g('fetch', '--quiet', '--no-tags', url, 'refs/heads/main')) === null) throw new Stop(`Nu pot citi ${url}.`)
  const head = g('rev-parse', 'FETCH_HEAD'), all = g('log', '--format=%H', head).split('\n')
  let commit
  if (from) {
    // O versiune mai veche, al cărei pachet nu mai e aici: commit-ul îl spune omul.
    commit = attempt(() => g('rev-parse', '--verify', `${from}^{commit}`))
    if (!commit || !all.includes(commit)) throw new Stop(`${from} nu e pe ramura main de pe GitHub.`)
    const was = attempt(() => JSON.parse(g('show', `${commit}:app/package.json`)).version)
    if (was !== version) throw new Stop(`În ${from}, versiunea e ${was ?? 'necunoscută'}, nu ${version}.`)
  } else {
    const file = path.join(root, 'app', 'pachet', 'sursa.json')
    const made = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
    if (made.version !== version) throw new Stop(`Nu am aici pachetul ${version}. Fă-l cu \`pnpm pachet\`, sau spune din ce commit e: \`pnpm lansare ${version} --din <commit>\`.`)
    if (made.integrity !== integrity) throw new Stop('Pachetul de pe npm nu e cel construit aici, deci nu știu din ce cod e. Nu pun tag-ul pe ghicite.')
    if (!made.app) throw new Stop('Pachetul a fost construit din cod nesalvat într-un commit, deci niciun tag nu l-ar arăta.')
    commit = all.find((c) => attempt(() => g('rev-parse', `${c}:app`)) === made.app)
    if (!commit) throw new Stop('Codul din care s-a construit pachetul nu e pe ramura main de pe GitHub. Întâi se urcă.')
  }

  const there = g('ls-remote', url, `refs/tags/${tag}`, `refs/tags/${tag}^{}`).split('\n').filter(Boolean).map((l) => l.split('\t'))
  const tagged = (there.find(([, r]) => r.endsWith('^{}')) ?? there[0])?.[0]
  if (tagged && tagged !== commit) throw new Stop(`${tag} e deja pe GitHub, pe alt commit (${tagged.slice(0, 7)}). Un tag publicat nu se mută: versiunea următoare primește alt număr.`)
  const released = run('gh', ['release', 'view', tag, '-R', repo, '--json', 'url', '--jq', '.url'])
  if (!released.ok && !/not found/i.test(released.err + released.out)) throw new Stop(`GitHub a răspuns: ${(released.err || released.out).trim().slice(-300)}`)
  return { version, tag, commit, subject: g('log', '-1', '--format=%s', commit), tagged: !!tagged, released: released.ok ? released.out.trim() : null, latest, title: `Thinkfold ${version}`, text: notes(news, repo) }
}

/**
 * Pune tag-ul și face release-ul. Ce e deja făcut nu se reface, deci după o întrerupere se rulează din nou.
 * @param {{ root: string, url: string, repo: string, run: Run }} o @param {ReturnType<typeof plan>} p @returns {string} adresa release-ului
 */
export function release({ root, url, repo, run }, p) {
  if (!p.tagged) {
    // Tag-ul e public și poartă un nume și o adresă de mail: cele din commit-ul public, nu cele de pe calculatorul ăsta.
    const [name, mail] = git(root)('log', '-1', '--format=%an%n%ae', p.commit).split('\n')
    const g = git(root, { GIT_COMMITTER_NAME: name, GIT_COMMITTER_EMAIL: mail })
    // `-f`: un tag local rămas de la o încercare întreruptă. Pe GitHub nu e, am verificat.
    g('-c', 'tag.gpgSign=false', 'tag', '-f', '-a', p.tag, '-m', p.title, p.commit)
    g('push', '--quiet', url, `refs/tags/${p.tag}`)
  }
  if (p.released) return p.released
  const r = run('gh', ['release', 'create', p.tag, '-R', repo, '--verify-tag', '--title', p.title, `--latest=${p.latest}`, '--notes-file', '-'], p.text)
  if (!r.ok) throw new Stop(`Tag-ul e pus, dar release-ul nu: ${(r.err || r.out).trim().slice(-300)}\nRulează din nou aceeași comandă.`)
  return r.out.trim()
}
