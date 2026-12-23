import { readdirSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { chromium } from 'playwright'

/** Browserul Playwright, sau cel mai nou deja descărcat pe calculator. */
export async function browser() {
  try { return await chromium.launch() } catch (e) {
    const dir = path.join(os.homedir(), 'Library/Caches/ms-playwright')
    const all = readdirSync(dir).filter((d) => d.startsWith('chromium_headless_shell-')).sort((a, b) => +b.split('-')[1] - +a.split('-')[1])
    for (const d of all) for (const s of readdirSync(path.join(dir, d))) if (s.startsWith('chrome-headless-shell')) return chromium.launch({ executablePath: path.join(dir, d, s, 'chrome-headless-shell') })
    throw e
  }
}
