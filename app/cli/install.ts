import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { t } from '../src/core/lang'
import os from 'node:os'
import path from 'node:path'
import { lost, me, run } from '../src/server/run'
import { CLI } from './app'
import { exe, has as native, mine, where } from './native'

/** Ce pune Thinkfold în sistem: pornirea odată cu calculatorul și iconița. Totul în contul omului, fără drepturi de administrator. */
const H = (...p: string[]) => path.join(process.env.THINKFOLD_USER || os.homedir(), ...p)
export const ICONS = path.join(path.dirname(CLI), '..', 'icons')
const icon = (ext: string) => path.join(ICONS, `thinkfold.${ext}`)
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const sh = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`
const ps = (s: string) => `'${s.replace(/'/g, "''")}'`
const put = (file: string, text: string, mode = 0o644) => { mkdirSync(path.dirname(file), { recursive: true }); writeFileSync(file, text, { mode }); chmodSync(file, mode) }
const RUN = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run'
/** Variabilele puse la instalare trebuie să ajungă și la pornirea automată. */
export const env = (): [string, string][] => [
  ...(process.env.THINKFOLD_HOME ? [['THINKFOLD_HOME', process.env.THINKFOLD_HOME] as [string, string]] : []),
  // La pornirea automată, sistemul dă un PATH scurt: fără el, Thinkfold nu ar mai găsi `claude`, `codex` sau `tailscale`.
  ['PATH', (process.env.PATH ?? '').split(path.delimiter).filter((d, i, all) => path.isAbsolute(d) && !/["\n]/.test(d) && existsSync(d) && all.indexOf(d) === i).join(path.delimiter)],
]
// Prima pornire a lui PowerShell poate dura peste jumătate de minut pe un calculator lent.
const powershell = (code: string) => run('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', code], 90_000)

const mac = () => H('Library', 'LaunchAgents', 'app.thinkfold.plist')
const unit = () => H('.config', 'systemd', 'user', 'thinkfold.service')
const quoted = (args: string[]) => args.map((a) => `"${a}"`).join(' ')

export const service = {
  has(): boolean {
    if (process.platform === 'win32') return run('reg', ['query', RUN, '/v', 'Thinkfold']).ok
    return existsSync(process.platform === 'darwin' ? mac() : unit())
  },
  /** E pusă, dar pornește un pachet care nu mai e acolo. */
  gone(): boolean {
    if (!this.has()) return false
    return lost(process.platform === 'win32' ? run('reg', ['query', RUN, '/v', 'Thinkfold']).out : readFileSync(process.platform === 'darwin' ? mac() : unit(), 'utf8'))
  },
  add() {
    const cmd = me('serve')
    if (process.platform === 'darwin') {
      put(mac(), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>app.thinkfold</string>
  <key>ProgramArguments</key><array>${cmd.map((a) => `<string>${xml(a)}</string>`).join('')}</array>
  <key>EnvironmentVariables</key><dict>${env().map(([k, v]) => `<key>${k}</key><string>${xml(v)}</string>`).join('')}</dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><dict><key>SuccessfulExit</key><false/></dict>
  <key>ThrottleInterval</key><integer>30</integer>
  <key>ProcessType</key><string>Interactive</string>
</dict></plist>
`)
    } else if (process.platform === 'win32') {
      // `conhost --headless` pornește fără fereastră neagră. Cheia Run nu cere drepturi de administrator.
      const r = run('reg', ['add', RUN, '/v', 'Thinkfold', '/t', 'REG_SZ', '/f', '/d', `conhost.exe --headless ${quoted(me('start'))}`])
      if (!r.ok) throw new Error(t('Windows nu a primit pornirea automată: {err}', 'Windows did not accept the autostart: {err}', { err: r.err.trim() }))
    } else {
      const had = existsSync(unit())
      put(unit(), `[Unit]\nDescription=Thinkfold\n\n[Service]\nExecStart=${quoted(cmd)}\n${env().map(([k, v]) => `Environment="${k}=${v.replace(/%/g, '%%')}"\n`).join('')}Restart=on-failure\nRestartSec=30\n\n[Install]\nWantedBy=default.target\n`)
      const r = run('systemctl', ['--user', 'enable', 'thinkfold.service'])
      // Fără systemd, un fișier rămas aici ar spune că pornirea automată merge.
      if (!r.ok && !had) rmSync(unit(), { force: true })
      if (!r.ok) throw new Error(t('systemd nu a primit pornirea automată: {err}', 'systemd did not accept the autostart: {err}', { err: r.err.trim() }))
    }
  },
  remove() {
    if (process.platform === 'win32') { if (this.has()) run('reg', ['delete', RUN, '/v', 'Thinkfold', '/f']); return }
    if (process.platform === 'darwin') {
      // Doar dacă e al nostru și chiar e pus: altfel launchctl ar umbla la alt cont.
      if (existsSync(mac()) && !process.env.THINKFOLD_USER) run('launchctl', ['bootout', `gui/${process.getuid?.()}/app.thinkfold`])
      rmSync(mac(), { force: true })
    } else if (existsSync(unit())) { run('systemctl', ['--user', 'disable', 'thinkfold.service']); rmSync(unit(), { force: true }) }
  },
}

const bundle = where
const desktop = () => H('.local', 'share', 'applications', 'thinkfold.desktop')
// `Create`: fără el, un folder lipsă dă un text gol, iar scurtătura ar ajunge în folderul din care a pornit comanda.
// Parantezele din jur contează: după `Test-Path` sau `Remove-Item`, PowerShell ia altfel calculul drept text și nu găsește nimic.
const START = "([IO.Path]::Combine([Environment]::GetFolderPath('Programs','Create'),'Thinkfold.lnk'))"
/** O aplicație făcută de noi, nu una cu același nume pusă de om. */
const ours = () => { try { return readFileSync(path.join(bundle(), 'Contents', 'Info.plist'), 'utf8').includes('app.thinkfold.local') } catch { return false } }

/** Iconița. Pe Mac, aplicația nativă e chiar ea; pe celelalte, scurtătura duce la aplicație, dacă e pusă. */
export const shortcut = {
  where: () => (process.platform === 'darwin' ? bundle() : process.platform === 'win32' ? t('meniul Start', 'the Start menu') : desktop()),
  has(): boolean { return process.platform === 'darwin' ? ours() : process.platform === 'win32' ? powershell(`if (Test-Path ${START}) { exit 0 } else { exit 1 }`).ok : existsSync(desktop()) },
  /** E a noastră și duce la pachetul ăsta, din același folder al Thinkfold. Doar pe asta o poate înlocui o actualizare. */
  mine(): boolean {
    if (!this.has()) return false
    if (native()) return mine()
    // Compară PowerShell, nu noi: ce scrie el în consolă pierde literele din afara codului de pagină, iar calea poate avea numele omului.
    if (process.platform === 'win32') return powershell(`if ((New-Object -ComObject WScript.Shell).CreateShortcut(${START}).Arguments.Contains(${ps(CLI)})) { exit 0 } else { exit 1 }`).ok
    let text = ''
    try { text = process.platform === 'darwin' ? readFileSync(path.join(bundle(), 'Contents', 'MacOS', 'thinkfold'), 'utf8') : readFileSync(desktop(), 'utf8') } catch {}
    return text.includes(CLI) && (process.platform !== 'darwin' || text.match(/THINKFOLD_HOME='([^']*)'/)?.[1] === process.env.THINKFOLD_HOME)
  },
  add() {
    const cmd = native() ? [exe()] : me('open')
    if (process.platform === 'darwin') {
      if (native()) return
      if (existsSync(bundle()) && !ours()) throw new Error(t('{bundle} există deja și nu e al nostru.', '{bundle} already exists and is not ours.', { bundle: bundle() }))
      const at = (...p: string[]) => path.join(bundle(), 'Contents', ...p)
      put(at('MacOS', 'thinkfold'), `#!/bin/sh\n${env().map(([k, v]) => `export ${k}=${sh(v)}\n`).join('')}exec ${cmd.map(sh).join(' ')} >/dev/null 2>&1\n`, 0o755)
      put(at('Info.plist'), `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Thinkfold</string>
  <key>CFBundleIdentifier</key><string>app.thinkfold.local</string>
  <key>CFBundleExecutable</key><string>thinkfold</string>
  <key>CFBundleIconFile</key><string>thinkfold</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSUIElement</key><true/>
</dict></plist>
`)
      mkdirSync(at('Resources'), { recursive: true })
      if (existsSync(icon('icns'))) copyFileSync(icon('icns'), at('Resources', 'thinkfold.icns'))
    } else if (process.platform === 'win32') {
      const r = powershell(`$s=(New-Object -ComObject WScript.Shell).CreateShortcut(${START}); ${native() ? `$s.TargetPath=${ps(exe())}; $s.Arguments='';` : `$s.TargetPath='conhost.exe'; $s.Arguments=${ps('--headless ' + quoted(cmd))};`} $s.IconLocation=${ps(icon('ico'))}; $s.Description='Thinkfold'; $s.Save()`)
      if (!r.ok) throw new Error(t('Windows nu a făcut scurtătura: {err}', 'Windows did not create the shortcut: {err}', { err: r.err.trim().split('\n')[0] }))
    } else put(desktop(), `[Desktop Entry]\nType=Application\nName=Thinkfold\nExec=${quoted(cmd)}\nIcon=${icon('png')}\nStartupWMClass=thinkfold\nCategories=Office;\n`)
  },
  remove() {
    if (process.platform === 'darwin') { if (ours()) rmSync(bundle(), { recursive: true }) }
    else if (process.platform === 'win32') powershell(`Remove-Item -ErrorAction SilentlyContinue ${START}`)
    else rmSync(desktop(), { force: true })
  },
}
