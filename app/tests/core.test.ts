import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkStringify from 'remark-stringify'
import { unified } from 'unified'
import { describe as group, expect, it } from 'vitest'
import { boardText, describe, extractLinks, nameProblem, retarget, retitle, splitDoc, trimEnd } from '../src/core/doc'
import { around, backlinks, edgesOf, matchNames, resolver } from '../src/core/graph'
import { wikiRemark } from '../src/core/wiki-remark'

const note = (name: string, text: string, mtime = 0) => describe(`Notițe/${name}.md`, text, mtime)

group('legături', () => {
  it('găsește ținte, alias și planșe, dar nu în cod', () => {
    expect(extractLinks('a [[Somn]] b [[Repetiție|repet]] ![[Curbă.excalidraw]] `[[nu]]`\n```\n[[nici]]\n```\n[[Da]]')).toEqual(['Somn', 'Repetiție', 'Curbă.excalidraw', 'Da'])
  })
  it('un bloc de cod neterminat acoperă până la final', () => {
    expect(extractLinks('[[Da]]\n```\n[[nu]]')).toEqual(['Da'])
  })
  it('schimbă doar ținta', () => {
    const t = 'x [[Somn]] [[Somn|odihnă]] [[Somn#Ore]] `[[Somn]]` [[Somnoros]] ![[Somn.excalidraw]]'
    expect(retarget(t, (x) => /^Somn(#|$)/.test(x), 'Odihnă')).toBe('x [[Odihnă]] [[Odihnă|odihnă]] [[Odihnă#Ore]] `[[Somn]]` [[Somnoros]] ![[Somn.excalidraw]]')
  })
  it('un nume cu $ nu strică înlocuirea', () => {
    expect(retarget('[[A]]', () => true, "$& $1 $'")).toBe("[[$& $1 $']]")
    expect(retitle('# A\n\nx', 'A', '$& B')).toBe('# $& B\n\nx')
  })
})

group('titlu și antet', () => {
  it('ține deoparte antetul și titlul repetat, literal', () => {
    const t = '---\naliases: ["Un somn"]\n---\n\n# Somn\n\nText.\n'
    const p = splitDoc(t, 'Somn')
    expect(p.body).toBe('Text.\n')
    expect(p.head + p.body).toBe(t)
    expect(retitle(t, 'Somn', 'Odihnă')).toBe(t.replace('# Somn', '# Odihnă'))
  })
  it('un alt titlu rămâne în text', () => {
    expect(splitDoc('# Altceva\n\nx', 'Somn')).toEqual({ head: '', body: '# Altceva\n\nx' })
  })
  it('o linie --- din text nu e antet', () => {
    expect(splitDoc('a\n---\nb\n---\n', 'x').head).toBe('')
  })
  it('refuză nume care ar ieși din folder', () => {
    for (const n of ['', '../x', 'a/b', '.ascuns', 'a]b', 'a|b']) expect(nameProblem(n)).toBeTruthy()
    expect(nameProblem('Pâine cu maia (2)')).toBeNull()
  })
})

group('graf', () => {
  const items = [
    note('De ce uităm', 'Vezi [[somn]] și [[Repetiție]] și [[Lipsă]]. [[De ce uităm]]'),
    note('Somn', 'Înapoi la [[De ce uităm]].'),
    note('Repetiție', '---\naliases: [recapitulare]\n---\nx'),
    note('Chitară', 'Acorduri, [[recapitulare]].'),
    describe('Planșe/Somn.excalidraw', JSON.stringify({ elements: [{ type: 'text', text: '[[Chitară]]' }, { type: 'text', text: '[[Somn]]', isDeleted: true }] }), 0),
  ]
  it('rezolvă fără majuscule, după alias și după extensie', () => {
    const r = resolver(items)
    expect(r('SOMN')?.path).toBe('Notițe/Somn.md')
    expect(r('Somn.excalidraw')?.kind).toBe('board')
    expect(r('Recapitulare')?.name).toBe('Repetiție')
    expect(r('Lipsă')).toBeUndefined()
  })
  it('o pereche apare o singură dată, fără bucle', () => {
    expect(edgesOf(items)).toHaveLength(4)
    expect(backlinks(items, 'Notițe/Repetiție.md').map((i) => i.name).sort()).toEqual(['Chitară', 'De ce uităm'])
    expect(around(items, 'Notițe/De ce uităm.md').nodes.map((n) => n.name).sort()).toEqual(['Repetiție', 'Somn'])
  })
  it('citește textul planșei și ignoră ce e șters', () => {
    expect(items[4].links).toEqual(['Chitară'])
    expect(boardText('stricat')).toBe('')
  })
  it('nu lasă rânduri goale la sfârșit', () => {
    expect(trimEnd('unu\n\n<br />\n\n<br />\n')).toBe('unu\n')
    expect(trimEnd('<br />\n')).toBe('')
    expect(trimEnd('unu\n\n<br />\n\ndoi\n')).toBe('unu\n\n<br />\n\ndoi\n')
  })
  it('adună sarcinile nebifate', () => {
    expect(note('X', '- [ ] unu [[Somn|somn]]\n- [x] gata\n```\n- [ ] cod\n```').todos).toEqual([{ at: 0, text: 'unu somn' }])
  })
  it('caută nume fără diacritice', () => {
    expect(matchNames(items, 'chitara').map((i) => i.name)).toEqual(['Chitară'])
  })
})

group('markdown dus și întors', () => {
  const md = unified().use(remarkParse).use(remarkGfm).use(wikiRemark as never).use(remarkStringify, { bullet: '-' })
  it.each([
    'Vezi [[Somn]] și [[Repetiție|repetiția]].\n',
    '**[[Somn]]** și ![[Curbă.excalidraw]]\n',
    '| a             | b |\n| ------------- | - |\n| [[Somn\\|zzz]] | c |\n',
    '- [[a_b_c]]\n- [[Pâine (2)]]\n',
    '`[[cod]]`\n',
  ])('%j', (s) => expect(String(md.processSync(s))).toBe(s))
})

it('numele merg și pe Windows', () => {
  for (const n of ['CON', 'nul.txt', 'Etc.', 'com1']) expect(nameProblem(n), n).toBeTruthy()
  for (const n of ['Console', 'Com10', 'v1.2']) expect(nameProblem(n), n).toBeNull()
})
