// Trece codul la forma pe care o pot traduce și alte limbi. Se poate rula iar: ce e deja trecut rămâne neatins.
// `t(`a ${x}`, `b ${x}`)` → `t('a {x}', 'b {x}', { x })`; frazele lipite din bucăți → o singură frază cu semne,
// desenată de `rich` (`ui/marks.tsx`); `+` peste un text → o frază cu `{valori}`. Ce nu poate face, scrie la sfârșit.
// Cu `--check` nu scrie nimic, doar spune ce ar mai fi de trecut: așa prinde testul o frază lipită nouă.
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { ROOT, collect, literal, parse, pickedNames, sources, translator, walk } from './limbi-lib.mjs'

/** Elemente care stau într-o frază. Cu altceva fraza se termină. */
const INLINE = new Set(['a', 'b', 'i', 'em', 'u', 'strong', 'span', 'code', 'kbd', 'br', 'time', 'small', 'sup', 'mark', 'cite', 's', 'Link', 'Out', 'Under', 'Rays', 'Star', 'FakeQr', 'GitHubMark'])
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }
const quote = (s) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n')}'`
const hasLetters = (s) => /\p{L}/u.test(s)

/** Textul dintre elemente, cum îl vede React: rândurile se taie și se lipesc cu un spațiu. */
function jsxText(raw) {
  const lines = raw.split(/\r\n|\n|\r/)
  const last = Math.max(0, lines.findLastIndex((l) => /[^ \t]/.test(l)))
  return lines.map((l, i) => {
    let x = l.replace(/\t/g, ' ')
    if (i) x = x.replace(/^ +/, '')
    if (i < lines.length - 1) x = x.replace(/ +$/, '')
    return x && i !== last ? x + ' ' : x
  }).join('').replace(/&(\w+);/g, (m, e) => ENTITIES[e] ?? m)
}

function convert(file) {
  let src = readFileSync(path.join(ROOT, file), 'utf8')
  const before = src
  for (let pass = 0; pass < 6; pass++) {
    let changed = false
    for (const step of [jsxArgs, lists, runs, templates, joins]) {
      const edits = []
      const ctx = context(file, src)
      step(ctx, (node, text) => { if (!edits.some((e) => node.start < e.end && e.start < node.end)) edits.push({ start: node.start, end: node.end, text }) })
      if (!edits.length) continue
      for (const e of edits.sort((a, b) => b.start - a.start)) src = src.slice(0, e.start) + e.text + src.slice(e.end)
      changed = true
    }
    if (!changed) break
  }
  // Și după o unire de ramuri poate rămâne un `rich` fără import, deci se caută în tot fișierul, nu doar în ce s-a trecut acum.
  const lacks = /\brich\(/.test(src) && !/import \{[^}]*\brich\b[^}]*\} from|function rich\b/.test(src)
  if (src === before && !lacks) return false
  if (lacks) {
    const rel = path.relative(path.dirname(file), 'src/ui/marks').replaceAll('\\', '/')
    const line = `import { rich } from '${rel.startsWith('.') ? rel : './' + rel}'\n`
    const last = parse(file, src).body.filter((n) => n.type === 'ImportDeclaration').at(-1)
    src = last ? src.slice(0, last.end) + '\n' + line.trimEnd() + src.slice(last.end) : line + src
  }
  if (!check) writeFileSync(path.join(ROOT, file), src)
  return true
}

function context(file, src) {
  const program = parse(file, src)
  const picked = pickedNames(src)
  const icons = new Set(program.body.filter((n) => n.type === 'ImportDeclaration' && n.source.value === 'lucide-react').flatMap((n) => n.specifiers.map((s) => s.local.name)))
  const code = (n) => src.slice(n.start, n.end)
  const is = (node) => { const name = node && translator(node, src, picked); return name && name !== 'many' && name !== 'titled' ? name : undefined }
  const hasT = (node) => { let found = false; walk(node, (n) => { if (translator(n, src, picked)) found = true; return !found }); return found }
  const hasJsx = (node) => { let found = false; walk(node, (n) => { if (n.type === 'JSXElement' || n.type === 'JSXFragment') found = true; return !found }); return found }
  return { file, src, program, code, is, hasT, hasJsx, icons }
}

/** Numele valorilor dintr-o frază: aceeași expresie primește același nume în română și în engleză. */
function namer(ctx) {
  const names = new Map()
  const guess = (e) => e.type === 'Identifier' ? e.name
    : e.type === 'MemberExpression' ? (e.computed || e.property.name === 'length' ? guess(e.object) : e.property.name)
    : e.type === 'CallExpression' ? (e.callee.object?.name === 'Math' ? guess(e.arguments[0]) : e.callee.type === 'MemberExpression' ? guess(e.callee.object) : e.arguments.length === 1 ? guess(e.arguments[0]) : guess(e.callee))
    : e.type === 'BinaryExpression' || e.type === 'LogicalExpression' ? guess(e.left)
    : e.type === 'ConditionalExpression' ? guess(e.consequent)
    : e.type === 'ChainExpression' || e.type === 'TSNonNullExpression' ? guess(e.expression) : 'x'
  return {
    name(expr, given) {
      const code = ctx.code(expr)
      if (!names.has(code)) {
        let base = given ?? guess(expr).replace(/\W/g, '')
        if (base === 'n' || base === 't') base = 'num'
        let name = base
        for (let i = 2; [...names.values()].includes(name); i++) name = base + i
        names.set(code, name)
      }
      return names.get(code)
    },
    object(used) {
      const all = [...names].filter(([, name]) => !used || used.has(name))
      return all.length ? `{ ${all.map(([code, name]) => (code === name ? name : `${name}: ${code}`)).join(', ')} }` : ''
    },
  }
}
/** Un text sau un șablon, ca frază cu `{nume}`. */
function sentence(node, names) {
  if (literal(node) !== undefined) return literal(node)
  if (node?.type !== 'TemplateLiteral') return
  return node.quasis.map((q, i) => {
    const e = node.expressions[i]
    return q.value.cooked + (e ? literal(e) ?? `{${names.name(e)}}` : '')
  }).join('')
}
const call = (name, ro, en, values) => `${name}(${quote(ro)}, ${quote(en)}${values ? `, ${values}` : ''})`

/* ---------- bucățile unei fraze ---------- */

/** Ce e un copil într-o frază: text, valoare, element cu text sau element întreg. `null` taie fraza. */
function piece(ctx, child, mode, names) {
  if (child.type === 'JSXText') return { kind: 'text', s: [jsxText(child.value), jsxText(child.value)] }
  if (child.type === 'JSXExpressionContainer') {
    const e = child.expression
    if (e.type === 'JSXEmptyExpression') return { kind: 'text', s: ['', ''] }
    const lit = literal(e)
    if (lit !== undefined) return { kind: 'text', s: [lit, lit] }
    if (ctx.is(e)) {
      const [ro, en, values] = e.arguments
      if (literal(ro) === undefined && ro?.type !== 'TemplateLiteral') return null
      const own = new Map((values?.properties ?? []).map((p) => [p.key.name, names.name(p.value, p.key.name)]))
      const rename = (s) => s.replace(/\{(\w+)\}/g, (m, k) => (own.has(k) ? `{${own.get(k)}}` : m))
      const a = sentence(ro, names), b = sentence(en, names)
      return a === undefined || b === undefined ? null : { kind: 't', name: ctx.code(e.callee), s: [rename(a), rename(b)] }
    }
    if (ctx.hasT(e) || ctx.hasJsx(e) && !(e.type === 'CallExpression')) return null
    const name = names.name(e)
    return { kind: 'value', s: [`{${name}}`, `{${name}}`] }
  }
  if (child.type !== 'JSXElement') return null
  const tag = ctx.code(child.openingElement.name)
  const empty = !child.children.length
  if (!INLINE.has(tag) && !ctx.icons.has(tag) && !(mode === 'fragment' && tag === 'button')) return null
  const text = () => { let found = false; walk(child.children, (n) => { if (n.type === 'JSXText' && hasLetters(n.value)) found = true }); return found }
  const translated = ctx.hasT(child.children)
  // Într-o frază lipită, ce nu trece prin `t` rămâne cum e; într-un fragment tradus, tot textul e de tradus.
  if (empty || (!translated && (mode === 'run' || tag === 'code' || tag === 'kbd' || !text()))) {
    const only = child.children.length === 1 && child.children[0].type === 'JSXText' ? child.children[0].value : undefined
    return { kind: 'atom', tag, empty, code: ctx.code(child), head: only && ctx.code(child.openingElement), tail: only && ctx.code(child.closingElement), only }
  }
  const inside = child.children.map((c) => piece(ctx, c, mode, names))
  if (inside.some((p) => !p)) return null
  return { kind: 'wrap', tag, head: ctx.code(child.openingElement), tail: ctx.code(child.closingElement), inside }
}
const textual = (p) => p.kind === 't' || (p.kind === 'text' && p.s.some(hasLetters)) || (p.kind === 'wrap' && p.inside.some(textual))
const translatedIn = (p) => p.kind === 't' || (p.kind === 'wrap' && p.inside.some(translatedIn))
const blank = (p) => p.kind === 'text' && !p.s.some((s) => s.trim())

/** Fraza în română (0) și în engleză (1), cu semne numerotate în ordinea din română. */
function compose(pieces, mode) {
  const parts = [], atoms = []
  const out = [0, 1].map(() => '')
  const add = (list) => {
    for (const p of list) {
      if (p.kind === 'wrap' || p.kind === 'atom') {
        const code = p.kind === 'wrap' ? `(c) => ${p.head}{c}${p.tail}` : `() => ${p.code}`
        parts.push(code)
        const i = parts.length
        if (p.kind === 'atom') { atoms[i - 1] = p; out[0] += `<${i}/>`; out[1] += `<${i}/>`; continue }
        out[0] += `<${i}>`; out[1] += `<${i}>`
        add(p.inside)
        out[0] += `</${i}>`; out[1] += `</${i}>`
      } else { out[0] += p.s[0]; out[1] += p.s[1] }
    }
  }
  add(pieces)
  return { ro: out[0], en: out[1], parts, atoms }
}
function emit(ctx, pieces, name, names) {
  const { ro, en, parts } = compose(pieces)
  const used = new Set([...(ro + en).matchAll(/\{(\w+)\}/g)].map((m) => m[1]))
  const values = names.object(used)
  if (!parts.length && !values) return call(name, ro, en)
  return `rich(${call(name, ro, en)}, [${parts.join(', ')}]${values ? `, ${values}` : ''})`
}

/* ---------- pașii ---------- */

/** Aceeași bucată cu alt exemplu în ea (`[[Nume]]`, `[[Name]]`): semnele de la capete rămân, cuvântul trece prin `t`. */
function local(ro, en) {
  if (!ro.only || !en.only || ro.head !== en.head) return
  const edge = /^([^\p{L}{}]*)([^{}]*?)([^\p{L}{}]*)$/u
  const a = ro.only.match(edge), b = en.only.match(edge)
  if (!a || !b || a[1] !== b[1] || a[3] !== b[3] || !a[2] || !b[2]) return
  const around = (x) => (/[{}<>]/.test(x) ? `{${quote(x)}}` : x)
  return `() => ${ro.head}${around(a[1])}{t(${quote(a[2])}, ${quote(b[2])})}${around(a[3])}${ro.tail}`
}

/** `t(<>…</>, <>…</>)` și `pick(…)(<>…</>, <>…</>)`: fragmentele devin o frază cu semne. */
function jsxArgs(ctx, edit) {
  walk(ctx.program, (node, parent) => {
    if (!ctx.is(node)) return
    const [ro, en] = node.arguments
    if (![ro, en].some((a) => a?.type === 'JSXFragment' || a?.type === 'JSXElement')) return
    const names = namer(ctx)
    const side = (a) => {
      if (literal(a) !== undefined) return { s: literal(a), parts: [], atoms: [] }
      const kids = a.type === 'JSXFragment' ? a.children : [a]
      const pieces = kids.map((c) => piece(ctx, c, 'fragment', names))
      if (pieces.some((p) => !p)) return
      const made = compose(pieces.map((p) => (p.s ? { ...p, s: [p.s[0], p.s[0]] } : p)))
      return { s: made.ro, parts: made.parts, atoms: made.atoms }
    }
    const a = side(ro), b = side(en)
    if (!a || !b) return
    // Semnele din engleză iau numerele bucăților la fel din română.
    const left = a.parts.map((p, i) => [p, i + 1])
    const same = (x, y) => x === y || x.slice(0, x.indexOf('{c}') + 1 || x.length) === y.slice(0, y.indexOf('{c}') + 1 || y.length)
    const take = (at) => { const [, n] = left[at]; left[at] = []; return n }
    const map = b.parts.map((p, i) => {
      const at = left.findIndex(([x]) => x && same(x, p))
      if (at >= 0) return take(at)
      for (const [j, [x]] of left.entries()) {
        const code = x && a.atoms[j] && b.atoms[i] && local(a.atoms[j], b.atoms[i])
        if (code) { a.parts[j] = code; return take(j) }
      }
      return 0
    })
    if (map.includes(0)) return
    const english = b.s.replace(/<(\/?)(\d+)(\/?)>/g, (_, x, n, y) => `<${x}${map[n - 1]}${y}>`)
    const text = call(node.callee.type === 'Identifier' ? node.callee.name : 't', a.s, english)
    if (!a.parts.length) return edit(node, text)
      const container = parent?.type === 'JSXExpressionContainer'
    edit(node, `rich(${text}, [${a.parts.join(', ')}]${names.object() ? `, ${names.object()}` : ''})`)
    return container ? false : undefined
  })
}

/** `t([…], […])` cu șabloane sau elemente în listă: câte un `t` pentru fiecare loc. */
function lists(ctx, edit) {
  walk(ctx.program, (node) => {
    if (!ctx.is(node)) return
    const [ro, en] = node.arguments
    if (ro?.type !== 'ArrayExpression' || en?.type !== 'ArrayExpression') return
    let needs = false
    walk([ro, en], (n) => { if ((n.type === 'TemplateLiteral' && n.expressions.length) || n.type === 'JSXElement' || n.type === 'JSXFragment') needs = true })
    if (!needs) return
    const name = ctx.code(node.callee)
    const pair = (a, b) => {
      if (a.type === 'ArrayExpression' && b.type === 'ArrayExpression' && a.elements.length === b.elements.length) return `[${a.elements.map((x, i) => pair(x, b.elements[i])).join(', ')}]`
      const text = (x) => literal(x) !== undefined || x.type === 'TemplateLiteral' || x.type === 'JSXElement' || x.type === 'JSXFragment'
      if (text(a) && text(b)) return ctx.code(a) === ctx.code(b) ? ctx.code(a) : `${name}(${ctx.code(a)}, ${ctx.code(b)})`
      return ctx.code(a)
    }
    edit(node, pair(ro, en))
    return false
  })
}

/** Elemente cu text și `{t()}` alăturate: o singură frază. */
function runs(ctx, edit) {
  walk(ctx.program, (node) => {
    if (node.type !== 'JSXElement' && node.type !== 'JSXFragment') return
    const names = () => namer(ctx)
    let at = 0
    const kids = node.children
    let taken = false
    while (at < kids.length) {
      const n = names()
      const found = []
      let end = at
      for (; end < kids.length; end++) { const p = piece(ctx, kids[end], 'run', n); if (!p) break; found.push({ p, node: kids[end] }) }
      // Ornamentele de la capete rămân în afara frazei.
      let from = 0, to = found.length
      while (from < to && (blank(found[from].p) || found[from].p.kind === 'atom')) from++
      while (to > from && (blank(found[to - 1].p) || found[to - 1].p.kind === 'atom')) to--
      const run = found.slice(from, to)
      const pieces = run.map((x) => x.p)
      // Iconițe puse fiecare în fața unui cuvânt sunt o listă, nu o frază.
      const list = pieces.some((p) => p.kind === 'atom') && pieces.every((p) => p.kind === 't' || blank(p) || (p.kind === 'atom' && p.empty && p.tag !== 'br'))
      // Elemente vecine fără text între ele (două butoane, titlu și explicație) nu sunt o frază.
      const apart = pieces.every((p) => p.kind === 'wrap' || p.kind === 'atom' || (p.kind === 'text' && !p.s.some(Boolean)))
      if (run.length && pieces.filter(textual).length >= 2 && pieces.some(translatedIn) && !list && !apart) {
        const fresh = names()
        const again = run.map((x) => piece(ctx, x.node, 'run', fresh))
        const first = pieces.find((p) => p.kind === 't') ?? pieces.find((p) => p.kind === 'wrap').inside.find((p) => p.kind === 't')
        const name = first?.name ?? 't'
        const start = run[0].node.start, stop = run.at(-1).node.end
        // Un spațiu de la capăt ținea de textul de dinainte sau de după.
        const lead = /^\s*\n/.test(ctx.src.slice(start, stop)) ? ctx.src.slice(start, stop).match(/^\s*/)[0] : ''
        const tail = /\n\s*$/.test(ctx.src.slice(start, stop)) ? ctx.src.slice(start, stop).match(/\s*$/)[0] : ''
        const trimmed = again.map((p, i) => (p.kind === 'text' && (i === 0 || i === again.length - 1) && lead + tail ? { ...p, s: p.s.map((s) => (i ? s.trimEnd() : s.trimStart())) } : p))
        edit({ start, end: stop }, `${lead}{${emit(ctx, trimmed, name, fresh)}}${tail}`)
        taken = true
      }
      at = Math.max(end, at) + 1
    }
    return taken ? false : undefined
  })
}

/** Șabloanele din `t`, și `many` din șabloane. */
function templates(ctx, edit) {
  walk(ctx.program, (node) => {
    if (!ctx.is(node)) return
    const [ro, en, given] = node.arguments
    if (![ro, en].some((a) => a?.type === 'TemplateLiteral' && a.expressions.length)) return
    const isText = (a) => a && (literal(a) !== undefined || a.type === 'TemplateLiteral')
    if (!isText(ro) || !isText(en) || given) return
    const many = (a) => (a.type === 'TemplateLiteral' ? a.expressions.filter((e) => e.type === 'CallExpression' && e.callee.name === 'many') : [])
    const a = many(ro), b = many(en)
    const names = namer(ctx)
    // O numărătoare în mijlocul frazei: fraza întreagă ia toate formele de plural.
    if (a.length === 1 && b.length === 1 && ctx.code(a[0].arguments[0]) === ctx.code(b[0].arguments[0])) {
      const fill = (t, m, noun, counted) => t.quasis.map((q, i) => {
        const e = t.expressions[i]
        if (!e) return q.value.cooked
        if (e !== m) return q.value.cooked + `{${names.name(e)}}`
        const word = literal(m.arguments[noun])
        return q.value.cooked + (counted && !word.includes('{n}') ? `{n} ${word}` : word)
      }).join('')
      const forms = [fill(ro, a[0], 1), fill(ro, a[0], 2, true), fill(en, b[0], 3), fill(en, b[0], 4, true)]
      const values = names.object()
      return edit(node, `many(${ctx.code(a[0].arguments[0])}, ${forms.map(quote).join(', ')}${values ? `, ${values}` : ''})`)
    }
    const x = sentence(ro, names), y = sentence(en, names)
    edit(node, call(ctx.code(node.callee), x, y, names.object()))
    return false
  })
}

/** `t('A: ', 'A: ') + x` → `t('A: {x}', 'A: {x}', { x })`: limbile pun valoarea unde vor. */
function joins(ctx, edit) {
  walk(ctx.program, (node) => {
    if (node.type !== 'BinaryExpression' || node.operator !== '+') return
    const all = []
    const flat = (n) => (n.type === 'BinaryExpression' && n.operator === '+' ? (flat(n.left), flat(n.right)) : all.push(n))
    flat(node)
    const translated = all.filter((x) => ctx.is(x))
    if (!translated.length || all.some((x) => !ctx.is(x) && ctx.hasT(x))) return
    if (!all.some((x) => !ctx.is(x) && literal(x) === undefined)) return
    if (!translated.some((x) => { const s = literal(x.arguments[1]) ?? x.arguments[1]?.quasis?.[0]?.value.cooked; return s && hasLetters(s) && !s.startsWith('/') })) return
    const names = namer(ctx)
    const sides = [0, 1].map((i) => all.map((x) => {
      if (ctx.is(x)) {
        const [, , values] = x.arguments
        for (const p of values?.properties ?? []) names.name(p.value, p.key.name)
        return sentence(x.arguments[i], names)
      }
      return sentence(x, names) ?? `{${names.name(x)}}`
    }))
    if (sides.flat().some((s) => s === undefined)) return
    edit(node, call(ctx.code(translated[0].callee), sides[0].join(''), sides[1].join(''), names.object()))
    return false
  })
}

const check = process.argv.includes('--check')
const changed = sources().filter(convert)
console.log(`${check ? 'De trecut' : 'Trecute'}: ${changed.length} fișiere.${check && changed.length ? `\n  ${changed.join('\n  ')}` : ''}`)
if (check && changed.length) process.exitCode = 1
const { problems } = await collect()
console.log(problems.length ? `De trecut de mână (${problems.length}):\n  ${problems.join('\n  ')}` : 'Nimic de trecut de mână.')
