import { expect, test } from 'vitest'
import { TEXT } from '../src/ui/history/text'
import { COMMANDS, PROMPT, SITE } from '../src/ui/public'
import { ARTICLES, type Article, SOURCES_OF } from '../src/ui/site/articles'
import { CITED } from '../src/ui/site/articles/sources'
import { CHOOSE, OFFICIAL, ROWS } from '../src/ui/site/compare'
import { ALL } from '../src/ui/site/faq'
import { HELP } from '../src/ui/site/help'
import { LICENCE, PRIVACY } from '../src/ui/site/legal'
import { find, pages } from '../src/ui/site/pages'
import { type Block, plain } from '../src/ui/site/rich'

const text = (b: Block): string => (typeof b === 'string' ? b : 'h' in b ? b.h : 'sample' in b ? b.sample + ' ' + (b.caption ?? '') : 'table' in b ? b.table.flat().join(' ') : ('list' in b ? b.list : b.steps).join(' '))
const LANGS = ['ro', 'en'] as const
const whole = (a: Article) => [a.answer, ...a.body.map(text)].join(' ')

test.each(LANGS.flatMap((l) => ARTICLES[l].map((a) => [l, a.key, a] as const)))('%s %s: lungime, surse și legături', (l, key, a) => {
  const words = plain(whole(a)).split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length
  expect(words).toBeGreaterThanOrEqual(600)
  expect(words).toBeLessThanOrEqual(1000)
  // Fiecare sursă din listă e citată în text și invers.
  const cited = new Set([...whole(a).matchAll(/\]\(#([\w-]+)\)/g)].map((m) => m[1]))
  expect([...cited].sort()).toEqual([...a.sources].sort())
  expect(SOURCES_OF(a, l).every((s) => s.url.startsWith('https://') && s.by && s.title && s.where)).toBe(true)
  expect(a.next.length).toBeGreaterThan(0)
  for (const n of a.next) expect(ARTICLES[l].some((x) => x.key === n) && n !== key).toBe(true)
  expect(whole(a)).toMatch(/\]\(\/(?!blog)/)
  expect(find('/blog/' + key, l)).toMatchObject({ description: a.description, date: a.updated ?? a.date })
})
test('nicio sursă fără articol și fiecare sursă din comparație e folosită', () => {
  expect(Object.keys(CITED).filter((id) => !ARTICLES.ro.some((a) => (a.sources as string[]).includes(id)))).toEqual([])
  const used = new Set(ROWS('ro').flatMap((r) => r.cells.map((c) => c.from)))
  expect(Object.keys(OFFICIAL).filter((id) => !used.has(id as keyof typeof OFFICIAL))).toEqual([])
})
test('fiecare pagină are nume, adresă și imagine unice', () => {
  const all = [...pages('en'), ...pages('ro')]
  for (const f of ['path', 'title', 'description', 'image'] as const) expect(new Set(all.map((p) => p[f])).size, f).toBe(all.length)
})
test('fără liniuța lungă, fără urme din varianta cloud și fără promisiuni pe care nu le putem ține', () => {
  const all = JSON.stringify([ARTICLES, CITED, OFFICIAL, ...LANGS.map((l) => [ALL(l), HELP(l), PRIVACY(l), LICENCE(l), ROWS(l), CHOOSE(l)]), pages('en'), pages('ro'), TEXT.ro.next, TEXT.en.next])
  expect(all).not.toMatch(/\u2014/)
  expect(all).not.toMatch(/firebase|google login|cont nou|parola contului|abonament|în curând|coming soon|100% sigur|nimeni nu are acces/i)
})
test('promptul trimite la pașii de instalare', () => {
  expect(PROMPT.en).toContain(SITE + '/install.md')
  expect(PROMPT.ro).toContain(SITE + '/ro/install.md')
  expect(COMMANDS.join(' ')).toBe('npm install -g thinkfold thinkfold setup')
})
