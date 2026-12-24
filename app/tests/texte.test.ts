// Prinde textele românești lăsate în afara perechii `t('română', 'English')`.
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { parseSync } from 'vite'
import { expect, test } from 'vitest'

const ROOT = path.join(import.meta.dirname, '..')
const DIRS = ['src/ui', 'src/app/(app)', 'src/app/api', 'src/core', 'src/server', 'cli', 'mcp']
const SKIP = [
  // Paginile publice au limba lor.
  'src/ui/site/', 'src/ui/history/', 'src/ui/start.tsx', 'src/ui/public.ts', 'src/ui/root.tsx',
  // Cererea către asistent rămâne în română: îi spune să scrie în limba documentelor.
  'src/core/wiki.ts',
  // Codurile limbilor și regula pluralului românesc.
  'src/core/lang.ts',
]
/** Ce e pe disc sau e valoare internă rămâne în română, cu bună știință. */
const KEPT = /^(Notițe|Planșe|Zile|Fișiere|Surse|Conversații|Wiki|Română|Eu|nouă|adusă la zi|neschimbată|păstrată cum ai lăsat-o|greșeală|oprit|gata|merge|notiță|zi|planșă|conversație|sursă|Originale|șablon|\??tot|tf:harta|sursa:|de_la:|pana_la:)$/
const RO = /[ăâîșțĂÂÎȘȚ]|(^|[^\p{L}-])(nu|sunt|este|pentru|din|cu|sau|care|mai|fost|dosar|notite|planse|gunoi|cauta|adauga|salvat|deschide|deschis|nimic|alege|pune|acum|azi|toate|tot|nou|sterge|muta|leaga|legat|legate|scrie|vezi|alte|alt|gol|goale|zi|luna|ce|de|la|in|un|o mie|lui|tale|ta|zile|merge|oprit|pornit|imagine|imagini|fisier|fisiere|harta|surse|sursa|adus|aduse|citite|rand|pas)($|[^\p{L}-])/iu

const files = DIRS.flatMap((d) => (readdirSync(path.join(ROOT, d), { recursive: true }) as string[]).map((f) => `${d}/${f.replaceAll('\\', '/')}`))
  .filter((f) => /\.tsx?$/.test(f) && !SKIP.some((s) => f.startsWith(s)))

type Node = { type: string; start: number; [k: string]: unknown }

function leftovers(file: string) {
  const src = readFileSync(path.join(ROOT, file), 'utf8')
  const picked = new Set([...src.matchAll(/const (\w+) = pick\(/g)].map((m) => m[1]))
  const paired = (callee: Node) => {
    const name = src.slice(callee.start, callee.end as number)
    return ['t', 'tr', 'duo', 'many', 'titled'].includes(name) || picked.has(name) || name.startsWith('pick(')
  }
  const out: string[] = []
  const walk = (n: unknown) => {
    if (Array.isArray(n)) return n.forEach(walk)
    if (!n || typeof n !== 'object') return
    const node = n as Node
    if (node.type === 'CallExpression' && paired(node.callee as Node)) return
    // Traducerea editorului: se folosește doar când limba e româna.
    if (node.type === 'VariableDeclarator' && (node.id as { name?: string }).name === 'RO') return
    // Primul argument e numele uneltei MCP, care nu se traduce.
    if (node.type === 'CallExpression' && ['tool', 'prompt'].includes((node.callee as { name?: string }).name ?? '')) return walk((node.arguments as unknown[]).slice(1))
    const value = node.type === 'Literal' || node.type === 'JSXText' ? node.value : node.type === 'TemplateElement' ? (node.value as { raw: string }).raw : ''
    const text = typeof value === 'string' && !('regex' in node) ? value.trim() : ''
    // `// ro` pe rând: text românesc care trebuie să rămână (o cale, un format de fișier).
    if (text && RO.test(text.replace(/\balt="/g, '')) && !KEPT.test(text) && !/^\/[\w#/-]*$|^(notite|planse)$/.test(text)) {
      const line = src.slice(0, node.start).split('\n').length
      if (!/\/\/ ro\b/.test(src.split('\n')[line - 1])) out.push(`${file}:${line} ${text.slice(0, 70).replace(/\n/g, ' ')}`)
    }
    for (const [k, v] of Object.entries(node)) if (k !== 'type') walk(v)
  }
  const parsed = parseSync(file, src)
  expect(parsed.errors, file).toEqual([])
  walk(parsed.program)
  return out
}

test('niciun text românesc fără pereche în engleză', () => {
  expect(files.length).toBeGreaterThan(50)
  expect(files.flatMap(leftovers)).toEqual([])
})
