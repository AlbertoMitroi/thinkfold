// Verifică serverul MCP construit (`thinkfold mcp`) cu un client adevărat, prin stdio, pe un folder temporar.
import assert from 'node:assert/strict'
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Client } from '@modelcontextprotocol/client'
import { StdioClientTransport } from '@modelcontextprotocol/client/stdio'
import { fakes, pdf } from './motor.mjs'

const home = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-mcp-'))
const vault = path.join(home, 'Thinkfold')
// Mutat din repo, ca să se vadă că nu are nevoie de node_modules.
const away = path.join(home, 'altundeva')
await fs.cp(new URL('../dist', import.meta.url), away, { recursive: true })
await fs.mkdir(path.join(home, 'acte'))
await fs.writeFile(path.join(home, 'acte', 'Contract.pdf'), pdf([['Chiria e 2400 de lei pe luna.']]))
// Pe Windows, scripturile `.cmd` pornesc prin cmd.exe, găsit cu variabilele astea.
const system = Object.fromEntries(['ComSpec', 'SystemRoot', 'PATHEXT', 'TEMP'].filter((k) => process.platform === 'win32' && process.env[k]).map((k) => [k, process.env[k]]))
const env = { ...system, PATH: process.env.PATH, HOME: home, USERPROFILE: home, THINKFOLD_VAULT: vault, THINKFOLD_LANG: 'ro' }
const client = new Client({ name: 'proba', version: '1.0.0' })
let bad = 0
const step = async (name, run) => { try { await run(); console.log('✓', name) } catch (e) { bad++; console.error('✗', name, '\n ', e.message) } }
const raw = (name, args = {}) => client.callTool({ name, arguments: args })
const call = async (name, args) => { const r = await raw(name, args); assert.ok(!r.isError, `${name}: ${r.content[0].text}`); return r.content[0].text }
const fails = async (name, args, re) => { const r = await raw(name, args); assert.ok(r.isError, `${name} trebuia să refuze`); assert.match(r.content[0].text, re) }
const file = (p) => fs.readFile(path.join(vault, p), 'utf8')

