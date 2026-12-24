// Suitele, pe Linux, în Docker, pe calculatorul ăsta: `pnpm test:linux`, sau numai unele: `pnpm test:linux nativ mcp`.
// Ia fișierele din git, cu tot cu ce nu e încă salvat într-un commit, și nu scrie nimic în folderul de lucru.
// Bibliotecile și Electron rămân în volumul `thinkfold-linux`. Îl ștergi cu `docker volume rm thinkfold-linux`.
import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const app = path.join(import.meta.dirname, '..')
const read = (f) => JSON.parse(readFileSync(path.join(app, f), 'utf8'))
const { version, files } = read('cli/electron.json')
const image = `mcr.microsoft.com/playwright:v${read('node_modules/playwright/package.json').version}-noble`
const pnpm = read('package.json').packageManager.match(/pnpm@([\d.]+)/)[1]
const arch = process.arch === 'arm64' ? 'arm64' : 'x64'
const zip = `electron-v${version}-linux-${arch}.zip`
const all = { unit: 'pnpm test', mcp: 'node tests/mcp.mjs', pachet: 'node tests/pachet.mjs', nativ: 'xvfb-run -a node tests/nativ.mjs' }
const times = Number(process.argv.find((a) => a.startsWith('--ori='))?.slice(6)) || 1
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--')), names = asked.length ? asked : Object.keys(all)
for (const n of names) if (!all[n]) { console.error(`Nu știu suita „${n}”. Știu: ${Object.keys(all).join(', ')}.`); process.exit(2) }
if (spawnSync('docker', ['info'], { stdio: 'ignore', timeout: 10_000, killSignal: 'SIGKILL' }).status !== 0) { console.error('Docker nu e pornit sau nu răspunde.'); process.exit(2) }

// Aplicația nativă are nevoie de cutia izolată a lui Chromium, oprită implicit în Docker.
const run = `
set -e
export HOME=/v/acasa PNPM_HOME=/v/pnpm CI=1 NEXT_TELEMETRY_DISABLED=1 THINKFOLD_ELECTRON=/v/${zip}
mkdir -p $HOME /tmp/r && cd /tmp/r && tar xf - && cd app
[ -x /v/unelte/bin/pnpm ] || npm install -g --silent --prefix /v/unelte pnpm@${pnpm}
export PATH=/v/unelte/bin:$PATH
pnpm config set store-dir /v/store >/dev/null
pnpm install --frozen-lockfile --prefer-offline >/tmp/instalare.log 2>&1 || { tail -30 /tmp/instalare.log; exit 1; }
echo "${files[`linux-${arch}`].sha256}  $THINKFOLD_ELECTRON" | sha256sum -c --status 2>/dev/null || curl -fsSL -o $THINKFOLD_ELECTRON https://github.com/electron/electron/releases/download/v${version}/${zip}
pnpm -s pachet >/tmp/pachet.log 2>&1 || { tail -30 /tmp/pachet.log; exit 1; }
echo "Linux $(uname -m), Node $(node -v)"
one() { local t=$SECONDS; if bash -c "$2" >/tmp/$1.log 2>&1; then echo "✓ $1, $((SECONDS-t)) s"; else echo "✗ $1"; tail -60 /tmp/$1.log; return 1; fi; }
bad=0; for i in $(seq ${times}); do pids=; ${names.map((n) => `one ${n} '${all[n]}' & pids="$pids $!"`).join('; ')}; for p in $pids; do wait $p || bad=$((bad+1)); done; done
[ $bad = 0 ] || { echo "$bad nu au trecut."; exit 1; }`
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { cwd: app, encoding: 'utf8' }).trim()
const list = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', '.', ':!videos', ':!app/site/public/capturi', ':!app/site/public/og'], { cwd: root })
const tar = execFileSync('tar', ['cf', '-', '--no-xattrs', '--null', '-T', '-'], { cwd: root, input: list, maxBuffer: 1 << 30, env: { ...process.env, COPYFILE_DISABLE: '1' } })
spawnSync('docker', ['run', '--rm', '-v', 'thinkfold-linux:/v', image, 'chown', 'pwuser', '/v'])
const r = spawnSync('docker', ['run', '--rm', '-i', '--init', '--ipc=host', '-u', 'pwuser', '--security-opt', 'seccomp=unconfined', '-v', 'thinkfold-linux:/v', image, 'bash', '-c', run], { input: tar, stdio: ['pipe', 'inherit', 'inherit'] })
process.exit(r.status ?? 1)
