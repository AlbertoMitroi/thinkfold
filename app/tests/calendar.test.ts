import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { type Entry, between, dueDay, entryNote, frontFields, ics, lateOnes, occurrences, parseEvery, readEntry, setFields, sheetDays, totals, weekStart, writeEvery } from '../src/core/calendar'
import { Vault } from '../src/server/vault'
import { today } from '../src/core/doc'
import { ALIASES, LOGOS } from '../src/ui/calendar/logos'
import { findLogo } from '../src/ui/calendar/tile'

const e = (over: Partial<Entry>): Entry => ({ kind: 'subscription', paid: [], bad: [], ...over })

describe('repetarea', () => {
  it('31 cade pe ultima zi în lunile scurte și revine la 31', () => {
    expect(occurrences(e({ day: '2026-01-31', every: [1, 'm'] }), '2026-01-01', '2026-05-31')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30', '2026-05-31'])
  })
  it('29 februarie, anual', () => {
    expect(occurrences(e({ day: '2024-02-29', every: [12, 'm'] }), '2025-01-01', '2028-12-31')).toEqual(['2025-02-28', '2026-02-28', '2027-02-28', '2028-02-29'])
  })
  it('săptămânal peste trecerea la ora de vară, în orice fus orar', () => {
    const was = process.env.TZ
    for (const tz of ['Europe/Bucharest', 'America/Havana', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
      process.env.TZ = tz
      expect(occurrences(e({ day: '2026-03-22', every: [7, 'd'] }), '2026-03-22', '2026-04-05'), tz).toEqual(['2026-03-22', '2026-03-29', '2026-04-05'])
      expect(occurrences(e({ day: '2026-10-18', every: [7, 'd'] }), '2026-10-25', '2026-11-01'), tz).toEqual(['2026-10-25', '2026-11-01'])
    }
    if (was === undefined) delete process.env.TZ
    else process.env.TZ = was
  })
  it('început în viitor și oprit la mijloc', () => {
    expect(occurrences(e({ day: '2027-05-10', every: [1, 'm'] }), '2027-01-01', '2027-04-30')).toEqual([])
    expect(occurrences(e({ day: '2026-01-10', every: [1, 'm'], until: '2026-03-09' }), '2026-01-01', '2026-12-31')).toEqual(['2026-01-10', '2026-02-10'])
    expect(occurrences(e({ day: '2026-01-10', every: [1, 'm'], until: '2026-03-10' }), '2026-03-01', '2026-12-31')).toEqual(['2026-03-10'])
  })
  it('la N zile și la N luni, departe de început', () => {
    expect(occurrences(e({ day: '2020-01-01', every: [10, 'd'] }), '2026-06-01', '2026-06-30')).toEqual(['2026-06-08', '2026-06-18', '2026-06-28'])
    expect(occurrences(e({ day: '2001-11-30', every: [3, 'm'] }), '2026-01-01', '2026-12-31')).toEqual(['2026-02-28', '2026-05-30', '2026-08-30', '2026-11-30'])
  })
  it('o singură dată', () => {
    expect(occurrences(e({ day: '2026-02-01' }), '2026-02-01', '2026-02-01')).toEqual(['2026-02-01'])
    expect(occurrences(e({ day: '2026-02-01' }), '2026-02-02', '2026-03-01')).toEqual([])
  })
  it('cuvintele de repetare, în ambele limbi', () => {
    for (const [words, want] of [['monthly', 'monthly'], ['Monthly', 'monthly'], ['săptămânal', 'weekly'], ['yearly', 'yearly'], ['2 luni', '2 months'], ['10 zile', '10 days'], ['lunar', 'monthly'], ['anual', 'yearly'], ['1 an', 'yearly'], ['2 weeks', '14 days'], ['once', null]] as const)
      expect(writeEvery(parseEvery(words)), words).toBe(want)
    for (const bad of ['des', '0 zile', 'toString', 'constructor', 5]) expect(parseEvery(bad), String(bad)).toBeUndefined()
  })
})

describe('antetul', () => {
  it('un câmp greșit nu strică restul', () => {
    const got = readEntry({ kind: 'abonamnt', day: '2026-02-30', repeat: 'des', amount: 'mult', currency: 'RON', paid: ['2026-01-05', 'ieri'] })
    expect(got).toMatchObject({ kind: 'event', day: undefined, every: undefined, sum: undefined, currency: 'RON', paid: ['2026-01-05'] })
    expect(got.bad.sort()).toEqual(['amount', 'day', 'kind', 'paid', 'repeat'])
  })
  it('sume scrise de mână', () => {
    expect(['12,50', '1.234,50', 7, '7.5'].map((v) => readEntry({ day: '2026-01-01', amount: v }).sum)).toEqual([12.5, 1234.5, 7, 7.5])
  })
  it('schimbarea unui câmp păstrează ce a scris omul', () => {
    const text = '---\n# abonamentul casei\nfel: abonament\nzi: 2026-01-05\naltceva: [a, b]\nplatit:\n  - 2026-01-05\n---\n\nVezi [[Casă]].\n'
    const out = setFields(text, { amount: 30, until: null })!
    for (const line of ['# abonamentul casei', 'altceva: [a, b]', '  - 2026-01-05', 'amount: 30', 'Vezi [[Casă]].']) expect(out).toContain(line)
    expect(setFields('---\nkind: [\n---\nx', { amount: 1 })).toBeNull()
    expect(setFields('---\n- o listă\n---\nx', { amount: 1 })).toBeNull()
    expect(setFields('doar text\n', { day: '2026-01-01' })).toBe('---\nday: 2026-01-01\n---\n\ndoar text\n')
    expect(setFields('---\r\nday: 2026-01-01\r\n---\r\nx\r\n', { amount: 2 })).toBe('---\r\nday: 2026-01-01\r\namount: 2\r\n---\r\nx\r\n')
  })
  it('ce scrie formularul se citește la loc', () => {
    const text = entryNote(frontFields({ kind: 'payment', day: '2026-01-31', every: 'monthly', sum: '12,5', currency: 'EUR', tag: '#casă' }))
    expect(text).toBe('---\nkind: payment\nday: 2026-01-31\nrepeat: monthly\namount: 12.5\ncurrency: EUR\ntags: [casă]\n---\n')
    expect(() => frontFields({ day: '31.01.2026' })).toThrow()
    expect(() => frontFields({ currency: 'RON\nfel: x' })).toThrow()
    expect(() => frontFields({ logo: '../secret' })).toThrow()
  })
})

describe('foaia și socotelile', () => {
  const items = [
    { path: 'Calendar/Internet.md', name: 'Internet', cal: e({ kind: 'payment', day: '2026-01-15', every: [1, 'm'], sum: 40.1, currency: 'RON', paid: ['2026-02-15'] }) },
    { path: 'Calendar/Muzică.md', name: 'Muzică', cal: e({ day: '2026-03-02', every: [1, 'm'], sum: 5, currency: 'EUR', from: '2026-03-01' }) },
    { path: 'Calendar/Ana, 30; ani.md', name: 'Ana, 30; ani', cal: e({ kind: 'birthday', day: '2026-03-20', every: [12, 'm'] }) },
  ]
  it('restanțele nu trec de ziua de la care urmărim', () => {
    expect(lateOnes(items, '2026-03-16').map((o) => `${o.it.name} ${o.day}`)).toEqual(['Internet 2026-01-15', 'Muzică 2026-03-02', 'Internet 2026-03-15'])
    expect(dueDay(items[0].cal, '2026-03-16')).toBe('2026-01-15')
    expect(dueDay(items[1].cal, '2026-03-01')).toBe('2026-03-02')
    expect(dueDay(items[2].cal, '2026-03-16')).toBe('2026-03-20')
    expect(between(items, '2026-03-01', '2026-03-31', '2026-03-16').map((o) => o.state)).toEqual(['late', 'late', 'none'])
  })
  it('totaluri pe monedă, fără conversii și fără erori de virgulă', () => {
    expect(totals(items, '2026-01-01', '2026-03-31')).toEqual([['RON', 120.3], ['EUR', 5]])
  })
  it('săptămâna începe după limbă', () => {
    expect([weekStart('ro-RO'), weekStart('en-GB'), weekStart('en-US'), weekStart('nu!')]).toEqual([0, 0, 6, 0])
    const feb = sheetDays('2027-02', 0)
    expect([feb.length, feb[0], feb.at(-1)]).toEqual([28, '2027-02-01', '2027-02-28'])
    expect(sheetDays('2026-03', 6)[0]).toBe('2026-03-01')
    expect(sheetDays('2026-03', 0)).toHaveLength(42)
  })
  it('export .ics', () => {
    const out = ics([...items, { path: 'Calendar/Chirie.md', name: 'Chirie', cal: e({ day: '2026-01-31', every: [1, 'm'], until: '2026-12-31' }) }], new Date('2026-01-01T10:00:00Z'))
    expect(out).toContain('DTSTART;VALUE=DATE:20260115\r\nRRULE:FREQ=MONTHLY\r\nSUMMARY:Internet')
    expect(out).toContain('RRULE:FREQ=YEARLY\r\nSUMMARY:Ana\\, 30\\; ani')
    expect(out).toContain('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1;UNTIL=20261231')
    expect(out.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)).toBe(true)
  })
})

describe('în folder', () => {
  let dir: string
  let v: Vault
  const get = (rel: string) => fs.readFile(path.join(dir, rel), 'utf8')
  beforeEach(async () => { dir = await fs.mkdtemp(path.join(os.tmpdir(), 'thinkfold-')); v = new Vault(dir) })
  afterEach(() => fs.rm(dir, { recursive: true, force: true }))

  it('adaugă, bifează, schimbă și oprește', async () => {
    const { path: p } = await v.addEntry('Netflix', { kind: 'subscription', day: '2020-01-31', every: 'monthly', sum: 10, currency: 'EUR' })
    expect(p).toBe('Calendar/Netflix.md')
    expect(await get(p)).toContain(`since: ${today().slice(0, 8)}01`)
    await v.tick(p, '2020-02-29', true)
    await v.tick(p, '2020-01-31', true)
    expect(await get(p)).toContain('paid: [2020-01-31, 2020-02-29]')
    await expect(v.tick(p, '2020-02-28', true)).rejects.toMatchObject({ status: 400 })
    await v.tick(p, '2020-01-31', false)
    await v.editEntry(p, { sum: 12, until: '2020-06-30' })
    expect(await get(p)).toMatch(/amount: 12[\s\S]*paid: \[2020-02-29\][\s\S]*until: 2020-06-30/)
    const item = (await v.list()).find((i) => i.path === p)!
    expect(item.cal).toMatchObject({ kind: 'subscription', day: '2020-01-31', sum: 12, until: '2020-06-30', paid: ['2020-02-29'], bad: [] })
  })
  it('nu scrie peste o notiță cu același nume și nu iese din Calendar/', async () => {
    await v.create('Netflix', 'note')
    expect((await v.addEntry('Netflix', { day: '2026-01-01' })).path).toBe('Calendar/Netflix (eveniment).md')
    const { path: p } = await v.addEntry('Netflix', { day: '2026-01-02' })
    expect(p).toBe('Calendar/Netflix (eveniment 2).md')
    await expect(v.editEntry('Notes/Netflix.md', { sum: 1 })).rejects.toMatchObject({ status: 400 })
    await expect(v.editEntry('Calendar/Lipsă.md', { sum: 1 })).rejects.toMatchObject({ status: 404 })
    await expect(v.addEntry('a/b', { day: '2026-01-01' })).rejects.toMatchObject({ status: 400 })
    await expect(v.addEntry('Fără zi', {})).rejects.toMatchObject({ status: 400 })
  })
  it('un antet stricat nu se rescrie', async () => {
    await fs.mkdir(path.join(dir, 'Calendar'), { recursive: true })
    await fs.writeFile(path.join(dir, 'Calendar/X.md'), '---\nzi: [\n---\ntext')
    await v.list()
    await expect(v.editEntry('Calendar/X.md', { sum: 1 })).rejects.toMatchObject({ status: 409 })
    expect(await get('Calendar/X.md')).toBe('---\nzi: [\n---\ntext')
  })
})

describe('siglele', () => {
  it('se găsesc după numele sub care le scrie omul', () => {
    const find = (name: string) => findLogo(name, { LOGOS, ALIASES })
    expect(['ChatGPT Plus', 'Amazon Prime', 'Disney+', 'Microsoft 365', 'Microsoft Copilot', 'Google Drive 2 TB', 'Adobe Photoshop'].map(find)).toEqual(['openai', 'primevideo', 'disneyplus', 'microsoft', 'microsoftcopilot', 'googledrive', 'adobe'])
    for (const id of Object.values(ALIASES)) expect(LOGOS).toHaveProperty([id])
  })
  it('cele color nu pot rula și nu cer nimic de pe net', () => {
    const color = Object.entries(LOGOS).filter(([, l]) => !l[2])
    expect(color.length).toBeGreaterThan(20)
    for (const [id, [, , , art]] of color) expect(art, id).not.toMatch(/<script|<image|<foreignObject|<!ENTITY|@import|\son\w+\s*=|href\s*=\s*["'](?!#)|url\(\s*["']?(?!#)/i)
  })
})
