// Un registru npm inventat, pe calculatorul ăsta: actualizarea se încearcă până la capăt, fără să se publice nimic.
// E un proces separat, fiindcă testele cheamă comanda cu `spawnSync`, iar atunci procesul lor nu poate răspunde.
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { appendFileSync, promises as fs, readFileSync } from 'node:fs'
import http from 'node:http'
import path from 'node:path'

if (process.argv[2] === '--serve') {
  const dir = process.argv[3]
  const s = http.createServer((q, r) => {
    appendFileSync(path.join(dir, 'cereri.txt'), q.url + '\n')
    try {
      const all = JSON.parse(readFileSync(path.join(dir, 'pachet.json'), 'utf8'))
      if (q.url.split('?')[0] === '/thinkfold') return r.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(all))
      const f = q.url.match(/^\/thinkfold\/-\/([\w.-]+\.tgz)$/)?.[1]
      if (f) return r.writeHead(200).end(readFileSync(path.join(dir, f)))
    } catch {}
    r.writeHead(404, { 'Content-Type': 'application/json' }).end('{}')
  })
  s.listen(0, '127.0.0.1', () => process.stdout.write(String(s.address().port) + '\n'))
}

/** `made`: folderul `pachet/thinkfold`. Versiunile noi sunt același pachet, cu alt număr. */
export async function registry(dir, made, env) {
  await fs.mkdir(dir, { recursive: true })
  const p = spawn(process.execPath, [import.meta.filename, '--serve', dir], { stdio: ['ignore', 'pipe', 'inherit'] })
  const url = `http://127.0.0.1:${await new Promise((ok) => p.stdout.once('data', (d) => ok(String(d).trim())))}/`
  const now = JSON.parse(readFileSync(path.join(made, 'package.json'), 'utf8'))
  const all = { name: 'thinkfold', 'dist-tags': {}, versions: {} }
  const save = () => fs.writeFile(path.join(dir, 'pachet.json'), JSON.stringify(all))
  await save()
  const swap = async (f, to) => { const t = await fs.readFile(f, 'utf8'); if (t.includes(now.version)) await fs.writeFile(f, t.replaceAll(now.version, to)) }
  return {
    url, stop: () => p.kill(),
    asked: async () => (await fs.readFile(path.join(dir, 'cereri.txt'), 'utf8').catch(() => '')).split('\n').filter((l) => l.startsWith('/thinkfold')),
    async publish(version, { broken = false } = {}) {
      const copy = path.join(dir, 'lucru')
      await fs.rm(copy, { recursive: true, force: true }); await fs.cp(made, copy, { recursive: true })
      for (const f of await fs.readdir(copy, { recursive: true })) if (!f.startsWith('node_modules') && /^(package\.json|cli[\\/].*\.mjs|server[\\/]\.next-pachet[\\/].*\.(js|json|html|rsc))$/.test(f)) await swap(path.join(copy, f), version)
      const file = `thinkfold-${version}.tgz`
      execFileSync('npm', ['pack', '--pack-destination', dir, '--ignore-scripts'], { cwd: copy, env: { ...process.env, ...env }, stdio: 'ignore', shell: process.platform === 'win32' })
      const data = await fs.readFile(path.join(dir, file))
      const manifest = JSON.parse(await fs.readFile(path.join(copy, 'package.json'), 'utf8'))
      all.versions[version] = { ...manifest, _id: `thinkfold@${version}`, dist: { tarball: `${url}thinkfold/-/${file}`, integrity: 'sha512-' + createHash('sha512').update(data).digest('base64'), shasum: createHash('sha1').update(data).digest('hex') } }
      all['dist-tags'].latest = version
      if (broken) await fs.writeFile(path.join(dir, file), data.subarray(0, 5000))
      await save(); await fs.rm(copy, { recursive: true, force: true })
    },
  }
}
