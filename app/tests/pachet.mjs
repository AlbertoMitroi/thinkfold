// Instalează pachetul construit ca un om: `npm install -g`, fără internet, într-un cont inventat. Apoi folosește tot ce promite.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, promises as fs, readdirSync, statSync } from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { browser } from './browser.mjs'
import { fakes, pdf } from './motor.mjs'
import { registry } from './registru.mjs'

const WIN = process.platform === 'win32'
const MAC = process.platform === 'darwin'
const LINUX = process.platform === 'linux'
const app = path.join(import.meta.dirname, '..')
const tgz = readdirSync(path.join(app, 'pachet')).find((f) => f.endsWith('.tgz'))
const home = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold om ')))
const at = (...p) => path.join(home, ...p)
const prefix = at('npm')
const bin = at('programe')
const PORT = await new Promise((ok) => { const s = http.createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)) }) })
const env = {
  PATH: [bin, path.dirname(process.execPath), ...(WIN ? [process.env.PATH] : ['/usr/bin', '/bin', '/usr/sbin', '/sbin'])].join(path.delimiter), HOME: home, USERPROFILE: home, APPDATA: at('AppData', 'Roaming'), LOCALAPPDATA: at('AppData', 'Local'),
  THINKFOLD_LANG: 'ro', THINKFOLD_USER: home, ...(WIN && { SystemRoot: process.env.SystemRoot, PATHEXT: process.env.PATHEXT, ComSpec: process.env.ComSpec, TEMP: process.env.TEMP }),
}
const cli = WIN ? path.join(prefix, 'node_modules', 'thinkfold', 'cli', 'thinkfold.mjs') : path.join(prefix, 'lib', 'node_modules', 'thinkfold', 'cli', 'thinkfold.mjs')
const run = (args, { more = {}, input = '' } = {}) => spawnSync(process.execPath, [cli, ...args], { env: { ...env, ...more }, encoding: 'utf8', input, timeout: 120_000 })
const tf = (args, o) => { const r = run(args, o); assert.equal(r.status, 0, `thinkfold ${args.join(' ')}\n${r.stdout}${r.stderr}`); return args.includes('--json') ? JSON.parse(r.stdout) : r.stdout }
const no = (args, re, o) => { const r = run(args, o); assert.notEqual(r.status, 0, `thinkfold ${args.join(' ')} trebuia să refuze`); assert.match(r.stdout + r.stderr, re) }
/** `fetch` nu lasă să schimbi Host, iar exact asta trebuie încercat. */
const ask = (where, { method = 'GET', body, ...headers } = {}) => new Promise((ok, bad) => {
  const q = http.request({ host: '127.0.0.1', port, path: where, method, headers, agent: false }, (r) => { let t = ''; r.setEncoding('utf8').on('data', (d) => { t += d }).on('end', () => ok({ status: r.statusCode, headers: r.headers, text: t, cookie: r.headers['set-cookie']?.[0].split(';')[0] })) })
  q.on('error', bad); q.end(body)
})
/** Un program inventat, pus în PATH, care ține minte cum a fost chemat. */
const fake = async (name, code) => {
  await fs.writeFile(path.join(bin, name + '.mjs'), code)
  if (WIN) await fs.writeFile(path.join(bin, name + '.cmd'), `@node "%~dp0${name}.mjs" %*\r\n`)
  else await fs.writeFile(path.join(bin, name), `#!/bin/sh\nexec "${process.execPath}" "${path.join(bin, name)}.mjs" "$@"\n`, { mode: 0o755 })
}
let port = PORT
let bad = 0
const step = async (name, job) => { try { await job(); console.log('✓', name) } catch (e) { bad++; console.error('✗', name, '\n ', e.stack?.split('\n').slice(0, 6).join('\n  ')) } }
const tree = async () => (await fs.readdir(home, { recursive: true })).filter((f) => !f.startsWith('npm') && !f.startsWith('.npm')).sort()

