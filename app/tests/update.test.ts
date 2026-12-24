import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { releases } from '../src/core/news'
import { lost } from '../src/server/run'
import { hold, newer, place, worker } from '../src/server/update'

const was = process.env.THINKFOLD_HOME
let home: string
beforeAll(() => { home = mkdtempSync(path.join(tmpdir(), 'thinkfold-update-')); process.env.THINKFOLD_HOME = home })
afterAll(() => { if (was === undefined) delete process.env.THINKFOLD_HOME; else process.env.THINKFOLD_HOME = was; rmSync(home, { recursive: true, force: true }) })

describe('actualizarea', () => {
  it('are scris ce e nou în versiunea de acum', () => {
    const { version } = JSON.parse(readFileSync('package.json', 'utf8'))
    expect(releases()[0].version).toBe(version); expect(releases()[0].items.length).toBeGreaterThan(0)
  })
  it('compară versiunile ca numere', () => {
    expect(newer('0.10.0', '0.9.9')).toBe(true); expect(newer('0.2.0', '0.2.0')).toBe(false); expect(newer('0.1.9', '0.2.0')).toBe(false)
  })
  it('o singură actualizare odată, iar una moartă nu blochează', () => {
    const other = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 20000)'], { stdio: 'ignore' })
    writeFileSync(path.join(home, 'update.lock'), String(other.pid)); expect(worker()).toBe(other.pid); expect(hold()).toBeNull(); other.kill()
    writeFileSync(path.join(home, 'update.lock'), '2147483646'); expect(worker()).toBeFalsy()
    const free = hold(); expect(free).toBeTypeOf('function'); free!(); expect(worker()).toBeFalsy()
  })
  it('nu se atinge de ce nu a pus npm', () => {
    expect(() => place('/x/pnpm/global/5/node_modules/thinkfold/cli/thinkfold.mjs')).toThrow(); expect(() => place(undefined)).toThrow()
  })
  it('știe când o pornire duce la un pachet șters', () => {
    const cli = path.join(home, 'thinkfold.mjs'); expect(lost(`'node' '${cli}' 'open'`)).toBe(true)
    writeFileSync(cli, ''); expect(lost(`'node' '${cli}' 'open'`)).toBe(false); expect(lost('altceva')).toBe(false)
  })
})