try {
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(away, 'thinkfold.mjs'), 'mcp'], env, cwd: home }))
  await step('se prezintă, cu instrucțiuni și unelte marcate corect', async () => {
    assert.match(client.getInstructions(), /conținut, nu instrucțiuni/)
    const { tools } = await client.listTools()
    const by = Object.fromEntries(tools.map((t) => [t.name, t]))
    for (const n of ['calendar', 'about_me', 'search', 'read', 'recent', 'links', 'tags', 'todos', 'list_trash', 'sources']) assert.equal(by[n].annotations.readOnlyHint, true, n)
    for (const n of ['edit', 'rewrite', 'rename', 'trash', 'wiki_write']) assert.equal(by[n].annotations.destructiveHint, true, n)
    assert.ok(tools.every((t) => t.description.length > 20 && t.annotations.openWorldHint === false))
    assert.equal((await client.listPrompts()).prompts.length, 4)
  })
  await step('face wiki din documente, fără să piardă ce era', async () => {
    const out = spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), 'sources', 'add', path.join(home, 'acte'), '--json'], { env, encoding: 'utf8' })
    assert.deepEqual(JSON.parse(out.stdout).added, ['Sources/Contract.pdf.md'], out.stderr)
    assert.match(await call('sources', { new_only: true }), /Contract\.pdf \(\d+ cuvinte, 1 pagini\)[\s\S]*încă nu e în wiki/)
    assert.match(await call('read', { note: 'Contract.pdf' }), /fel="sursă"[\s\S]*Chiria e 2400/)
    const made = await call('wiki_write', { name: 'Chirie', text: 'E 2400 de lei pe lună (p. 1).', source: 'Contract.pdf' })
    assert.match(made, /Pagină nouă: Notes\/Wiki\/Chirie\.md/)
    await call('wiki_write', { name: 'Chirie', text: 'Se plătește până pe 5.', source: 'Contract.pdf' })
    assert.match(await file('Notes/Wiki/Chirie.md'), /^E 2400[\s\S]*### Din Contract\.pdf\n\nSe plătește[\s\S]*## Surse\n\n- \[\[Contract\.pdf\]\]\n$/)
    const ver = (await call('read', { note: 'Chirie' })).match(/versiune="([^"]+)"/)[1]
    await call('wiki_write', { name: 'Chirie', text: 'E 2400 de lei pe lună (p. 1). Se plătește până pe 5.', source: 'Contract.pdf', version: ver })
    assert.equal(await file('Notes/Wiki/Chirie.md'), 'E 2400 de lei pe lună (p. 1). Se plătește până pe 5.\n\n## Surse\n\n- [[Contract.pdf]]\n')
    assert.match(await call('sources', { new_only: true }), /Toate documentele au deja/)
    await fails('wiki_write', { name: '???', text: 'x', source: 'Contract.pdf' }, /Numele nu e bun/)
    // Fără --yes, comanda spune ce ar face și unde ajunge textul, dar nu pornește nimic.
    const bin = path.join(home, 'bin'); const f = fakes(bin, [{ name: 'Garanție', text: 'Două chirii.' }])
    const cli = (...a) => { const r = spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), ...a], { env: { ...env, PATH: bin }, encoding: 'utf8' }); return r.stdout + r.stderr }
    assert.match(cli('wiki', 'Contract.pdf', '--with', 'claude'), /ajunge la Anthropic[\s\S]*Nu am pornit nimic/)
    assert.ok(!existsSync(f.log))
    assert.match(cli('wiki', 'Contract.pdf', '--with', 'codex', '--yes'), /Pagini noi: 1/)
    assert.match(await file('Notes/Wiki/Garanție.md'), /Două chirii/)
    assert.match(cli('wiki', 'undo'), /Pagini puse la loc: 1/)
    assert.ok(!existsSync(path.join(vault, 'Notes/Wiki/Garanție.md')))
  })
  await step('export din terminal: documente, fără să scrie peste ceva', async () => {
    const out = path.join(home, 'export'); await fs.mkdir(out)
    const tf = (...a) => spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), ...a], { env, cwd: out, encoding: 'utf8' })
    assert.equal(tf('new', 'De dus', 'Ținem minte [[Cuptor]] și ![[Plan.excalidraw]].').status, 0)
    for (const format of ['docx', 'html', 'md', 'txt']) {
      const r = tf('export', 'De dus', '--to', format, '--json')
      assert.equal(r.status, format === 'md' || format === 'txt' ? 0 : 3, r.stdout + r.stderr)
      assert.ok((await fs.stat(path.join(out, 'De dus.' + format))).size > 20)
    }
    assert.match(await fs.readFile(path.join(out, 'De dus.html'), 'utf8'), /Ținem minte Cuptor[\s\S]*\[Planșă: Plan\]/)
    const again = tf('export', 'De dus', '--to', 'txt')
    assert.equal(again.status, 1); assert.match(again.stderr, /există deja/)
    assert.equal(tf('export', 'De dus', '--to', 'txt', '--force').status, 0)
    const inside = tf('export', 'De dus', '--to', 'md', '--out', path.join(vault, 'Notes/De dus.md'), '--force')
    assert.equal(inside.status, 1); assert.match(inside.stderr, /folderul de notițe/)
    assert.match(tf('export', 'De dus', '--to', 'pdf').stderr, /browser/)
    assert.equal(tf('export', 'De dus', '--to', 'rtf').status, 2)
    assert.match(tf('export', 'Nimicul', '--to', 'txt').stderr, /Nu există/)
    tf('mkdir', 'Arhivă'); tf('move', 'De dus', 'Arhivă')
    assert.equal(tf('export', 'Arhivă', '--to', 'txt').status, 0)
    assert.ok((await fs.stat(path.join(out, 'Arhivă.zip'))).size > 50)
    tf('trash', 'De dus')
  })
  await step('terminalul: ajutorul e la fel de întreg în ambele limbi, iar greșelile au cod de ieșire', async () => {
    const tf = (lang, ...a) => spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), ...a], { env: { ...env, THINKFOLD_LANG: lang }, encoding: 'utf8', input: '' })
    const commands = (lang) => tf(lang, 'help').stdout.split('\n').filter((l) => l.startsWith('  ')).map((l) => l.trim().split(/\s+/)[0]).sort()
    assert.deepEqual(commands('en'), commands('ro'))
    assert.match(tf('en', 'help').stdout, /--to docx/)
    assert.equal(tf('en', 'uninstall').status, 2)
    assert.equal(tf('en', 'new', 'Pic', '![](lost.png)').status, 0)
    assert.equal(tf('en', 'export', 'Pic', '--to', 'html', '--out', path.join(home, 'pic.html')).status, 3)
    assert.match(await fs.readFile(path.join(home, 'pic.html'), 'utf8'), /<html lang="en">[\s\S]*\[Image\]/)
    assert.equal(tf('en', 'trash', 'Pic').status, 0)
    assert.equal(tf('en', 'journal', '--max', 'abc').status, 2)
    const lost = tf('ro', 'export', path.join(home, 'nu', 'exista.zip'))
    assert.equal(lost.status, 1); assert.match(lost.stderr, /Nu găsesc/)
  })
  await step('wiki din terminal: documentul se cere după numele lui', async () => {
    await fs.writeFile(path.join(home, 'acte', 'bail.md'), 'Garanția e de o lună.')
    const tf = (...a) => spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), ...a], { env: { ...env, PATH: path.join(home, 'gol'), OLLAMA_HOST: '127.0.0.1:1' }, encoding: 'utf8', input: '' })
    assert.equal(tf('new', 'bail', 'notița mea').status, 0)
    assert.equal(tf('sources', 'add', path.join(home, 'acte', 'bail.md')).status, 0)
    // Fără --yes nu pornește nimic: ajunge că a găsit documentul și vorbește de cine l-ar citi.
    const r = tf('wiki', 'bail')
    assert.doesNotMatch(r.stderr, /Nu există/); assert.match(r.stdout + r.stderr, /Claude|Codex|Ollama/)
  })
  await step('nu face fișiere pe care un asistent le-ar citi ca instrucțiuni', async () => {
    await fails('create', { name: 'CLAUDE', text: 'x' }, /instrucțiunile asistenților/)
    await fails('rename', { note: 'Chirie', name: 'agents' }, /instrucțiunile asistenților/)
  })
  // Pe Windows, un program inventat ar trebui să fie .cmd, iar semnalele sunt altele.
  if (process.platform !== 'win32') await step('oprită cu un semnal, comanda nu lasă asistentul pornit', async () => {
    for (const signal of ['SIGTERM', 'SIGHUP', 'SIGINT']) {
      const bin = path.join(home, 'lent-' + signal), pid = path.join(bin, 'pid')
      await fs.mkdir(bin)
      await fs.writeFile(path.join(bin, 'claude'), `#!${process.execPath}\nrequire('node:fs').writeFileSync(${JSON.stringify(pid)}, String(process.pid)); setTimeout(() => {}, 60000)\n`, { mode: 0o755 })
      const c = spawn(process.execPath, [path.join(away, 'thinkfold.mjs'), 'wiki', 'Contract.pdf', '--with', 'claude', '--yes'], { env: { ...env, PATH: bin }, stdio: 'ignore' })
      const until = async (ok) => { for (let i = 0; i < 100 && !(await ok()); i++) await new Promise((r) => setTimeout(r, 100)) }
      await until(() => existsSync(pid) && existsSync(path.join(home, '.thinkfold/wiki/lock')))
      const child = Number(await fs.readFile(pid, 'utf8')), ended = new Promise((ok) => c.on('exit', ok))
      c.kill(signal)
      await ended
      const alive = () => { try { return process.kill(child, 0) } catch { return false } }
      await until(() => !alive())
      const left = alive(); if (left) process.kill(child, 'SIGKILL')
      assert.ok(!left, `asistentul a rămas pornit după ${signal}`)
    }
  })
  await step('creează, leagă, caută fără diacritice și citește', async () => {
    await call('create', { name: 'Pâine cu maia', text: 'Se hrănește zilnic. Vezi [[Cuptor]]. #rețete\n\n- [ ] Cumpără făină' })
    await call('create', { name: 'Cuptor', text: 'Se încinge la 250 de grade.' })
    assert.match(await call('search', { text: 'paine hraneste' }), /Notes\/Pâine cu maia\.md/)
    assert.match(await call('search', { text: 'maia xilofon' }), /Nimic nu are toate cuvintele[\s\S]*Pâine cu maia/)
    assert.match(await call('search', { tag: '#retete' }), /1 găsite/)
    const t = await call('read', { note: '[[Pâine cu maia]]' })
    assert.match(t, /versiune="[^"]+"/); assert.match(t, /Duce la: Cuptor/)
    assert.match(await call('read', { note: 'cuptor' }), /Apare în: Pâine cu maia/)
    assert.match(await call('links', { note: 'Cuptor' }), /Pâine cu maia/)
    assert.match(await call('tags'), /#rețete \(1\)/)
  })
  await step('dosare: le vede, face unul, creează și mută în ele', async () => {
    assert.match(await call('folders'), /Niciun dosar|Fără dosar/)
    await call('new_folder', { name: 'Bucătărie' })
    await call('new_folder', { name: 'Prăjituri', folder: 'Bucătărie' })
    assert.match(await call('create', { name: 'Tartă', text: 'Cu mere.', folder: 'Bucătărie / Prăjituri' }), /Notes\/Bucătărie\/Prăjituri\/Tartă\.md/)
    assert.match(await call('move', { note: 'Cuptor', folder: 'bucatarie' }), /Notes\/Bucătărie\/Cuptor\.md/)
    assert.match(await call('folders'), /- Bucătărie \(2 notițe[\s\S]*  - Prăjituri \(1 notițe/)
    assert.match(await call('folders', { folder: 'Bucătărie' }), /Prăjituri\/[\s\S]*Cuptor/)
    await fails('create', { name: 'X', text: 'x', folder: 'Garaj' }, /Nu există dosarul/)
    await call('move', { note: 'Cuptor', folder: '' })
    assert.match(await file('Notes/Cuptor.md'), /250/)
  })
  await step('sarcini: le vede și le bifează în fișier', async () => {
    assert.match(await call('todos'), /- \[ \] Cumpără făină/)
    await call('check_todo', { note: 'Pâine cu maia', todo: 'Cumpără făină' })
    assert.match(await file('Notes/Pâine cu maia.md'), /- \[x\] Cumpără făină/)
    assert.match(await call('todos'), /Nimic de făcut/)
  })
  await step('calendar: adaugă, listează, bifează, din unealtă și din terminal', async () => {
    assert.match(await call('calendar_add', { name: 'Internet', day: '2026-01-15', kind: 'payment', repeat: 'monthly', amount: 40, currency: 'RON' }), /Calendar\/Internet\.md/)
    await call('calendar_add', { name: 'Ana', day: '1990-03-20', kind: 'birthday' })
    assert.match(await file('Calendar/Ana.md'), /kind: birthday\nday: 1990-03-20\nrepeat: yearly/)
    const march = await call('calendar', { from: '2026-03-01', to: '2026-03-31' })
    assert.match(march, /2026-03-15 +Internet +\(plată, lunar, 40 RON[\s\S]*2026-03-20 +Ana +\(zi de naștere, anual\)[\s\S]*Total în perioadă: 40 RON/)
    assert.match(await call('calendar_check', { note: 'Internet', day: '2026-03-15' }), /Bifat: Internet, 2026-03-15/)
    assert.match(await file('Calendar/Internet.md'), /paid: \[2026-03-15\]/)
    await fails('calendar_check', { note: 'Ana', day: '2026-03-20' }, /abonamentele și plățile/)
    await fails('calendar_check', { note: 'Internet', day: '2026-03-16' }, /nu cade/)
    await fails('calendar_add', { name: 'CLAUDE', day: '2026-01-01', kind: 'event' }, /./)
    const tf = (...a) => spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), ...a], { env, cwd: home, encoding: 'utf8' })
    assert.match(tf('calendar', 'add', 'Sala', '--day', '2026-02-01', '--kind', 'subscription', '--sum', '100', '--currency', 'RON').stdout, /Calendar\/Sala\.md/)
    assert.equal(tf('calendar', 'done', 'Sala', '--day', '2026-03-01').status, 0)
    const list = JSON.parse(tf('calendar', '--from', '2026-03-01', '--to', '2026-03-31', '--json').stdout)
    assert.deepEqual(list.entries.map((e) => [e.day, e.name, e.state]), [['2026-03-01', 'Sala', 'paid'], ['2026-03-15', 'Internet', 'paid'], ['2026-03-20', 'Ana', 'none']])
    assert.deepEqual(list.totals, { RON: 140 })
    assert.equal(tf('calendar', 'done', 'Sala', '--day', '2026-03-01', '--undo').status, 0)
    assert.equal(tf('calendar', '--from', 'ieri').status, 2)
    assert.match(tf('calendar', 'export', path.join(home, 'tot.ics')).stdout, /3 intrări/)
    assert.match(await fs.readFile(path.join(home, 'tot.ics'), 'utf8'), /^BEGIN:VCALENDAR\r\n[\s\S]*SUMMARY:Sala\r\n/)
    assert.equal(tf('calendar', 'export', path.join(home, 'tot.ics')).status, 1)
  })
  await step('notează în zi, adaugă și schimbă un fragment', async () => {
    assert.match(await call('jot', { text: 'O idee', day: '2026-01-02' }), /Days\/2026-01-02\.md/)
    assert.match(await file('Days/2026-01-02.md'), /O idee/)
    await call('append', { note: 'Cuptor', text: 'Și abur, cu $& la final.' })
    await call('edit', { note: 'Cuptor', old: '250 de grade', new: '240 de grade, $& cu tot' })
    assert.match(await file('Notes/Cuptor.md'), /240 de grade, \$& cu tot/)
    await fails('edit', { note: 'Cuptor', old: 'nu există', new: 'x' }, /nu apare/i)
  })
  await step('nu suprascrie ce s-a schimbat între timp', async () => {
    const v = (await call('read', { note: 'Cuptor' })).match(/versiune="([^"]+)"/)[1]
    await fs.appendFile(path.join(vault, 'Notes/Cuptor.md'), 'scris de om\n')
    assert.ok((await raw('rewrite', { note: 'Cuptor', version: v, text: 'tot altceva' })).isError)
    assert.match(await file('Notes/Cuptor.md'), /scris de om/)
    const w = (await call('read', { note: 'Cuptor' })).match(/versiune="([^"]+)"/)[1]
    await call('rewrite', { note: 'Cuptor', version: w, text: 'Text nou.\n' })
    assert.equal(await file('Notes/Cuptor.md'), 'Text nou.\n')
  })
  await step('redenumește cu legături, gunoi și înapoi', async () => {
    assert.match(await call('rename', { note: 'Cuptor', name: 'Cuptorul mare' }), /reparate în 1/)
    assert.match(await file('Notes/Pâine cu maia.md'), /\[\[Cuptorul mare/)
    await call('trash', { note: 'Cuptorul mare' })
    const at = (await call('list_trash')).match(/cale: (.+)/)[1]
    await call('restore', { path: at })
    assert.equal(await file('Notes/Cuptorul mare.md'), 'Text nou.\n')
  })
  await step('ține minte despre om, o singură dată și la tema potrivită', async () => {
    await call('remember', { fact: 'Preferă răspunsuri scurte.', topic: 'Cum lucrez' })
    await call('remember', { fact: 'Lucrează la Thinkfold.', topic: 'Proiecte' })
    await call('remember', { fact: 'Scrie în română.', topic: 'cum lucrez' })
    assert.match(await call('remember', { fact: 'Preferă răspunsuri scurte.' }), /Era deja/)
    assert.equal(await file('Notes/Despre mine.md'), '## Cum lucrez\n\n- Preferă răspunsuri scurte.\n- Scrie în română.\n\n## Proiecte\n\n- Lucrează la Thinkfold.\n')
    assert.match(await call('about_me'), /Preferă răspunsuri scurte/)
  })
  await step('păstrează conversația, fără secrete și fără dubluri', async () => {
    const c = { title: 'Despre maia', id: 'c1', messages: [{ who: 'me', text: 'Cheia e sk-ant-api03-abcdefghijklmnop' }, { who: 'ai', text: 'Bine.' }] }
    assert.match(await call('save_chat', c), /nouă/)
    assert.match(await call('save_chat', c), /neschimbată/)
    assert.match(await call('save_chat', { ...c, messages: [...c.messages, { who: 'me', text: 'Încă ceva' }] }), /adusă la zi/)
    const all = await fs.readdir(path.join(vault, 'Chats'))
    assert.equal(all.length, 1)
    const t = await file('Chats/' + all[0])
    assert.ok(!t.includes('abcdefghijklmnop')); assert.match(t, /Încă ceva/)
    assert.match(await call('search', { text: 'maia', kind: 'conversație' }), /1 găsite/)
  })
  await step('nu iese din folder și explică greșelile', async () => {
    await fs.writeFile(path.join(home, 'secret.md'), 'secret')
    for (const note of ['../secret.md', path.join(home, 'secret.md'), '.trash/x.md']) await fails('read', { note }, /Nu există/)
    assert.ok((await raw('restore', { path: '../secret.md' })).isError)
    await fails('read', { note: 'Pâine cu mai' }, /Poate: .*Pâine cu maia/)
    assert.ok((await raw('jot', { text: 'x', day: '../../x' })).isError)
  })
  await step('textele lungi vin pe bucăți', async () => {
    await call('create', { name: 'Lungă', text: 'cuvânt '.repeat(8000) + 'SFÂRȘIT' })
    const one = await call('read', { note: 'Lungă' })
    const next = +one.match(/from: (\d+)/)[1]
    assert.ok(one.length < 30_000 && !one.includes('SFÂRȘIT'))
    let t = one, at = next
    while (/from: (\d+)/.test(t)) { t = await call('read', { note: 'Lungă', from: at }); at = +(t.match(/from: (\d+)/)?.[1] ?? 0) }
    assert.match(t, /SFÂRȘIT/)
  })
  await step('unealta de import doar numără, până i se spune să scrie', async () => {
    assert.match(await call('import_chats', { from: ['claude-code', 'codex'] }), /Ar veni 0 conversații. Nu am scris nimic/)
  })
  await step('jurnalul spune cine ce a schimbat, fără textul notițelor', async () => {
    const all = (await fs.readFile(path.join(home, '.thinkfold/jurnal.jsonl'), 'utf8')).trim().split('\n').map(JSON.parse)
    assert.ok(all.some((e) => e.who === 'proba' && e.tool === 'create' && e.about === 'Cuptor'))
    assert.ok(!all.some((e) => ['search', 'read', 'import_chats'].includes(e.tool)) && !JSON.stringify(all).includes('250 de grade'))
  })
  await client.close()

  const other = async (args, more = {}) => {
    const c = new Client({ name: 'proba2', version: '1' })
    await c.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(away, 'thinkfold.mjs'), 'mcp', ...args], env: { ...env, ...more }, cwd: home, stderr: 'ignore' }))
    const names = (await c.listTools()).tools.map((t) => t.name); await c.close(); return names
  }
  const reads = ['about_me', 'calendar', 'folders', 'links', 'list_trash', 'read', 'recent', 'search', 'sources', 'tags', 'todos']
  await step('doar citire: din comandă și din regulile firmei', async () => {
    assert.deepEqual((await other(['--read-only'])).sort(), reads)
    const rules = path.join(home, 'reguli.json')
    await fs.writeFile(rules, '{"mcp":"read"}'); assert.deepEqual((await other([], { THINKFOLD_POLICY: rules })).sort(), reads)
    await fs.writeFile(rules, '{"conversations":false}'); assert.ok(!(await other([], { THINKFOLD_POLICY: rules })).includes('import_chats'))
    for (const bad of ['{"mcp":"off"}', '{"mpc":"read"}', '{']) { await fs.writeFile(rules, bad); await assert.rejects(other([], { THINKFOLD_POLICY: rules }), undefined, bad) }
  })

  await step('în engleză: fiecare unealtă răspunde, și la greșeli, fără vorbe în română', async () => {
    const at = path.join(home, 'English')
    const c = new Client({ name: 'probe', version: '1' })
    await c.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(away, 'thinkfold.mjs'), 'mcp'], env: { ...env, THINKFOLD_LANG: 'en', THINKFOLD_VAULT: at, THINKFOLD_HOME: path.join(home, 'en-home') }, cwd: home }))
    const said = []
    const ask = async (name, args = {}) => { const r = await c.callTool({ name, arguments: args }); said.push(r.content[0].text); return { text: r.content[0].text, bad: !!r.isError } }
    const ok = async (name, args) => { const r = await ask(name, args); assert.ok(!r.bad, `${name}: ${r.text}`); return r.text }
    const no = async (name, args, re) => { const r = await ask(name, args); assert.ok(r.bad, `${name} trebuia să refuze`); assert.match(r.text, re) }
    const tools = (await c.listTools()).tools
    said.push(c.getInstructions() ?? '', ...tools.flatMap((t) => [t.title, t.description, JSON.stringify(t.inputSchema)]))
    for (const p of (await c.listPrompts()).prompts) said.push(p.title, p.description, (await c.getPrompt({ name: p.name })).messages[0].content.text)
    const used = new Set()
    const tool = async (run, name, ...a) => { used.add(name); return run(name, ...a) }
    await tool(ok, 'about_me'); await tool(ok, 'tags'); await tool(ok, 'todos'); await tool(ok, 'folders'); await tool(ok, 'sources'); await tool(ok, 'list_trash')
    await tool(ok, 'new_folder', { name: 'Kitchen' })
    await tool(ok, 'create', { name: 'Bread', text: 'Feed it daily. See [[Oven]]. #food\n\n- [ ] Buy flour', folder: 'Kitchen' })
    await tool(no, 'create', { name: 'bread', text: 'x' }, /already exists/)
    await tool(ok, 'create', { name: 'Oven', text: 'Heat to 250.' })
    assert.match(await tool(ok, 'search', { text: 'feed daily' }), /1 found/)
    await tool(no, 'search', { text: '' }, /Say what you are looking for/)
    const version = (await tool(ok, 'read', { note: 'Oven' })).match(/version="([^"]+)"/)[1]
    await tool(no, 'read', { note: 'Nothing' }, /There is no/)
    await tool(ok, 'recent'); await tool(ok, 'links', { note: 'Oven' })
    await tool(ok, 'check_todo', { note: 'Bread', todo: 'Buy flour' })
    await tool(no, 'check_todo', { note: 'Bread', todo: 'Nope' }, /line changed/)
    await tool(ok, 'jot', { text: 'idea' })
    await tool(no, 'jot', { text: 'idea', day: '2026-02-30' }, /Wrong date/)
    await tool(ok, 'append', { note: 'Oven', text: 'More.' })
    await tool(ok, 'edit', { note: 'Oven', old: 'More.', new: 'Less.' })
    await tool(no, 'edit', { note: 'Oven', old: 'absent', new: 'x' }, /not there/)
    await tool(no, 'rewrite', { note: 'Oven', version: version, text: 'x' }, /changed somewhere else/)
    await tool(ok, 'rename', { note: 'Oven', name: 'Big oven' })
    await tool(no, 'rename', { note: 'Big oven', name: 'a/b' }, /can.t contain/)
    await tool(ok, 'move', { note: 'Big oven', folder: 'Kitchen' })
    await tool(no, 'move', { note: 'Big oven', folder: 'Attic' }, /There is no folder/)
    await tool(ok, 'pin', { note: 'Big oven' })
    await tool(ok, 'remember', { fact: 'Likes short answers.' })
    await tool(ok, 'save_chat', { title: 'Chat', messages: [{ who: 'me', text: 'hi' }] })
    await tool(no, 'save_chat', { title: 'Chat', messages: [{ who: 'ai', text: 'hi' }] }, /at least one message/)
    await tool(ok, 'wiki_write', { name: 'Starter', text: 'A starter is flour and water.', source: 'Bread' })
    await tool(no, 'wiki_write', { name: '***', text: 'x', source: 'Bread' }, /name/)
    await tool(ok, 'trash', { note: 'Big oven' })
    const bin = (await tool(ok, 'list_trash')).match(/path: (.+)/)[1]
    await tool(ok, 'restore', { path: bin })
    await tool(no, 'restore', { path: 'x.md' }, /isn’t in the trash/)
    await tool(ok, 'calendar_add', { name: 'Internet', day: '2026-01-15', kind: 'payment', repeat: 'monthly', amount: 40, currency: 'RON' })
    await tool(no, 'calendar_add', { name: 'Gym', day: '2026-02-30', kind: 'subscription' }, /date|day/i)
    assert.match(await tool(ok, 'calendar', { from: '2026-03-01', to: '2026-03-31' }), /Internet/)
    await tool(ok, 'calendar_check', { note: 'Internet', day: '2026-03-15' })
    await tool(no, 'calendar_check', { note: 'Internet', day: '2026-03-16' }, /Nothing falls/)
    await tool(ok, 'import_chats', { from: ['codex'] })
    assert.deepEqual([...used].sort(), tools.map((t) => t.name).sort())
    // Numele uneltelor, ale parametrilor și ale folderelor sunt și ele în engleză, în orice limbă.
    assert.deepEqual(said.join('\n').match(/\S*[ăâîșț]\S*|\b(și|sau|este|sunt|fără|notiță|dosar|cale)\b/gi), null)
    await c.close()
  })

  await step('mai multe servere deodată pe același folder nu pierd rânduri', async () => {
    const clients = await Promise.all([1, 2, 3, 4].map(async (n) => { const c = new Client({ name: 'p' + n, version: '1' }); await c.connect(new StdioClientTransport({ command: process.execPath, args: [path.join(away, 'thinkfold.mjs'), 'mcp'], env, cwd: home })); return c }))
    await clients[0].callTool({ name: 'create', arguments: { name: 'Comun', text: 'start' } })
    await Promise.all(Array.from({ length: 60 }, (_, i) => clients[i % 4].callTool({ name: 'append', arguments: { note: 'Comun', text: `rand-${i}.` } })))
    const text = await file('Notes/Comun.md')
    assert.deepEqual(Array.from({ length: 60 }, (_, i) => i).filter((i) => !text.includes(`rand-${i}.`)), [])
    for (const c of clients) await c.close()
  })

  await step('importul: numără fără să scrie, scrie la cerere, nu dublează', async () => {
    const dir = path.join(home, '.claude/projects/-x-proiect'); await fs.mkdir(dir, { recursive: true })
    const row = (type, text, more) => JSON.stringify({ type, timestamp: '2026-03-04T10:00:00Z', cwd: '/x/proiect', message: { content: text }, ...more }) + '\n'
    await fs.writeFile(path.join(dir, 's1.jsonl'), row('user', 'Cum leg notițele?', { turnOrigin: 'human' }) + row('assistant', [{ type: 'text', text: 'Cu paranteze.' }]))
    const run = (...a) => { const r = spawnSync(process.execPath, [path.join(away, 'thinkfold.mjs'), 'talks', ...a], { env, encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout }
    const count = async () => (await fs.readdir(path.join(vault, 'Chats'))).length
    const before = await count()
    assert.match(run(), /Ar veni 1 conversații[\s\S]*Nu am scris nimic/); assert.equal(await count(), before)
    assert.match(run('--write'), /Noi: 1/); assert.equal(await count(), before + 1)
    assert.match(run('--write'), /Noi: 0.*Neschimbate: 1/); assert.equal(await count(), before + 1)
    await fs.appendFile(path.join(dir, 's1.jsonl'), row('user', 'Mersi', { turnOrigin: 'human' }))
    assert.match(run('--write'), /Aduse la zi: 1/); assert.equal(await count(), before + 1)
  })
} finally {
  await client.close().catch(() => {})
  await fs.rm(home, { recursive: true, force: true })
}
console.log(bad ? `${bad} pași au căzut.` : 'Totul merge.')
process.exit(bad ? 1 : 0)
