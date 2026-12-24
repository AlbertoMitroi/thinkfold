// pnpm limbi                     strânge textele, spune ce lipsește pe fiecare limbă
// pnpm limbi <cod> [parte]       scrie src/limbi/_de-tradus/<cod>.json, de dat unui traducător
// pnpm limbi <cod> <fișier>      primește traducerea, o verifică și o pune la locul ei
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { DIR, PARTS, ROOT, collect, compare, dictionary, edged, plurals, vercel, wrong } from './limbi-lib.mjs'
import { runnerImport } from 'vite'

// Cum se adresează cititorului fiecare limbă: ghidul de ton cere „tu”, iar unde nu există, forma obișnuită a aplicațiilor.
const YOU = { es: '"tú"', pt: '"você"', fr: '"tu"', de: '"du"', it: '"tu"', pl: '"ty"', ru: '"ты"', tr: '"sen"', id: '"kamu"', hi: '"आप"', ja: 'the polite です・ます form', ko: 'the 해요체 form', zh: '"你"' }
/** Scrie doar ce s-a schimbat, dintr-o mișcare: mai mulți traducători pot rula comanda deodată. */
const save = (file, text) => {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(`${file}.${process.pid}`, text); renameSync(`${file}.${process.pid}`, file)
}
const json = (file, data) => save(file, JSON.stringify(data, null, 1) + '\n')
const [code, arg] = process.argv.slice(2)
// Lista limbilor stă într-un singur loc, în cod.
const langs = (await runnerImport(path.join(ROOT, 'src/core/lang.ts'), { root: ROOT, logLevel: 'silent', configFile: false })).module.LANGS
const others = Object.keys(langs).filter((c) => !['ro', 'en', 'xx'].includes(c))
if (code && !others.includes(code)) { console.error(`Nu știu limba „${code}”. Sunt: ${others.join(', ')}.`); process.exit(2) }

const { parts, problems, order } = await collect()
const all = PARTS.flatMap((p) => Object.entries(parts[p]).map(([key, s]) => ({ key, part: p, ...s })))
const words = (s) => (s.forms ? s.forms.other : s.en).split(/\s+/).filter((w) => /\p{L}/u.test(w)).length
for (const p of PARTS) json(path.join(DIR, '_sursa', `${p}.json`), parts[p])
for (const c of others) for (const p of PARTS) { const f = path.join(DIR, c, `${p}.json`); if (!existsSync(f)) json(f, {}) }

if (code && arg && !PARTS.includes(arg)) take(code, arg)

const state = others.map((c) => ({ c, ...compare(parts, c, langs[c].locale) }))
const done = state.filter((s) => !s.missing.length && !s.broken.length).map((s) => s.c)
save(path.join(DIR, 'gata.json'), JSON.stringify(done) + '\n')
const config = path.join(ROOT, 'site/vercel.json')
save(config, vercel(readFileSync(config, 'utf8'), ['ro', ...done]))

if (code && (!arg || PARTS.includes(arg))) give(code, arg)
else {
  console.log(`De tradus: ${all.length} texte, ${all.reduce((n, s) => n + words(s), 0)} de cuvinte.`)
  for (const p of PARTS) console.log(`  ${p.padEnd(10)} ${String(Object.keys(parts[p]).length).padStart(5)} texte ${String(all.filter((s) => s.part === p).reduce((n, s) => n + words(s), 0)).padStart(6)} cuvinte`)
  for (const s of state.filter((s) => !code || s.c === code)) {
    console.log(`${s.c}  ${done.includes(s.c) ? 'completă' : `lipsesc ${s.missing.length}, greșite ${s.broken.length}`}${s.extra.length ? `, în plus ${s.extra.length}` : ''}`)
    if (code) for (const b of s.broken.slice(0, 40)) console.log(`    ${b.part}: ${JSON.stringify(b.key).slice(0, 90)}: ${b.why}`)
  }
}
if (problems.length) { console.log(`\nTexte care nu pot fi strânse (${problems.length}):\n  ${problems.join('\n  ')}`); process.exitCode = 1 }

