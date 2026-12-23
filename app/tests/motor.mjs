// Programe inventate, cu numele asistenților adevărați: testele nu pornesc niciodată Claude sau Codex pe contul cuiva.
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'

/** Pune `claude` și `codex` într-un folder. Scriu ce au primit în `cerere.json` și răspund cu paginile din `raspuns.json`. */
export function fakes(dir, pages) {
  mkdirSync(dir, { recursive: true })
  const log = path.join(dir, 'cerere.json'), answer = path.join(dir, 'raspuns.json')
  writeFileSync(answer, JSON.stringify({ pages }))
  const body = `#!${process.execPath}
const fs = require('node:fs'), args = process.argv.slice(2), prompt = fs.readFileSync(0, 'utf8')
fs.writeFileSync(${JSON.stringify(log)}, JSON.stringify({ args, prompt, cwd: process.cwd(), around: fs.readdirSync('.'), env: Object.keys(process.env) }))
const say = fs.readFileSync(${JSON.stringify(answer)}, 'utf8')
const slow = JSON.parse(say).slow ?? 0
setTimeout(() => {
  const bad = JSON.parse(say).error
  if (args[0] === 'exec') { if (bad) { console.error(bad); process.exit(1) } fs.writeFileSync(args[args.indexOf('-o') + 1], say) }
  else { console.log(JSON.stringify(bad ? { is_error: true, result: bad } : { is_error: false, result: '', structured_output: JSON.parse(say) })); if (bad) process.exit(1) }
}, slow)
`
  for (const n of ['claude', 'codex']) {
    // Pe Windows, npm pune un script .cmd care cheamă Node. Facem la fel.
    if (process.platform === 'win32') { writeFileSync(path.join(dir, n + '.cjs'), body); writeFileSync(path.join(dir, n + '.cmd'), `@"${process.execPath}" "%~dp0${n}.cjs" %*\r\n`) }
    else { writeFileSync(path.join(dir, n), body); chmodSync(path.join(dir, n), 0o755) }
  }
  return { log, set: (next) => writeFileSync(answer, JSON.stringify(Array.isArray(next) ? { pages: next } : next)) }
}

/** Un PDF mic și adevărat, cu câte un rând de text pe pagină. Fără diacritice: fontul standard nu le are. */
export function pdf(pages) {
  const objs = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>']
  for (const [i, lines] of pages.entries()) {
    const text = `BT /F1 12 Tf 50 750 Td 15 TL ${lines.map((l) => `(${l.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`, `<< /Length ${text.length} >>\nstream\n${text}\nendstream`)
  }
  let out = '%PDF-1.4\n'
  const at = objs.map((o, i) => { const n = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return n })
  const xref = out.length
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((n) => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(out)
}
