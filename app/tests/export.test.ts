import { strFromU8, unzipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { type Load, boardHtml, bundle, exportNote, safeHref, sizeOf } from '../src/core/export'

// Cel mai mic PNG adevărat, de 1 pe 1.
const PNG = Uint8Array.from(atob('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='), (c) => c.charCodeAt(0))
const load: Load = async (r) => (r.kind === 'image' && r.target === 'Fișiere/a.png' ? { data: PNG, mime: 'image/png', width: 2000, height: 1000 } : r.target === 'Plan.excalidraw' ? { data: PNG, mime: 'image/png', width: 100, height: 50 } : null)
const NOTE = `---
tags: [x]
---

# Grădina

Ăsta e **gros**, *înclinat*, ~~tăiat~~ și \`cod <b>\`. Vezi [[Somn|odihna]] și [[Atenție]].
[bun](https://exemplu.ro/a?b=1&c=2) [rău](javascript:alert(1)) <script>alert(2)</script> [ref][r]

[r]: https://exemplu.ro/ref

![1.00](Fi%C8%99iere/a.png "Sub poză")

![de departe](https://alt.site/x.png)

![[Plan.excalidraw]]

![[Lipsă.excalidraw]]

- [ ] de făcut
- [x] făcut
  - sub
    1. trei niveluri

1. unu
2. doi

text

1. iar unu

> citat

\`\`\`js
a < b
\tc
\`\`\`

| Soi | Când |
|:---|---:|
| roșie | martie \\| aprilie |
`
const src = { name: 'Grădina', text: NOTE }
const text = async (format: 'html' | 'txt' | 'md') => strFromU8((await exportNote(format, src, load)).data)
const docx = async (text = NOTE, name = 'Grădina') => {
  const made = await exportNote('docx', { name, text }, load)
  return Object.fromEntries(Object.entries(unzipSync(made.data)).map(([k, v]) => [k, k.startsWith('word/media/') ? '' : strFromU8(v)]))
}
/** Fiecare element deschis e și închis, în ordine. Atât prinde greșelile pe care le putem face noi. */
function wellFormed(xml: string) {
  const open: string[] = []
  const body = xml.replace(/^<\?xml[^>]*\?>\s*/, '')
  expect(body.replace(/<[^<>]*>/g, '')).not.toMatch(/[<>]|&(?!(amp|lt|gt|quot|#\d+);)/)
  for (const [, close, name, self] of body.matchAll(/<(\/?)([\w:.[\]-]+)[^<>]*?(\/?)>/g)) {
    if (close) expect(open.pop()).toBe(name)
    else if (!self) open.push(name)
  }
  expect(open).toEqual([])
}

describe('export', () => {
  it('lasă doar legăturile sigure', () => {
    for (const bad of ['javascript:alert(1)', ' JavaScript:x', 'data:text/html,x', 'file:///etc/passwd', 'vbscript:x', '/api/vault', 'java\tscript:x']) expect(safeHref(bad)).toBeNull()
    expect(safeHref('https://a.ro/ș')).toBe('https://a.ro/%C8%99')
    expect(safeHref('mailto:a@b.ro')).toBe('mailto:a@b.ro')
  })

  it('HTML: un singur fișier, curat', async () => {
    const html = await text('html')
    expect(html).toContain('<h1 class="title">Grădina</h1>')
    expect(html).not.toContain('<h2>Grădina')
    expect(html).toContain('<strong>gros</strong>, <em>înclinat</em>, <del>tăiat</del>')
    expect(html).toContain('Vezi odihna și Atenție')
    expect(html).toContain('<a href="https://exemplu.ro/a?b=1&#38;c=2">bun</a>')
    expect(html).toContain('<a href="https://exemplu.ro/ref">ref</a>')
    expect(html).not.toMatch(/javascript:|<script/)
    expect(html).toContain('&#60;script&#62;')
    expect(html).toContain('<figcaption>Sub poză</figcaption>')
    expect(html.match(/src="data:image\/png;base64,/g)).toHaveLength(2)
    // Imaginea de pe alt site rămâne doar legătură, nu se încarcă.
    expect(html).not.toContain('src="https:')
    expect(html).toContain('[Planșă: Lipsă]')
    expect(html).toContain('<li class="task"><span class="box">☒</span>')
    expect(html).toContain('<th style="text-align:left">Soi</th>')
    expect(html).toContain('<td style="text-align:right">martie | aprilie</td>')
    expect(html).toContain('a &#60; b')
  })

  it('text curat', async () => {
    const out = await text('txt')
    expect(out.startsWith('Grădina\n\nĂsta e gros, înclinat, tăiat și cod <b>. Vezi odihna și Atenție.')).toBe(true)
    expect(out).toContain('bun (https://exemplu.ro/a?b=1&c=2) rău')
    expect(out).toContain('[ ] de făcut\n[x] făcut\n    - sub\n      1. trei niveluri')
    expect(out).toContain('Soi | Când\nroșie | martie | aprilie')
    expect(out).toContain('> citat')
  })

  it('Markdown e chiar fișierul', async () => { expect(await text('md')).toBe(NOTE) })

  it('Word: XML bun, stiluri, liste, tabele, imagini, legături', async () => {
    const f = await docx()
    for (const [name, xml] of Object.entries(f)) if (name.endsWith('.xml') || name.endsWith('.rels')) wellFormed(xml)
    const doc = f['word/document.xml']
    expect(doc).toContain('<w:pStyle w:val="Title"/>')
    expect(doc).toContain('Ăsta e ')
    expect(doc).toContain('odihna')
    expect(doc).not.toMatch(/\[\[|javascript:/)
    for (const id of [1, 2, 3]) expect(doc).toContain(`<w:numId w:val="${id}"/>`)
    expect(doc).toContain('<w:ilvl w:val="2"/>')
    // Două liste numerotate, fiecare de la 1.
    expect(f['word/numbering.xml'].match(/<w:startOverride w:val="1"\/>/g)).toHaveLength(3)
    expect(doc).toContain('<w:tblHeader/>')
    expect(doc).toContain('<w:pStyle w:val="Code"/>')
    expect(doc).toContain('<w:pStyle w:val="Quote"/>')
    expect(Object.keys(f).filter((k) => k.startsWith('word/media/'))).toHaveLength(2)
    // Imaginea lată e strânsă la lățimea paginii.
    expect(Number(doc.match(/<wp:extent cx="(\d+)"/)![1])).toBeLessThanOrEqual(9638 * 635)
    expect(f['word/_rels/document.xml.rels']).toContain('Target="https://exemplu.ro/a?b=1&amp;c=2" TargetMode="External"')
    expect(f['word/styles.xml']).toContain('<w:lang w:val="ro-RO"/>')
    expect(f['word/styles.xml']).toContain('w:styleId="Heading6"')
  })

  it('Word: titlurile sunt stiluri, semnele de control nu strică fișierul, limba după text', async () => {
    const f = await docx('## Unu\n\n### Doi \u0001\u000b & <ceva>\n', 'a & b')
    wellFormed(f['word/document.xml'])
    expect(f['word/document.xml']).toContain('<w:pStyle w:val="Heading2"/>')
    expect(f['word/document.xml']).toContain('<w:pStyle w:val="Heading3"/>')
    const en = await exportNote('docx', { name: 'Plan', text: 'Plain words.\n', lang: 'en' }, load)
    expect(strFromU8(unzipSync(en.data)['word/styles.xml'])).toContain('en-US')
  })

  it('notiță goală și titlu lung', async () => {
    const long = 'Ă'.repeat(120)
    for (const format of ['docx', 'html', 'txt', 'md'] as const) {
      const made = await exportNote(format, { name: long, text: '' }, load)
      expect(made.name).toBe(`${long}.${format}`)
      expect(made.missing).toEqual([])
    }
    wellFormed((await docx('', long))['word/document.xml'])
  })

  it('spune ce lipsește, nu și numele unei notițe inserate', async () => {
    const made = await exportNote('html', { name: 'n', text: '![x](Fișiere/nu.png)\n\n![[O notiță]]\n\n![[Nu.excalidraw]]\n' }, load)
    expect(made.missing).toEqual(['Fișiere/nu.png', 'Nu.excalidraw'])
    expect(strFromU8(made.data)).toContain('O notiță')
  })

  it('imaginea scrisă în notiță ca data: intră, restul adreselor data: nu', async () => {
    const png = btoa(String.fromCharCode(...PNG))
    const html = strFromU8((await exportNote('html', { name: 'n', text: `![a](data:image/png;base64,${png}) ![b](data:text/html;base64,PHNjcmlwdD4=)` }, load)).data)
    expect(html).toContain('src="data:image/png;base64,')
    expect(html).not.toContain('text/html;base64')
    expect(sizeOf(PNG)).toEqual({ width: 1, height: 1 })
  })

  it('planșa se tipărește pe o pagină, orientată după formă', () => {
    const pic = (width: number, height: number) => ({ data: PNG, mime: 'image/svg+xml', width, height })
    expect(boardHtml('P', pic(900, 300), 'ro')).toContain('size:A4 landscape')
    expect(boardHtml('P', pic(300, 900), 'ro')).toContain('size:A4 portrait')
  })

  it('un dosar ca arhivă', async () => {
    const files = [{ path: 'Notițe/Grădină/Via.md', text: '![](Fișiere/a.png) ![[Plan.excalidraw]]\n' }, { path: 'Notițe/Grădină/Sub/Plan.excalidraw', text: '{}' }]
    const md = unzipSync((await bundle({ format: 'md', dir: 'Notițe/Grădină', files, load })).data)
    expect(Object.keys(md).sort()).toEqual(['Fișiere/a.png', 'Grădină/Sub/Plan.excalidraw', 'Grădină/Via.md'])
    const word = unzipSync((await bundle({ format: 'docx', dir: 'Notițe/Grădină', files, load, board: async () => ({ data: PNG, ext: 'svg' }) })).data)
    expect(Object.keys(word).sort()).toEqual(['Grădină/Sub/Plan.svg', 'Grădină/Via.docx'])
  })
})
