// Strânge tot ce e de tradus și verifică traducerile. Folosit de `pnpm limbi` și de `tests/limbi.test.ts`.
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { parseSync, runnerImport } from 'vite'

export const ROOT = path.join(import.meta.dirname, '..')
export const DIR = path.join(ROOT, 'src/limbi')
export const PARTS = ['aplicatie', 'unelte', 'site', 'articole', 'istorie', 'demo']
/** Nume de produse: nu ajung la traducători și pot rămâne la fel. */
const NAMES = new Set(['Thinkfold', 'Claude', 'Claude Code', 'Claude Desktop', 'Codex', 'Cursor', 'OpenCode', 'Copilot', 'GitHub Copilot', 'Gemini CLI', 'Windsurf', 'VS Code', 'Ollama', 'ChatGPT', 'Anthropic', 'OpenAI', 'Obsidian', 'Notion', 'Tailscale', 'GitHub', 'Vercel', 'npm', 'Node.js', 'MCP', 'Markdown', 'Excalidraw', 'macOS', 'Windows', 'Linux', 'PDF', 'Word', 'PowerPoint', 'HTML', 'CSV', 'ZIP', 'Funnel', 'WireGuard', 'RSS', 'Wiki', 'Zettelkasten', 'Memex', 'LLM Wiki', 'JSON', 'Demo', 'OK'])
/** Ce nu e text: adrese, căi, culori, variabile CSS, numere. */
const isText = (s) => typeof s === 'string' && /\p{L}/u.test(s) && !/^(\/|\.\/|https?:|mailto:|var\(|#[0-9a-f]{3,8}$)\S*$/i.test(s) && !/^⌘/.test(s) && !NAMES.has(s)
/** Comenzile rămân comenzi; traducătorul poate schimba doar exemplul din ele, sau le lasă. */
const isCommand = (s) => /^(thinkfold|npm|node|chmod|systemctl|tailscale|claude|codex) /.test(s)

const SKIP = /^(mcp\/|src\/limbi\/|src\/core\/lang\.ts|src\/app\/api\/mcp\/|src\/ui\/marks\.tsx)/
const PART_OF = [[/^demo\//, 'demo'], [/^src\/ui\/site\/articles\//, 'articole'], [/^src\/ui\/history\//, 'istorie'], [/^(src\/ui\/site\/|src\/ui\/public\.ts|site\/app\/)/, 'site'], [/^(cli\/|src\/server\/)/, 'unelte'], [/./, 'aplicatie']]
const partOf = (f) => PART_OF.find(([re]) => re.test(f))[1]
/** Fișiere unde textele vin dintr-o listă, citită mai jos ca modul. */
const LISTED = /^src\/(ui\/site\/(lang\.tsx|chrome\.tsx|knows\.tsx|pages\.ts|articles\/index\.ts|copy\.tsx)|server\/page-lang\.ts)$/

export const sources = () => ['src', 'cli', 'demo', 'site/app'].flatMap((d) => readdirSync(path.join(ROOT, d), { recursive: true }).map((f) => `${d}/${String(f).replaceAll('\\', '/')}`))
  .filter((f) => /\.tsx?$/.test(f) && !SKIP.test(f)).sort()

export function parse(file, src = readFileSync(path.join(ROOT, file), 'utf8')) {
  const r = parseSync(file, src)
  if (r.errors.length) throw new Error(`${file}: ${r.errors[0].message}`)
  return r.program
}
export function walk(node, fn, parent) {
  if (Array.isArray(node)) return node.forEach((n) => walk(n, fn, parent))
  if (!node || typeof node !== 'object') return
  if (typeof node.type === 'string' && fn(node, parent) === false) return
  for (const k in node) if (k !== 'type') walk(node[k], fn, typeof node.type === 'string' ? node : parent)
}
/** Textul unui nod scris întocmai, sau `undefined`. */
export const literal = (n) => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value : n?.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : undefined)
/** Numele funcției de traducere chemate aici, sau `undefined`. `picked` sunt cele făcute cu `pick(limba)`. */
export function translator(node, src, picked) {
  if (node.type !== 'CallExpression') return
  const c = node.callee
  if (c.type === 'Identifier') return ['t', 'tr', 'titled', 'many'].includes(c.name) ? c.name : picked.has(c.name) ? 'say' : undefined
  if (c.type === 'CallExpression' && c.callee.name === 'pick') return 'say'
}
export const pickedNames = (src) => new Set([...src.matchAll(/const (\w+) = pick\(/g)].map((m) => m[1]))

/** Perechile [engleză, română] dintr-o structură: textul, o listă sau un obiect. */
function* pairs(en, ro, skip) {
  if (typeof en === 'string') return yield [en, typeof ro === 'string' ? ro : undefined]
  if (Array.isArray(en)) { for (const [i, x] of en.entries()) yield* pairs(x, Array.isArray(ro) && ro.length === en.length ? ro[i] : undefined, skip); return }
  if (!en || typeof en !== 'object' || '$$typeof' in en) return
  for (const [k, v] of Object.entries(en)) if (!skip.has(k)) yield* pairs(v, ro?.[k], skip)
}
/** La fel, dar pentru o listă sau un obiect scris în cod. */
function* nodes(en, ro) {
  if (!en) return
  const s = literal(en)
  if (s !== undefined) return yield [s, literal(ro)]
  if (en.type === 'ArrayExpression') { for (const [i, x] of en.elements.entries()) yield* nodes(x, ro?.elements?.length === en.elements.length ? ro.elements[i] : undefined); return }
  if (en.type === 'ObjectExpression') for (const [i, p] of en.properties.entries()) yield* nodes(p.value, ro?.properties?.[i]?.value)
}

/** Textele din obiecte pe limbi: [fișier, ce iese din modul (engleză, română)]. */
const LISTS = [
  ['src/ui/public.ts', (m) => [m.PROMPT.en, m.PROMPT.ro]],
  ['src/ui/site/faq.ts', (m) => [m.QUESTIONS.en, m.QUESTIONS.ro]],
  ['src/ui/site/help.ts', (m) => [m.HELP('en'), m.HELP('ro')]],
  ['src/ui/site/legal.ts', (m) => [[m.PRIVACY('en'), m.LICENCE('en')], [m.PRIVACY('ro'), m.LICENCE('ro')]]],
  ['src/ui/site/compare.ts', (m) => [[m.ROWS('en'), m.CHOOSE('en')], [m.ROWS('ro'), m.CHOOSE('ro')]]],
  ['src/ui/site/knows.tsx', (m) => [m.FEATURES('en'), m.FEATURES('ro')]],
  ['src/ui/site/chrome.tsx', (m) => [m.COLUMNS.map((c) => c[1]), m.COLUMNS.map((c) => c[0])]],
  ['src/ui/site/pages.ts', (m) => { const of = (l) => m.pages(l).map((p) => ({ name: p.name, title: p.title, description: p.description })); return [of('en'), of('ro')] }],
  ['src/ui/site/articles/index.ts', (m) => {
    const of = (l) => [m.ARTICLES[l].map(({ name, title, description, answer, body }) => ({ name, title, description, answer, body })), m.ARTICLES[l].flatMap((a) => m.SOURCES_OF(a, l).map((s) => s.where)), Object.values(m.TOPICS).map((p) => p[l === 'en' ? 1 : 0])]
    return [of('en'), of('ro')]
  }],
  ['src/ui/history/text.ts', (m) => [m.TEXT.en, m.TEXT.ro]],
  ['demo/seed.ts', (m) => [m.TEXT.en, m.TEXT.ro]],
]
/** Cât poate fi de lung: titlurile și descrierile paginilor, pentru motoarele de căutare. */
const MAX = { title: 65, description: 165 }

export async function collect() {
  const parts = Object.fromEntries(PARTS.map((p) => [p, {}]))
  const seen = new Map()
  const problems = []
  // Un text comun merge în partea pe care o încarcă toți cei care îl cer: aplicația are primele două,
  // demo-ul și `demo`, iar site-ul le are pe toate.
  const rank = (part) => ['aplicatie', 'unelte', 'demo', 'site', 'articole', 'istorie'].indexOf(part)
  const held = new Map()
  const add = (part, key, more, where) => {
    let s = seen.get(key)
    if (!s) { s = { en: more.en ?? key, ...more, where: [] }; seen.set(key, s) }
    else { if (more.forms) { s.forms = more.forms; s.roForms = more.roForms } if (more.max) s.max = Math.min(s.max ?? Infinity, more.max) }
    s.ro ??= more.ro
    const at = held.get(key)
    if (at === undefined || rank(part) < rank(at)) { if (at !== undefined) delete parts[at][key]; parts[part][key] = s; held.set(key, part) }
    if (s.where.length < 3 && !s.where.includes(where)) s.where.push(where)
  }
  const files = sources().sort((a, b) => PARTS.indexOf(partOf(a)) - PARTS.indexOf(partOf(b)))
  for (const file of files) {
    const src = readFileSync(path.join(ROOT, file), 'utf8')
    const picked = pickedNames(src)
    const line = (n) => `${file}:${src.slice(0, n.start).split('\n').length}`
    const code = (n) => src.slice(n.start, n.end).replace(/\s+/g, ' ').slice(0, 70)
    const marks = new Map()
    walk(parse(file, src), (node) => {
      // `rich(t(...), [bucăți], {valori})`: traducătorul vede ce stă în spatele fiecărui semn.
      if (node.type === 'CallExpression' && node.callee.name === 'rich') {
        const [text, list, values] = node.arguments
        const m = {}
        list?.elements?.forEach((e, i) => { m[`<${i + 1}>`] = code(e?.body ?? e) })
        for (const p of values?.properties ?? []) m[`{${p.key.name}}`] = code(p.value)
        marks.set(text, m)
      }
      const name = translator(node, src, picked)
      if (!name) return
      const args = node.arguments
      const values = (at) => Object.fromEntries((args[at]?.properties ?? []).map((p) => [`{${p.key.name ?? p.key.value}}`, code(p.value)]))
      if (name === 'many') {
        const [, ro1, ro, en1, en] = args.map(literal)
        if (en === undefined) { if (!LISTED.test(file)) problems.push(`${line(node)} many fără text scris întocmai`); return false }
        const full = (s) => (s.includes('{n}') ? s : `{n} ${s}`)
        add(partOf(file), full(en), { forms: { one: en1, other: full(en) }, roForms: { one: ro1, other: full(ro) }, marks: values(5) }, line(node))
        return false
      }
      if (name === 'titled') { if (literal(args[1]) !== undefined) add(partOf(file), literal(args[1]), { ro: literal(args[0]) }, line(node)); return false }
      const en = args[1]
      if (!en) return false
      if (!['Literal', 'TemplateLiteral', 'ArrayExpression', 'ObjectExpression'].includes(en.type) || (en.type === 'TemplateLiteral' && en.expressions.length)) {
        // O structură întreagă trece prin `pick`, iar textele ei sunt strânse din `LISTS`.
        const whole = code(node).startsWith('pick(') && LISTS.some(([f]) => f === file)
        if (!LISTED.test(file) && !whole) problems.push(`${line(node)} ${code(node)}`)
        return
      }
      const m = { ...values(2), ...marks.get(node) }
      // O valoare care apare într-o singură limbă e de obicei o frază lipită din bucăți.
      const [a, b] = [args[0], en].map((x) => [...new Set(literal(x)?.replace(/\{\{\w+\}\}/g, '').match(/\{\w+\}/g))].sort().join(' '))
      if (literal(args[0]) !== undefined && literal(en) !== undefined && a !== b) problems.push(`${line(node)} alte valori în română (${a}) decât în engleză (${b})`)
      for (const [e, r] of nodes(en, args[0])) if (isText(e)) add(partOf(file), e, { ro: r, ...(Object.keys(m).length && { marks: m }) }, line(node))
      return false
    })
  }
  // Modulele aduc și stiluri, care aici nu trebuie nimănui.
  const noCss = { name: 'no-css', enforce: 'pre', resolveId: (id) => (id.endsWith('.css') ? '\0gol' : undefined), load: (id) => (id === '\0gol' ? '' : undefined) }
  for (const [file, get] of LISTS) {
    if (!existsSync(path.join(ROOT, file))) continue
    let en, ro
    try {
      const { module } = await runnerImport(path.join(ROOT, file), { root: ROOT, logLevel: 'silent', configFile: false, plugins: [noCss] })
      ;[en, ro] = get(module)
    } catch (e) {
      problems.push(`${file}: textele nu s-au putut citi (${e.message.split('\n')[0]})`)
      continue
    }
    const skip = new Set(['id', 'key', 'slug', 'url', 'href', 'date', 'updated', 'topic', 'src', 'image', 'from', 'also', 'color', 'sources', 'code', 'anchor'])
    // `sources` e o listă de chei în articole, dar un titlu de capitol în istorie.
    if (file.includes('history')) skip.delete('sources')
    // În articole, `next` sunt cheile altor articole; în istorie e un capitol.
    else skip.add('next')
    const at = (x, key, path) => {
      if (typeof x === 'string') return
      if (Array.isArray(x)) return x.forEach((v, i) => at(v, key, path))
      if (x && typeof x === 'object' && !('$$typeof' in x)) for (const [k, v] of Object.entries(x)) at(v, k, path)
    }
    at(en)
    for (const [e, r] of pairs(en, ro, skip)) if (isText(e)) add(partOf(file), e, { ro: r }, file)
    if (file.endsWith('pages.ts')) for (const p of en) for (const k of ['title', 'description']) if (seen.has(p[k])) seen.get(p[k]).max = MAX[k]
  }
  for (const p of PARTS) parts[p] = Object.fromEntries(Object.entries(parts[p]).sort(([a], [b]) => a.localeCompare(b, 'en')))
  // `order`: cum apar în cod, ca vecinii să ajungă vecini și în fișierul traducătorului.
  return { parts, problems, order: [...seen.keys()] }
}

/** Traducerile unei limbi, din toate părțile la un loc: un text mutat dintr-o parte în alta nu se pierde. */
export function dictionary(code) {
  const out = {}
  for (const p of PARTS) {
    const f = path.join(DIR, code, `${p}.json`)
    if (existsSync(f)) Object.assign(out, JSON.parse(readFileSync(f, 'utf8')))
  }
  return out
}

export const KEPT = /(\{\{\w+\}\}|\{@?[\w:. -]*\}|<\/?\d+\/?>|\]\([^)\s]*\)|`[^`\n]*`|\[\[[^\]|\n<]+(?=[\]|])|https?:\/\/[\w./?=&%#~:-]*[\w/=&%#~-]|~\/(?:[\w./-]*[\w/-])?|#[\p{L}\p{M}\p{N}_][\p{L}\p{M}\p{N}_/-]*)/gu
// Pe paginile publice, `[[notița]]` și `#eticheta` sunt doar exemple, deci se traduc. În aplicație e o notiță adevărată.
// Tastatura germană are „Strg” în loc de „Ctrl”.
const shown = (s) => s.where?.length > 0 && s.where.every((w) => /^(src\/ui\/(site|history)\/|site\/app\/)/.test(w))
const marksOf = (s, free) => (s.match(KEPT) ?? []).map((m) => (m.startsWith('#') ? '#' : free && m.startsWith('[[') ? '[[' : free && /^`#[^`\s]+`$/.test(m) ? '`#`' : m.replace(/^`Strg\b/, '`Ctrl'))).filter((m) => !/^\{@/.test(m))
/** Spațiile de la capete țin de locul textului în pagină, nu de limbă. */
export const edged = (text, en) => en.match(/^\s*/)[0] + text.trim() + en.match(/\s*$/)[0]
const same = (a, b) => a.length === b.length && [...a].sort().join('\n') === [...b].sort().join('\n')
/** Formele de plural ale unei limbi și care dintre ele pot lipsi `{n}`, fiindcă se folosesc doar la 1. */
export function plurals(locale) {
  const rules = new Intl.PluralRules(locale)
  return rules.resolvedOptions().pluralCategories.map((c) => ({ form: c, one: [...Array(201).keys()].filter((n) => rules.select(n) === c).join() === '1' }))
}
/** Textul fără numele de produse, ca să se vadă dacă mai rămâne ceva de tradus. */
const BRANDS = new RegExp(`(?<!\\p{L})(?:${[...NAMES].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.+*?^$()|[\]{}\\]/g, '\\$&')).join('|')})(?!\\p{L})`, 'gu')
const unnamed = (s) => s.replace(BRANDS, ' ')
/** Ce nu e în regulă cu o traducere, sau `undefined`. */
/** Comenzile și opțiunile dintr-o listă aliniată, ca ajutorul din terminal: ele nu se traduc. */
const commands = (text) => (/^ {2}\S.* {3}/m.test(text) ? text.match(/((?<=^ {2})[a-z]+(?:, [a-z]+)?(?: [a-z|]+(?= {3}| [<[]))?|(?<= {2})[a-z]+(?= [<[]| {3}|$)|--[a-z-]+|\$[A-Z_]+)/gm) ?? [] : [])
export function wrong(value, source, locale) {
  const one = (text, en) => {
    if (typeof text !== 'string' || !text.trim()) return 'gol'
    if (text.includes('\u2014')) return 'liniuță lungă'
    if (text !== edged(text, en)) return 'alte spații la capete'
    if (/\{@/.test(text)) return 'semnul de context nu se copiază'
    if (!same(marksOf(text, shown(source)), marksOf(en, shown(source)))) return `alte semne decât în engleză: ${marksOf(en).join(' ') || 'niciunul'}`
    if (en.includes('\n') && text.split('\n').length !== en.split('\n').length) return 'alt număr de rânduri'
    const gone = commands(en).find((c) => !text.includes(c))
    if (gone) return `comanda „${gone}” nu se traduce`
    if ((en.match(/\*\*/g)?.length ?? 0) !== (text.match(/\*\*/g)?.length ?? 0)) return 'alte semne **'
    // `_cuvântul_` e cel subliniat în titlu (`Marked`): o pereche lipsă ar sublinia restul frazei.
    if ((en.match(/_/g)?.length ?? 0) !== (text.match(/_/g)?.length ?? 0)) return 'alte semne _ (ce e între ele se subliniază)'
    if (source.max && [...text].length > source.max) return `peste ${source.max} de semne`
  }
  if (value === true) return source.forms ? 'un plural are nevoie de toate formele' : undefined
  if (source.forms) {
    if (!value || typeof value !== 'object') return 'lipsesc formele de plural'
    for (const { form, one: single } of plurals(locale)) {
      const text = value[form]
      if (typeof text !== 'string' || !text.trim()) return `lipsește forma „${form}”`
      if (single && !text.includes('{n}')) continue
      const bad = one(text, source.forms.other)
      if (bad) return `${form}: ${bad}`
    }
    return
  }
  const bad = one(value, source.en)
  if (bad) return bad
  // Numele, comenzile și ce e format doar din semne pot fi la fel; restul se spune anume, cu `true`.
  if (value === source.en.replace(/\{@[^}]*\}/g, '') && !isCommand(source.en) && /\p{L}{2,}/u.test(unnamed(source.en.replace(KEPT, ' ')))) return 'la fel ca în engleză (pune `true` dacă e cu bună știință)'
}
/** Ce lipsește, ce e greșit și ce a rămas în plus într-o limbă. */
export function compare(parts, code, locale) {
  const have = dictionary(code)
  const missing = [], broken = [], keys = new Set()
  for (const p of PARTS) for (const [key, s] of Object.entries(parts[p])) {
    keys.add(key)
    if (!(key in have)) { missing.push({ part: p, key }); continue }
    const why = wrong(have[key], s, locale)
    if (why) broken.push({ part: p, key, why })
  }
  return { missing, broken, extra: Object.keys(have).filter((k) => !keys.has(k)), started: Object.keys(have).length > 0 }
}

/** Țările cu o singură limbă de bază. Elveția, Belgia, Canada și India lipsesc: acolo hotărăște `Accept-Language`. */
const COUNTRIES = { ro: 'RO|MD', es: 'ES|MX|AR|CO|CL|PE|VE|EC|GT|CU|BO|DO|HN|PY|SV|NI|CR|PA|UY|PR', pt: 'BR|PT|AO|MZ', fr: 'FR|MC|SN|CI', de: 'DE|AT|LI', it: 'IT|SM|VA', pl: 'PL', ru: 'RU|BY|KZ|KG', tr: 'TR', id: 'ID', ja: 'JP', ko: 'KR', zh: 'CN' }
/** `vercel.json` cu trimiterile și rescrierile pentru limbile date (fără engleză). Restul fișierului rămâne cum e. */
export function vercel(text, codes) {
  const to = (code, has, missing) => ({ source: '/', ...(missing && { missing: [{ type: 'cookie', key: 'limba' }] }), has: [has], destination: `/${code}`, permanent: false })
  const redirects = [
    ...codes.map((c) => to(c, { type: 'cookie', key: 'limba', value: c })),
    ...codes.filter((c) => COUNTRIES[c]).map((c) => to(c, { type: 'header', key: 'x-vercel-ip-country', value: `(${COUNTRIES[c]})` }, true)),
    ...codes.map((c) => to(c, { type: 'header', key: 'accept-language', value: `${c}.*` }, true)),
  ]
  const rewrites = [{ source: '/demo/((?!assets/).*)', destination: '/demo' }, ...codes.map((c) => ({ source: `/${c}/demo/(.*)`, destination: `/${c}/demo` }))]
  const line = (v) => (Array.isArray(v) ? `[${v.map(line).join(', ')}]` : v && typeof v === 'object' ? `{${Object.entries(v).map(([k, x]) => `${JSON.stringify(k)}: ${line(x)}`).join(', ')}}` : JSON.stringify(v))
  const block = (name, list, s) => s.replace(new RegExp(`"${name}": \\[\\n[\\s\\S]*?\\n  \\]`), () => `"${name}": [\n${list.map((x) => `    ${line(x)}`).join(',\n')}\n  ]`)
  return block('rewrites', rewrites, block('redirects', redirects, text))
}
