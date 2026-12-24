import { spawn } from 'node:child_process'

/** Pornește varianta construită, pe un folder dat. */
export async function serve(vault, port, env = {}) {
  const p = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-H', '127.0.0.1', '-p', String(port)], { env: { ...process.env, THINKFOLD_VAULT: vault, THINKFOLD_HOME: vault + '-acasa', THINKFOLD_TAILSCALE: '', ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  let log = ''
  p.stdout.on('data', (d) => { log += d })
  p.stderr.on('data', (d) => { log += d })
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; i < 80; i++) {
    // Poate răspunde alt server, rămas pe portul ăsta: al nostru trebuie să fie în picioare și să fi spus că e gata.
    const up = await fetch(url + '/icon.svg').then((r) => r.ok, () => false)
    if (p.exitCode !== null) throw new Error(log)
    if (up && /Ready/.test(log)) return { url, log: () => log, stop: () => new Promise((ok) => { if (p.exitCode !== null || p.signalCode !== null) return ok(); const t = setTimeout(() => p.kill('SIGKILL'), 8000); p.once('exit', () => { clearTimeout(t); ok() }); p.kill() }) }
    await new Promise((ok) => setTimeout(ok, 150))
  }
  p.kill()
  throw new Error('Serverul nu a pornit.\n' + log)
}
