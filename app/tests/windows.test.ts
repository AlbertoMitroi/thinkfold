import path from 'node:path'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'

// Ce îi spunem lui PowerShell, verificat și fără Windows: programul se crede acolo, iar comenzile se strâng aici.
const said: string[] = []
const state = vi.hoisted(() => ({ native: false }))
vi.mock('../src/server/run', async (real) => ({ ...(await real<object>()), run: (_: string, args: string[]) => { said.push(args.at(-1)!); return { ok: true, code: 0, out: '', err: '' } } }))
vi.mock('../cli/native', async (real) => ({ ...(await real<object>()), has: () => state.native, mine: () => state.native }))
const was = Object.getOwnPropertyDescriptor(process, 'platform')!
beforeAll(() => { Object.defineProperty(process, 'platform', { ...was, value: 'win32' }) })
afterAll(() => { Object.defineProperty(process, 'platform', was) })

it('scurtătura din meniul Start: calea e calculată, nu luată drept text, iar aplicația nu moștenește argumentele vechi', async () => {
  const { shortcut } = await import('../cli/install')
  shortcut.add(); shortcut.has(); shortcut.mine(); state.native = true; shortcut.add(); shortcut.remove()
  expect(said).toHaveLength(6)
  // După o comandă PowerShell, `[Tip]::Metoda(...)` fără paranteze în jur e doar text.
  for (const code of said) { expect(code).toContain("'Thinkfold.lnk'"); expect(code).not.toMatch(/[a-z] \[IO\.Path\]/i) }
  expect(said[0]).toContain('conhost.exe'); expect(said[4]).toContain("$s.Arguments=''"); expect(said[4]).not.toContain('conhost')
  if (process.env.SPUSE) (await import('node:fs')).writeFileSync(path.resolve(process.env.SPUSE), JSON.stringify(said))
})