let taken, shop
try {
  await fs.mkdir(bin, { recursive: true })
  // THINKFOLD_FROM=thinkfold@0.1.0 încearcă pachetul publicat, adus din npm, în locul celui abia făcut.
  const from = process.env.THINKFOLD_FROM
  await step(from ? `se instalează din npm: ${from}` : 'se instalează cu npm, fără internet', () => {
    const what = from ?? path.join(app, 'pachet', tgz)
    const r = spawnSync('npm', ['install', '-g', ...(from ? [] : ['--offline']), '--no-audit', '--no-fund', '--prefix', WIN ? `"${prefix}"` : prefix, WIN ? `"${what}"` : what], { env: { ...env, PATH: process.env.PATH }, encoding: 'utf8', shell: WIN })
    assert.equal(r.status, 0, r.stderr)
    assert.ok(existsSync(cli))
    assert.ok(existsSync(WIN ? path.join(prefix, 'thinkfold.cmd') : path.join(prefix, 'bin', 'thinkfold')))
    assert.match(tf(['--version']), /^\d+\.\d+\.\d+/)
    // Limbile intră doar cu textele aplicației. Odată a intrat tot folderul lor și pachetul s-a triplat.
    if (!from) assert.ok(statSync(what).size < 22e6, `pachetul are ${(statSync(what).size / 1e6).toFixed(1)} MB`)
  })
  const claude = MAC ? at('Library/Application Support/Claude/claude_desktop_config.json') : WIN ? at('AppData/Roaming/Claude/claude_desktop_config.json') : at('.config/Claude/claude_desktop_config.json')
  await fs.mkdir(path.dirname(claude), { recursive: true })
  await fs.writeFile(claude, '{"mcpServers":{"altul":{"command":"x"}},"tema":"alba"}')
  await fs.mkdir(at('.cursor'))
  await fs.mkdir(at('.codeium/windsurf'), { recursive: true })
  await fs.writeFile(at('.codeium/windsurf/mcp_config.json'), '{\n  // al meu\n  "mcpServers": {')
  await fake('codex', `import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'
    const f = path.join(os.homedir(), '.codex', 'config.toml'), a = process.argv.slice(2); fs.mkdirSync(path.dirname(f), { recursive: true })
    if (a[1] === 'add') fs.writeFileSync(f, '[mcp_servers.thinkfold]\\nargs = ' + JSON.stringify(a.slice(4)) + '\\n'); else fs.writeFileSync(f, '')`)

  // systemd ține de contul adevărat, nu de cel inventat, deci aici doar notăm ce i se cere.
  const systemd = (code) => fake('systemctl', `import fs from 'node:fs'; fs.appendFileSync(${JSON.stringify(at('systemd.txt'))}, process.argv.slice(2).join(' ') + '\\n'); ${code}`)
  if (LINUX) await systemd('')

  await step('întâi arată ce ar face și nu schimbă nimic', async () => {
    const before = await tree()
    const out = tf(['setup', '--dry-run', '--port', String(PORT)])
    for (const w of [/Thinkfold/, new RegExp(PORT), /Claude Desktop/, /Cursor/, /Codex/, /Nu am schimbat nimic/]) assert.match(out, w)
    no(['setup'], /--dry-run/)
    assert.deepEqual(await tree(), before)
  })
  await step('până alegi o limbă vorbește engleza, oricare ar fi limba calculatorului', async () => {
    const more = { THINKFOLD_LANG: '', LANG: 'ro_RO.UTF-8', LC_ALL: 'ro_RO.UTF-8' }, before = await tree()
    assert.match(tf(['help'], { more }), /a second brain/)
    const out = tf(['setup', '--dry-run'], { more }); assert.match(out, /The language is English\. Pick another with `--lang`: ro, en, es/); assert.match(out, /Nothing changed/)
    assert.match(tf(['setup', '--dry-run', '--lang', 'ro'], { more }), /Limba: română[\s\S]*Nu am schimbat nimic/)
    assert.match(tf(['setup', '--dry-run', '--lang', 'ES'], { more }), /español/)
    no(['setup', '--dry-run', '--lang', 'klingon'], /I don’t know the language “klingon”/, { more })
    assert.deepEqual(await tree(), before)
  })
  // Întrebarea apare doar într-un terminal adevărat, iar Node nu poate face unul: îl face Python, unde e.
  if (!WIN && spawnSync('python3', ['--version']).status === 0) await step('în terminal întreabă întâi de limbă, apoi arată planul în ea', async () => {
    // Python-ul de pe Mac își face un folder al lui la prima pornire: întâi îl lăsăm să îl facă.
    spawnSync('python3', ['-c', 'import pty'], { env }); const before = await tree()
    const py = `import os,pty,select,sys,time
say=[a.encode() for a in sys.argv[1].split('|')]; pid,fd=pty.fork()
if pid==0: os.execv(sys.argv[2],sys.argv[2:])
out=b''; seen=0; end=time.time()+40
while time.time()<end:
    if not select.select([fd],[],[],0.2)[0]: continue
    try: part=os.read(fd,4096)
    except OSError: break
    if not part: break
    out+=part
    if say and (b':' in out[seen:].split(b'\\n')[-1] or b'] ' in out[seen:].split(b'\\n')[-1]): seen=len(out); os.write(fd,say.pop(0)+b'\\n')
sys.stdout.buffer.write(out)`
    const talk = (...says) => { const r = spawnSync('python3', ['-c', py, says.join('|'), process.execPath, cli, 'setup'], { env: { ...env, THINKFOLD_LANG: '', TERM: 'dumb', PYTHONDONTWRITEBYTECODE: '1' }, encoding: 'utf8', timeout: 60_000 }); assert.equal(r.status, 0, r.stderr); return r.stdout }
    const en = talk('', 'n'); assert.match(en, /1 {2}English[\s\S]*Română[\s\S]*简体中文[\s\S]*Enter picks English:[\s\S]*Notes live in[\s\S]*Start\? \[Y\/n\][\s\S]*Nothing changed/)
    // Un răspuns neînțeles repetă întrebarea; numele merge și fără semne, iar după el totul e în limba aleasă.
    const ro = talk('99', 'romana', 'n'); assert.equal(ro.match(/Enter picks English:/g).length, 2); assert.match(ro, /Notițele stau în[\s\S]*Pornesc\? \[D\/n\][\s\S]*Nu am schimbat nimic/)
    assert.deepEqual(await tree(), before)
  })
  await step('se pune în funcțiune, iar ce nu merge la un asistent nu oprește restul', async () => {
    // Fără aplicația nativă, care s-ar descărca de pe internet: ea are testul ei, `tests/nativ.mjs`.
    const r = run(['setup', '--yes', '--no-open', '--no-app', '--json', '--port', String(PORT)])
    assert.equal(r.status, 3, r.stderr + r.stdout)
    const d = JSON.parse(r.stdout)
    assert.equal(d.url, `http://127.0.0.1:${PORT}`); assert.equal(d.wrong.length, 1, d.wrong.join('\n')); assert.match(d.wrong[0], /nu l-am atins/)
    assert.match(await fs.readFile(at('.codeium/windsurf/mcp_config.json'), 'utf8'), /al meu/)
    const c = JSON.parse(await fs.readFile(claude, 'utf8'))
    assert.equal(c.tema, 'alba'); assert.equal(c.mcpServers.altul.command, 'x'); assert.equal(c.mcpServers.thinkfold.args.at(-1), 'mcp')
    assert.ok(existsSync(c.mcpServers.thinkfold.command) && existsSync(c.mcpServers.thinkfold.args[0]))
    assert.ok(existsSync(claude + '.before-thinkfold'))
    assert.match(await fs.readFile(at('.codex/config.toml'), 'utf8'), /thinkfold\.mjs/)
    assert.ok(existsSync(at('Thinkfold/AGENTS.md')))
    const s = tf(['status', '--json'])
    assert.equal(s.server.is, 'mine'); assert.equal(s.service, true); assert.equal(s.tools.filter((t) => t.on).length, 3)
    tf(['doctor'])
    if (MAC) { const r = spawnSync('plutil', ['-lint', at('Library/LaunchAgents/app.thinkfold.plist'), at('Applications/Thinkfold.app/Contents/Info.plist')], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout) }
    if (!WIN) for (const f of ['.thinkfold/key', '.thinkfold/config.json', 'Thinkfold']) assert.equal((await fs.stat(at(f))).mode & 0o77, 0, f)
  })

  if (LINUX) await step('fără systemd, spune că nu pornește singur', async () => {
    assert.match(await fs.readFile(at('systemd.txt'), 'utf8'), /^--user enable thinkfold\.service$/m)
    tf(['service', 'off'])
    await systemd('console.error("Failed to connect to bus"); process.exit(1)')
    no(['service', 'on'], /systemd nu a primit pornirea automată: Failed to connect to bus/)
    assert.equal(tf(['status', '--json']).service, false)
    await systemd('')
    tf(['service', 'on'])
    assert.equal(tf(['status', '--json']).service, true)
  })

  const H = `127.0.0.1:${PORT}`
  let cookie
  const code = () => new URL(tf(['open', '--print', '--json']).url).searchParams.get('c')
  await step('fără cheie, nimeni de pe calculator nu citește notițele', async () => {
    for (const u of ['/api/vault', '/api/export', '/api/jurnal', '/api/mcp', '/api/telefon', '/api/events', '/api/bin', '/api/conversatii', '/api/doc/x.md', '/api/file/x.png']) assert.equal((await ask(u)).status, 401, u)
    for (const u of ['/api/search', '/api/capture', '/api/rename', '/api/pin', '/api/check', '/api/upload', '/api/import', '/api/mcp', '/api/telefon', '/api/conversatii', '/api/doc/note']) assert.equal((await ask(u, { method: 'POST', body: '{}' })).status, 401, u)
    assert.equal((await ask('/api/opreste', { method: 'POST' })).status, 403)
    assert.equal((await ask('/api/vault', { cookie: 'thinkfold=ghicit' })).status, 401)
    assert.ok(!JSON.parse((await ask('/api/salut?n=1')).text).vault)
  })
  await step('codul de intrare merge o singură dată', async () => {
    const c = code()
    const r = await ask('/api/intra?c=' + c)
    assert.equal(r.status, 303); assert.equal(r.headers.location, '/acasa'); assert.match(r.headers['set-cookie'][0], /HttpOnly; SameSite=Strict/)
    cookie = r.cookie
    assert.equal((await ask('/api/vault', { cookie })).status, 200)
    assert.equal((await ask('/api/intra?c=' + c)).cookie, undefined)
    assert.equal((await ask('/api/intra?c=' + c.replace(/^\d+/, (n) => +n + 1e9))).cookie, undefined)
  })
  await step('alt site și alt nume de gazdă nu trec, nici cu intrarea bună', async () => {
    assert.equal((await ask('/api/vault', { cookie, host: 'rau.example' })).status, 403)
    assert.equal((await ask('/api/vault', { cookie, origin: 'https://rau.example' })).status, 403)
    assert.equal((await ask('/api/vault', { cookie, 'sec-fetch-site': 'cross-site' })).status, 403)
    assert.equal((await ask('/api/vault', { cookie, host: 'mac.pisica.ts.net', 'tailscale-user-login': 'om@example.com' })).status, 403)
  })

  await step('notițele, din terminal', async () => {
    tf(['new', 'Pâine', 'Se dospește peste noapte. #rețete'])
    tf(['new', 'Cuptor'], { input: 'Legat de [[Pâine]].\n' })
    assert.match(await fs.readFile(at('Thinkfold/Notes/Cuptor.md'), 'utf8'), /Legat de \[\[Pâine\]\]/)
    assert.equal(tf(['search', 'dospeste', '--json'])[0].name, 'Pâine')
    assert.match(tf(['links', 'pâine']), /Cuptor/)
    tf(['todo', 'cumpără', 'făină']); assert.match(tf(['todo']), /cumpără făină/)
    tf(['done', 'făină']); assert.match(tf(['todo']), /Nimic de făcut/)
    tf(['append', 'Pâine', 'Încă un rând.']); assert.match(tf(['read', 'Pâine']), /noapte[\s\S]*Încă un rând/)
    assert.match(tf(['add', '--', '--json e un text']), /Days/)
    tf(['mkdir', 'Bucătărie']); tf(['mkdir', 'Iarna', '--folder', 'Bucătărie']); tf(['move', 'Pâine', 'bucatarie / iarna'])
    assert.ok(existsSync(at('Thinkfold/Notes/Bucătărie/Iarna/Pâine.md'))); assert.match(tf(['folders']), /Bucătărie {2}1\n {2}Iarna {2}1/); assert.match(tf(['new', 'Supă', '--folder', 'Iarna']), /Iarna\/Supă/); tf(['move', 'Pâine', ''])
    tf(['trash', 'Cuptor']); const gone = tf(['trash', '--json']); assert.equal(gone.length, 1); tf(['restore', gone[0].path])
    tf(['export', at('tot.zip')]); no(['export', at('tot.zip')], /există deja/)
    assert.match(tf(['import', at('tot.zip')]), /Erau deja/)
    no(['read', 'Nimicul'], /Nu există/); no(['zboară'], /Nu știu comanda/); no(['search', 'x', '--max', 'zece'], /număr întreg/)
    assert.deepEqual(Object.keys(JSON.parse(run(['read', 'Nimicul', '--json']).stdout)), ['error'])
  })
  await step('documentele se citesc și din pachetul instalat, iar un asistent face wiki din ele', async () => {
    await fs.writeFile(at('Contract.pdf'), pdf([['Chiria e 2400 de lei.'], ['Garantia: doua chirii.']]))
    assert.deepEqual(tf(['sources', 'add', at('Contract.pdf'), '--json']).added, ['Sources/Contract.pdf.md'])
    assert.match(await fs.readFile(at('Thinkfold/Sources/Contract.pdf.md'), 'utf8'), /### Pagina 2\n\nGarantia/)
    // Aceeași citire, prin serverul instalat: acolo biblioteca de PDF e în alt loc.
    const edge = 'proba-de-fisier'
    const body = Buffer.concat([Buffer.from(`--${edge}\r\nContent-Disposition: form-data; name="file"; filename="Manual.pdf"\r\nContent-Type: application/pdf\r\n\r\n`), Buffer.from(pdf([['Se verifica anual.']])), Buffer.from(`\r\n--${edge}--\r\n`)])
    const sent = await ask('/api/surse', { method: 'POST', body, cookie, origin: `http://${H}`, 'content-type': `multipart/form-data; boundary=${edge}`, 'content-length': body.length })
    assert.deepEqual(JSON.parse(sent.text), { added: ['Sources/Manual.pdf.md'], same: 0, bad: [] })
    assert.match(await fs.readFile(at('Thinkfold/Sources/Manual.pdf.md'), 'utf8'), /Se verifica anual/)
    if (WIN) return
    const f = fakes(at('inventate'), [{ name: 'Chirie', text: 'E 2400 de lei.' }])
    const more = { PATH: at('inventate') + path.delimiter + env.PATH }
    no(['wiki', 'Contract.pdf', '--with', 'claude'], /ajunge la Anthropic/, { more }); assert.ok(!existsSync(f.log))
    assert.match(tf(['wiki', 'Contract.pdf', '--with', 'claude', '--yes'], { more }), /Pagini noi: 1/)
    assert.match(tf(['read', 'Chirie']), /E 2400 de lei\.[\s\S]*## Surse/)
    assert.match(tf(['wiki', 'undo'], { more }), /puse la loc: 1/)
  })
  await step('asistentul legat scrie, aplicația vede, jurnalul spune cine', async () => {
    const { command, args } = JSON.parse(await fs.readFile(claude, 'utf8')).mcpServers.thinkfold
    const c = new Client({ name: 'asistent-de-proba', version: '1' })
    await c.connect(new StdioClientTransport({ command, args, env, cwd: home }))
    await c.callTool({ name: 'create', arguments: { name: 'De la asistent', text: 'Salut.' } })
    await c.close()
    assert.match((await ask('/api/vault', { cookie })).text, /De la asistent/)
    assert.match(tf(['journal']), /asistent-de-proba {2}Creează o notiță: De la asistent/)
  })

  // Un Tailscale inventat: ține minte ce a primit și răspunde ca adevăratul.
  const TS = at('tailscale.json')
  await fake('tailscale', `import fs from 'node:fs'
    const f = ${JSON.stringify(TS)}, a = process.argv.slice(2).join(' '), s = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { TCP: { 443: {} }, Web: {} }
    if (a === 'status --json') console.log(JSON.stringify({ BackendState: 'Running', CertDomains: ['mac.pisica.ts.net'], Self: { DNSName: 'mac.pisica.ts.net.', UserID: 7 }, User: { 7: { LoginName: 'Om@example.com' } } }))
    else if (a === 'serve status --json') console.log(JSON.stringify(s))
    else { const p = a.match(/--https=(\\d+)/)[1]; if (a.endsWith('off')) { delete s.TCP[p]; delete s.Web['mac.pisica.ts.net:' + p] } else { s.TCP[p] = { HTTPS: true }; s.Web['mac.pisica.ts.net:' + p] = { Handlers: { '/': { Proxy: a.split(' ').at(-1) } } } } fs.writeFileSync(f, JSON.stringify(s)) }`)
  const phone = { host: 'mac.pisica.ts.net:8443', 'tailscale-user-login': 'om@example.com' }
  await step('telefonul intră doar prin contul Tailscale al omului și cu un cod', async () => {
    const p = tf(['phone', 'on', '--json'])
    assert.equal(p.url, 'https://mac.pisica.ts.net:8443', 'portul 443 era al altcuiva')
    assert.equal((await ask('/api/vault', phone)).status, 401)
    assert.equal((await ask('/api/vault', { ...phone, cookie: 'thinkfold=' })).status, 401)
    assert.equal((await ask('/api/vault', { ...phone, cookie, 'tailscale-user-login': 'altul@example.com' })).status, 403)
    assert.equal((await ask('/api/vault', { host: phone.host, cookie })).status, 403)
    assert.equal((await ask('/api/vault', { ...phone, cookie, 'tailscale-funnel-request': '?1' })).status, 403)
    const r = await ask('/api/intra', { method: 'POST', ...phone, origin: 'https://' + phone.host, body: JSON.stringify({ code: p.code.toLowerCase().replace('-', ' ') }) })
    assert.equal(r.status, 204, r.text); assert.match(r.headers['set-cookie'][0], /; Secure/)
    assert.equal((await ask('/api/vault', { ...phone, cookie: r.cookie })).status, 200)
    for (const u of ['/api/telefon', '/api/mcp']) assert.equal((await ask(u, { ...phone, cookie: r.cookie })).status, 403, u)
    assert.ok((await ask('/api/intra?c=' + new URL(p.link).searchParams.get('c'), phone)).cookie, 'codul QR')
  })
  await step('un telefon pierdut se scoate, iar accesul se oprește', async () => {
    tf(['lock']); assert.equal((await ask('/api/vault', { ...phone, cookie })).status, 401); assert.equal((await ask('/api/vault', { cookie })).status, 401)
    cookie = (await ask('/api/intra?c=' + code())).cookie
    tf(['phone', 'off'])
    assert.equal((await ask('/api/vault', { ...phone, cookie })).status, 403)
    assert.deepEqual(JSON.parse(await fs.readFile(TS, 'utf8')).TCP, { 443: {} })
  })
  await step('cine trece prin Tailscale nu se poate da drept calculatorul ăsta', async () => {
    const p = tf(['phone', 'on', '--json'])
    const long = new URL(p.link).searchParams.get('c')
    for (const fake of [{ 'x-forwarded-for': '100.64.0.9' }, { 'x-forwarded-for': '127.0.0.1, 100.64.0.9' }, { 'tailscale-user-login': 'altul@example.com' }, { 'tailscale-funnel-request': '?1' }]) {
      const as = { host: 'localhost', ...fake }
      assert.equal((await ask('/api/vault', { ...as, cookie })).status, 403)
      assert.equal((await ask('/api/intra?c=' + long, as)).cookie, undefined)
      assert.equal((await ask('/api/intra', { method: 'POST', ...as, body: JSON.stringify({ code: p.code }) })).cookie, undefined)
    }
    assert.equal((await ask('/api/vault', { host: 'localhost', cookie })).status, 200)
    for (let i = 0; i < 12; i++) await ask('/api/intra?c=AAAA-AAAA')
    assert.equal((await ask('/api/intra?c=' + p.code)).cookie, undefined, 'codul scurt nu merge prin adresă')
    assert.ok((await ask('/api/intra', { method: 'POST', body: JSON.stringify({ code: p.code }) })).cookie, 'o pagină străină nu poate greși în locul omului')
    tf(['phone', 'off'])
  })
  await step('un fișier de setări care nu se poate citi rămâne neatins, iar o legătură veche se reface', async () => {
    const f = at('.cursor/mcp.json')
    await fs.writeFile(f, '{"mcpServers":{"al-meu":{"command":"x"},"thinkfold":{"command":"/vechi/node","args":["/vechi/thinkfold.mjs","mcp"]}}}')
    assert.equal(tf(['connect', '--list', '--json']).find((t) => t.id === 'cursor').stale, true)
    if (!WIN) { await fs.chmod(f, 0); no(['connect', 'cursor'], /nu l-am atins/); await fs.chmod(f, 0o600) }
    tf(['connect', 'cursor'])
    const now = JSON.parse(await fs.readFile(f, 'utf8')).mcpServers
    assert.equal(now['al-meu'].command, 'x'); assert.ok(existsSync(now.thinkfold.args[0]))
  })
  await step('regulile firmei au întâietate', async () => {
    const more = { THINKFOLD_POLICY: at('reguli.json') }
    await fs.writeFile(at('reguli.json'), JSON.stringify({ vault: at('Firma'), phone: false, conversations: false, mcp: 'read', updates: false }))
    no(['phone', 'on'], /Firma ta/, { more }); no(['talks'], /Firma ta/, { more }); no(['update'], /firma ta/i, { more })
    assert.equal(tf(['status', '--json'], { more }).vault, at('Firma')); no(['setup', '--dry-run', '--vault', at('Alt')], /Firma ta/, { more })
    await fs.writeFile(at('reguli.json'), '{"telefon":false}'); no(['status'], /nu există/, { more })
  })
  await step('în browser: intră, scrie, iar fără cheie vede ușa', async () => {
    const b = await browser()
    try {
      const page = await b.newPage()
      const errors = []; page.on('pageerror', (e) => errors.push(e.message))
      const out = []; page.on('request', (r) => { if (!r.url().startsWith(`http://${H}`) && !/^(data|blob):/.test(r.url())) out.push(r.url()) })
      await page.goto(`http://${H}/`); await page.waitForURL('**/acasa')
      await page.getByRole('heading', { name: 'Deschide Thinkfold din iconiță' }).waitFor()
      await page.goto(tf(['open', '--print', '--json']).url)
      await page.getByText('De la asistent').first().waitFor()
      const m = await page.evaluate(async () => { const l = document.querySelector('link[rel=manifest]').href; const j = await (await fetch(l)).json(); return { start: j.start_url, icons: await Promise.all(j.icons.map(async (i) => (await fetch(i.src)).ok)) } })
      assert.equal(m.start, '/acasa'); assert.deepEqual(m.icons, [true, true, true])
      await page.goto(`http://${H}/setari`)
      await page.getByRole('checkbox', { name: 'Cursor' }).click(); await page.getByText('Am deconectat Cursor.').waitFor()
      assert.ok(!(await fs.readFile(at('.cursor/mcp.json'), 'utf8')).includes('thinkfold'))
      await page.getByRole('button', { name: 'Pornește accesul' }).click(); await page.getByRole('img', { name: 'Cod QR pentru telefon' }).waitFor()
      await page.getByRole('button', { name: 'Oprește accesul' }).click(); await page.getByRole('button', { name: 'Pornește accesul' }).waitFor()
      assert.deepEqual(errors, []); assert.deepEqual(out, [])
    } finally { await b.close() }
  })
  await step('codul scurt nu se poate ghici', async () => {
    const { code: good } = tf(['phone', 'on', '--json'])
    for (let i = 0; i < 10; i++) assert.equal((await ask('/api/intra', { method: 'POST', body: '{"code":"AAAA-AAAA"}' })).status, 401)
    assert.equal((await ask('/api/intra', { method: 'POST', body: JSON.stringify({ code: good }) })).status, 401)
    assert.ok((await ask('/api/intra?c=' + code())).cookie, 'intrarea din iconiță nu depinde de greșelile altuia')
  })
  await step('repornește, și găsește alt port dacă al lui e ocupat', async () => {
    tf(['stop']); await assert.rejects(ask('/api/salut'))
    taken = http.createServer((_, r) => r.end('altceva')); await new Promise((ok) => taken.listen(PORT, '127.0.0.1', ok))
    // Părintele e în spawnSync cât rulează comanda, deci serverul străin nu răspunde: e tot „ocupat”.
    const u = tf(['start', '--json']).url; port = +u.split(':').at(-1)
    assert.notEqual(port, PORT)
    // Programul străin a putut primi intrarea dintr-un browser rămas deschis, deci ea nu mai e bună.
    assert.equal((await ask('/api/vault', { cookie })).status, 401)
    assert.equal(tf(['phone', 'status', '--json']).on, true, 'telefonul duce la portul nou'); assert.ok(JSON.parse(await fs.readFile(TS, 'utf8')).Web['mac.pisica.ts.net:8443'].Handlers['/'].Proxy.endsWith(String(port)))
    cookie = (await ask('/api/intra?c=' + code())).cookie
    assert.equal((await ask('/api/vault', { cookie })).status, 200)
  })
  // npm adevărat, dar cu un registru de pe calculatorul ăsta. Adresa stă în `.npmrc`, ca s-o vadă și actualizarea pornită din aplicație.
  const real = path.join(spawnSync('npm', ['root', '-g'], { encoding: 'utf8', shell: WIN }).stdout.trim(), 'npm', 'bin', 'npm-cli.js')
  const V = JSON.parse(await fs.readFile(path.join(app, 'package.json'), 'utf8')).version
  const says = async () => JSON.parse((await ask('/api/salut')).text).thinkfold
  const notes = async () => { const out = {}; for (const f of (await fs.readdir(at('Thinkfold'), { recursive: true })).sort()) { const s = statSync(at('Thinkfold', f)); if (s.isFile()) out[f] = `${s.mtimeMs} ${s.size}` } return out }
  const update = (more) => ask('/api/actualizare', { cookie, 'sec-fetch-site': 'same-origin', ...more })
  if (!from && existsSync(real)) {
    shop = await registry(at('npm-registru'), path.join(app, 'pachet', 'thinkfold')); await fs.writeFile(at('.npmrc'), `registry=${shop.url}\nupdate-notifier=false\nfetch-retries=0\n`)
    await fake('npm', `import { spawnSync } from 'node:child_process'; process.exitCode = spawnSync(process.execPath, [${JSON.stringify(real)}, ...process.argv.slice(2)], { stdio: 'inherit' }).status`)
    await step('nu întreabă pe nimeni de versiuni până nu i se cere', async () => {
      await shop.publish(V); const r = JSON.parse((await update()).text)
      assert.equal(r.version, V); assert.equal(r.can, true); assert.equal(r.auto, false); assert.deepEqual(await shop.asked(), [])
      assert.match(tf(['update']), new RegExp(`Ai deja cea mai nouă versiune, ${V.replaceAll('.', '\\.')}`)); assert.equal((await shop.asked()).length, 1)
      assert.match(tf(['news']), /aplicație a calculatorului/)
    })
    await step('o descărcare stricată lasă totul cum era', async () => {
      await shop.publish('9.0.0', { broken: true }); const before = await notes()
      no(['update'], /npm a răspuns/); assert.equal(await says(), V); assert.match(tf(['--version']), new RegExp(`^${V}\\n$`)); assert.deepEqual(await notes(), before)
      assert.match(JSON.parse((await update()).text).error, /npm a răspuns/); assert.ok(!existsSync(at('.thinkfold/update.lock')))
    })
    await step('`thinkfold update` aduce versiunea nouă, repornește și spune ce e nou', async () => {
      await shop.publish('9.0.1'); const before = await notes(); const out = tf(['update'])
      assert.match(out, /Acum ai versiunea 9\.0\.1\.[\s\S]*Ce e nou[\s\S]*- /); assert.equal(await says(), '9.0.1'); assert.equal(tf(['--version']).trim(), '9.0.1')
      assert.deepEqual(await notes(), before, 'notițele nu se ating'); assert.equal((await ask('/api/vault', { cookie })).status, 200, 'intrarea rămâne bună')
      const r = JSON.parse((await update()).text); assert.equal(r.fresh, true); assert.equal(r.step, undefined); assert.equal(r.error, undefined)
      // `--no-app` a fost alegerea omului: o actualizare nu îi pune aplicația.
      assert.ok(!existsSync(at('Applications/Thinkfold.app/Contents/Resources/app')))
    })
    await step('și din aplicație, cu butonul, iar pagina revine unde era', async () => {
      await shop.publish('9.0.2'); const b = await browser()
      try {
        const page = await (await b.newContext({ locale: 'ro-RO' })).newPage(); page.setDefaultTimeout(15_000)
        await page.goto(tf(['open', '--print']).trim()); await page.goto(`http://127.0.0.1:${port}/setari#versiune`)
        await page.getByRole('button', { name: 'Caută o versiune nouă' }).click(); await page.waitForSelector('#versiune >> text=Versiunea 9.0.2 e gata'); assert.ok(await page.locator('#versiune .news >> nth=0 >> li').count() > 1)
        await page.getByRole('button', { name: 'Actualizează acum' }).click(); await page.waitForSelector('.going')
        await page.waitForSelector('.fresh >> text=Ce e nou în 9.0.2', { timeout: 90_000 }); assert.match(page.url(), /\/setari#versiune$/); assert.equal(await says(), '9.0.2')
        await page.click('.fresh >> text=Ce e nou'); await page.waitForSelector('#noutati[open]'); await page.reload(); await page.waitForSelector('#versiune .btn'); assert.equal(await page.locator('.fresh').count(), 0)
      } finally { await b.close() }
      for (let i = 0; i < 50 && existsSync(at('.thinkfold/update.lock')); i++) await new Promise((r) => setTimeout(r, 100))
      assert.ok(!existsSync(at('.thinkfold/update.lock')))
    })
    await step('caută singur doar dacă omul bifează, o dată pe zi', async () => {
      const n = async () => (await shop.asked()).length, was = await n(); await update(); assert.equal(await n(), was)
      const post = { method: 'POST', body: '{"auto":true}' }; await update(post); await update(); assert.equal(await n(), was, 'azi a întrebat deja')
      const f = at('.thinkfold/update.json'); await fs.writeFile(f, JSON.stringify({ ...JSON.parse(await fs.readFile(f, 'utf8')), checked: Date.now() - 25 * 3600_000 })); await shop.publish('9.0.3')
      assert.equal(JSON.parse((await update()).text).latest.version, '9.0.3'); assert.equal(await n(), was + 1); await update(); assert.equal(await n(), was + 1)
    })
    await step('un pachet pus de mână, cu npm, se așază singur la prima pornire', async () => {
      const r = spawnSync(process.execPath, [real, 'install', '-g', '--prefix', prefix, 'thinkfold@9.0.3'], { env, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); assert.equal(await says(), '9.0.2')
      tf(['start']); assert.equal(await says(), '9.0.3')
      for (let i = 0; i < 100 && JSON.parse(await fs.readFile(at('.thinkfold/config.json'), 'utf8')).version !== '9.0.3'; i++) await new Promise((ok) => setTimeout(ok, 100))
      assert.equal(JSON.parse(await fs.readFile(at('.thinkfold/config.json'), 'utf8')).version, '9.0.3')
    })
  }
  await step('se scoate de tot, iar notițele rămân', async () => {
    tf(['uninstall', '--yes'])
    await assert.rejects(ask('/api/salut'))
    assert.ok(existsSync(at('Thinkfold/Notes/Pâine.md')))
    for (const f of ['.thinkfold', 'Library/LaunchAgents/app.thinkfold.plist', 'Applications/Thinkfold.app', '.config/systemd/user/thinkfold.service']) assert.ok(!existsSync(at(f)), f)
    assert.deepEqual(JSON.parse(await fs.readFile(claude, 'utf8')), { mcpServers: { altul: { command: 'x' } }, tema: 'alba' })
    assert.ok(!(await fs.readFile(at('.codex/config.toml'), 'utf8')).includes('thinkfold'))
  })
} finally {
  if (existsSync(cli) && run(['stop']).status) console.error('Serverul de probă nu s-a oprit, pe portul', port)
  taken?.close()
  shop?.stop()
  await fs.rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
}
console.log(bad ? `${bad} pași au căzut.` : 'Totul merge.')
process.exit(bad ? 1 : 0)
