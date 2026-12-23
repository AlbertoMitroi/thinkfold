import { strToU8, zipSync } from 'fflate'
import { expect, it } from 'vitest'
import { flow, readPaper } from '../src/server/papers'
import { pdf } from './motor.mjs'

const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"'
const p = (t: string, more = '') => `<w:p><w:pPr>${more}</w:pPr><w:r><w:t xml:space="preserve">${t}</w:t></w:r></w:p>`
const docx = (body: string, styles = '') => zipSync({ 'word/document.xml': strToU8(`<w:document ${W}><w:body>${body}</w:body></w:document>`), 'word/styles.xml': strToU8(`<w:styles ${W}>${styles}</w:styles>`) })

it('citește un PDF pe pagini', async () => {
  const r = await readPaper('Contract.PDF', pdf([['Chiria e 2400 de lei pe luna.'], ['Garantia: doua chirii (total).']]))
  expect(r).toEqual({ pages: 2, plain: false, text: '### Pagina 1\n\nChiria e 2400 de lei pe luna.\n\n### Pagina 2\n\nGarantia: doua chirii (total).' })
})

it('spune ce are un PDF care nu se poate citi', async () => {
  await expect(readPaper('scanat.pdf', pdf([[]]))).rejects.toMatchObject({ status: 415, message: expect.stringContaining('OCR') })
  await expect(readPaper('stricat.pdf', strToU8('nu e pdf'))).rejects.toMatchObject({ status: 415 })
})

it('pune la loc rândurile rupte din PDF', () => {
  const l = (str: string, y: number, width = 480, height = 10) => ({ str, height, width, hasEOL: true, transform: [1, 0, 0, 1, 50, y] })
  expect(flow([l('Titlu', 800, 90, 18), l('Un paragraf care se rupe la mar-', 770), l('gine si merge mai departe.', 758, 300), l('Al doilea.', 720, 120)])).toBe('Titlu\n\nUn paragraf care se rupe la margine si merge mai departe.\n\nAl doilea.')
})

it('citește Word: titluri, liste, tabele, fără text dublat', async () => {
  const style = '<w:style w:type="paragraph" w:styleId="Titlu1"><w:name w:val="heading 1"/></w:style>'
  const cell = (t: string) => `<w:tc>${p(t)}</w:tc>`
  const box = `<w:p><w:r><mc:AlternateContent><mc:Choice><w:t>o dată</w:t></mc:Choice><mc:Fallback><w:t>a doua oară</w:t></mc:Fallback></mc:AlternateContent></w:r></w:p>`
  const r = await readPaper('a.docx', docx(p('Obligații', '<w:pStyle w:val="Titlu1"/>') + p('una &amp; două', '<w:numPr><w:ilvl w:val="0"/></w:numPr>') + p('trei', '<w:numPr><w:ilvl w:val="1"/></w:numPr>') + `<w:tbl><w:tr>${cell('Lună')}${cell('Sumă')}</w:tr><w:tr>${cell('Mai')}${cell('1|2')}</w:tr></w:tbl>` + box, style))
  expect(r.text).toBe('## Obligații\n\n- una & două\n  - trei\n\n| Lună | Sumă |\n| --- | --- |\n| Mai | 1\\|2 |\n\no dată')
})

it('citește PowerPoint în ordinea slide-urilor', async () => {
  const s = (t: string) => strToU8(`<p:sld><a:p><a:r><a:t>${t}</a:t></a:r></a:p></p:sld>`)
  const r = await readPaper('a.pptx', zipSync({ 'ppt/slides/slide10.xml': s('zece'), 'ppt/slides/slide2.xml': s('doi'), 'ppt/slides/slide1.xml': s('unu') }))
  expect(r.text).toBe('### Pagina 1\n\nunu\n\n### Pagina 2\n\ndoi\n\n### Pagina 3\n\nzece')
})

it('citește HTML fără scripturi, și text în alte codări', async () => {
  expect((await readPaper('a.html', strToU8('<head><title>x</title></head><script>rau()</script><h1>Un titlu</h1><p>Și&nbsp;text &#537;i &lt;b&gt;</p><ul><li>unu<li>doi</ul>'))).text).toBe('## Un titlu\n\nȘi text și <b>\n\n- unu\n- doi')
  expect((await readPaper('a.txt', new Uint8Array([0xba, 0x69]))).text).toBe('şi')
})

it('refuză ce nu știe, cu un sfat', async () => {
  await expect(readPaper('a.xlsx', strToU8('x'))).rejects.toThrow('CSV')
  await expect(readPaper('a.doc', strToU8('x'))).rejects.toThrow('.docx')
  await expect(readPaper('gol.txt', strToU8('  \n'))).rejects.toThrow('nu are text')
  await expect(readPaper('stricat.docx', strToU8('nu e zip'))).rejects.toMatchObject({ status: 415 })
})