/** Fișierul traducătorului: numai ce lipsește sau e greșit, cu regulile în el. */
function give(c, part) {
  const have = dictionary(c)
  const { locale, name } = langs[c]
  const forms = plurals(locale).map((f) => f.form)
  const at = new Map(order.map((key, i) => [key, i]))
  const texts = all.filter((s) => (!part || s.part === part) && (!(s.key in have) || wrong(have[s.key], s, locale))).sort((a, b) => at.get(a.key) - at.get(b.key))
    .map((s) => ({ key: s.key, part: s.part, en: s.forms ?? s.en, ro: s.roForms ?? s.ro, where: s.where, ...(s.max && { max: s.max }), ...(s.marks && Object.keys(s.marks).length && { marks: s.marks }), tr: s.forms ? Object.fromEntries(forms.map((f) => [f, ''])) : '' }))
  if (!texts.length) return console.log(`${c}: nimic de tradus${part ? ` în „${part}”` : ''}.`)
  const file = path.join(DIR, '_de-tradus', `${c}.json`)
  json(file, { language: c, name, locale, rules: RULES(name, YOU[c]), terms: terms(), texts })
  console.log(`${path.relative(ROOT, file)}: ${texts.length} texte, ${texts.reduce((n, t) => n + words(all.find((s) => s.key === t.key)), 0)} de cuvinte.\nDupă ce „tr” e completat: pnpm limbi ${c} ${path.relative(ROOT, file)}`)
}

/** Ce vine de la traducător: intră doar ce trece verificarea, restul se spune pe nume. */
function take(c, file) {
  const { texts } = JSON.parse(readFileSync(path.resolve(ROOT, file), 'utf8'))
  const known = new Map(all.map((s) => [s.key, s]))
  const have = dictionary(c)
  const bad = []
  let taken = 0
  for (const t of texts) {
    const s = known.get(t.key)
    const empty = t.tr === '' || (t.tr && typeof t.tr === 'object' && Object.values(t.tr).every((v) => !v))
    if (!s || empty || t.tr === undefined) continue
    const value = t.tr === true ? true : s.forms ? Object.fromEntries(Object.entries(t.tr).map(([f, v]) => [f, typeof v === 'string' ? edged(v, s.forms.other) : v])) : typeof t.tr === 'string' ? edged(t.tr, s.en) : t.tr
    const why = wrong(value, s, langs[c].locale)
    if (why) bad.push(`${JSON.stringify(t.key).slice(0, 90)}: ${why}`)
    else { have[t.key] = value; taken++ }
  }
  for (const p of PARTS) json(path.join(DIR, c, `${p}.json`), Object.fromEntries(Object.keys(parts[p]).filter((k) => k in have).map((k) => [k, have[k]])))
  console.log(`${c}: am primit ${taken} texte${bad.length ? `, am lăsat ${bad.length}:\n  ${bad.join('\n  ')}` : '.'}\n`)
  if (bad.length) process.exitCode = 1
}

/** Termenii ficși stau într-un singur loc, în ghidul de ton, ca toți traducătorii să-i primească. */
function terms() {
  const table = readFileSync(path.join(ROOT, '../docs/ton.md'), 'utf8').split('## Termeni ficși')[1].split('\n## ')[0]
  return table.split('\n').filter((l) => l.startsWith('|')).slice(2).map((l) => l.split('|').slice(1, -1).map((x) => x.trim())).filter(([, en]) => en !== 'la fel').map(([ro, en, about]) => ({ en, ro, ...(about && { about }) }))
}

function RULES(name, you) {
  return [
    `Translate "en" into ${name} and put it in "tr". "ro" is the Romanian original: use it for meaning only.`,
    'If the text must stay exactly as in English (a product name, a command), set "tr": true.',
    'Keep {placeholders}, numbered marks <1>…</1> and <1/>, `code`, [[link names]], URLs and ~/paths exactly. "marks" says what each one shows.',
    'Keep the same number of lines and of ** marks. Keep the same number of #tags, with the words translated.',
    '_Words between underscores_ are drawn underlined in a heading: keep the pair, around the matching words.',
    'Plurals: fill every form listed in "tr"; {n} is the number. Only the form used for exactly 1 may leave {n} out.',
    'A key ending in {@word} has a context after @: it explains the meaning. Never copy it into "tr".',
    'Entries follow the order of the screen, so neighbours are context. A heading may be split over consecutive entries: move words between them as needed, but none may be empty.',
    '"max" is the longest allowed length in characters. Interface labels must stay short, like the English ones.',
    `Voice: speak to one person with ${you}; to a company, with the plural. Short sentences with verbs, one idea each.`,
    'Say what it does, what it does not do and what leaves the computer. No praise, no promises, no idioms or wordplay, no invented claims. Never use the em dash (U+2014).',
    '"terms" are the names used on screen ("ro" and "about" explain them). Pick one word for each and use it everywhere, also inside longer sentences.',
    'Do not translate product names, commands, folder names on disk or tool names. In aligned lists, such as the terminal help, the command column stays in English; keep the columns aligned.',
    'Do not edit "key". Return the whole file.',
  ]
}
