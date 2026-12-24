// Traducerile: fiecare limbă începută e întreagă și curată, iar ce e de tradus e strâns la zi.
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { beforeAll, expect, test } from 'vitest'
import { TEXT } from '../demo/seed'
// @ts-ignore scriptul e JavaScript simplu, fără tipuri
import { KEPT as SAME, PARTS, collect, compare, plurals, vercel, wrong } from '../scripts/limbi-lib.mjs'
import { language } from '../cli/args'
import { CODES, LANGS } from '../src/core/lang'
import done from '../src/limbi/gata.json'
import { KEPT, pseudo } from '../src/limbi/pseudo'
import { READY, listed } from '../src/limbi/ready'

type Source = { en: string; forms?: Record<string, string>; max?: number }
const ROOT = path.join(import.meta.dirname, '..')
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf8')
const others = CODES.filter((c) => c !== 'ro' && c !== 'en')
let parts: Record<string, Record<string, Source>>, problems: string[]

beforeAll(async () => { ({ parts, problems } = await collect()) }, 120_000)

test('toate textele se pot strânge', () => {
  expect(problems).toEqual([])
})

test('ce e de tradus e la zi (altfel: pnpm limbi)', () => {
  for (const p of PARTS as string[]) expect(Object.keys(JSON.parse(read(`src/limbi/_sursa/${p}.json`))), p).toEqual(Object.keys(parts[p]))
})

test('nicio frază lipită din bucăți (altfel: node scripts/limbi-trecere.mjs, apoi pnpm limbi)', () => {
  // Scriptul iese cu eroare și numește fișierele în care ar mai avea ce trece.
  expect(() => execFileSync(process.execPath, ['scripts/limbi-trecere.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' })).not.toThrow()
}, 120_000)

test('demo-ul găsește toate textele lui în părțile pe care le încarcă', () => {
  const strings = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : [])
  const held = new Set(['aplicatie', 'unelte', 'demo'].flatMap((p) => Object.keys(parts[p])))
  const known = new Set(Object.values(parts).flatMap((p) => Object.keys(p)))
  const lost = strings(TEXT.en).filter((s) => known.has(s) && !held.has(s))
  expect(lost).toEqual([])
})

test('fiecare limbă începută are toate textele, cu aceleași semne și forme de plural', () => {
  const full: string[] = []
  for (const c of others) {
    const { missing, broken, started } = compare(parts, c, LANGS[c].locale) as { missing: { key: string }[]; broken: { key: string; why: string }[]; started: boolean }
    if (!missing.length && !broken.length) full.push(c)
    if (!started) continue
    expect(missing.length, `${c}: lipsesc ${missing.slice(0, 3).map((m) => m.key).join(' | ')}`).toBe(0)
    expect(broken.slice(0, 10), c).toEqual([])
  }
  // În meniu, în sitemap și în `hreflang` intră doar limbile întregi.
  expect(done).toEqual(full)
  expect(read('site/vercel.json')).toBe(vercel(read('site/vercel.json'), ['ro', ...done]))
})

test('verificarea prinde ce strică o pagină', () => {
  const s = { en: 'Open <1>{name}</1> with `thinkfold open`', where: [] }
  expect(wrong('Abre <1>{name}</1> con `thinkfold open`', s, 'es-ES')).toBeUndefined()
  expect(wrong('Abre {name} con `thinkfold open`', s, 'es-ES')).toContain('alte semne')
  expect(wrong('Abre <1>{name}</1> con `thinkfold abrir`', s, 'es-ES')).toContain('alte semne')
  expect(wrong('Abre <1>{name}</1> \u2014 con `thinkfold open`', s, 'es-ES')).toBe('liniuță lungă')
  expect(wrong(' ', s, 'es-ES')).toBe('gol')
  const under = { en: 'Start with _one document._', where: [] }
  expect(wrong('Empieza con _un documento._', under, 'es-ES')).toBeUndefined()
  expect(wrong('Empieza con _un documento.', under, 'es-ES')).toContain('alte semne _')
  expect(wrong(s.en, s, 'es-ES')).toContain('la fel ca în engleză')
  expect(wrong(true, s, 'es-ES')).toBeUndefined()
  expect(wrong('Claude Code', { en: 'Claude Code' }, 'es-ES')).toBeUndefined()
  const help = { en: 'Setup\n  setup              install the app\n  phone on|off       turn access on or off', where: [] }
  expect(wrong('Preparar\n  setup              instalar la app\n  phone on|off       activar el acceso', help, 'es-ES')).toBeUndefined()
  expect(wrong('Preparar\n  instalar           instalar la app\n  phone on|off       activar el acceso', help, 'es-ES')).toContain('nu se traduce')
  const many = { en: '{n} notes', forms: { one: 'one note', other: '{n} notes' } }
  expect(wrong({ one: 'jedna notatka', few: '{n} notatki', many: '{n} notatek', other: '{n} notatki' }, many, 'pl-PL')).toBeUndefined()
  expect(wrong({ one: 'jedna notatka', other: '{n} notatki' }, many, 'pl-PL')).toContain('lipsește forma')
  // La rusă „one” prinde și 21, deci are nevoie de număr.
  expect(wrong({ one: 'заметка', few: '{n} заметки', many: '{n} заметок', other: '{n} заметки' }, many, 'ru-RU')).toContain('one:')
  expect(plurals('ja-JP')).toEqual([{ form: 'other', one: false }])
})

test('la instalare, limba se alege cu numărul, codul sau numele ei', () => {
  const list = listed('en', 'ro')
  expect(list.slice(0, 3)).toEqual(['en', 'ro', 'es'])
  expect([...list].sort()).toEqual([...READY].sort())
  expect(listed('fr', 'en').slice(0, 2)).toEqual(['fr', 'en'])
  for (const [said, l] of [['', 'en'], [' 2 ', 'ro'], ['RO', 'ro'], ['romana', 'ro'], ['Română', 'ro'], ['espanol', 'es'], ['id', 'id'], ['日本語', 'ja'], ['한국어', 'ko'], ['рус', 'ru']] as const) expect(language(said, list), said).toBe(l)
  // „p” e și portugheza, și poloneza: mai întreabă.
  for (const said of ['0', '99', 'p', 'klingon', '-1']) expect(language(said, list), said).toBeUndefined()
})

test('limba de probă trece aceeași verificare, deci păstrează tot ce trebuie păstrat', () => {
  expect(KEPT.source).toBe(SAME.source)
  const bad = Object.values(parts).flatMap((p) => Object.values(p)).flatMap(({ max: _, ...s }) => {
    const value = s.forms ? { one: pseudo(s.forms.one), other: pseudo(s.forms.other) } : pseudo(s.en)
    const why = wrong(value, s, LANGS.xx.locale)
    return why && !why.includes('la fel ca în engleză') ? [`${s.en.slice(0, 60)}: ${why}`] : []
  })
  expect(bad.slice(0, 10)).toEqual([])
})

test('un „da” din terminal se înțelege în orice limbă', async () => {
  const { agrees } = await import('../cli/args')
  const { learn, speak } = await import('../src/core/lang')
  try {
    learn('es', { 'Y/n': 'S/n' }); speak('es')
    expect(['s', 'Sí', 'y'].map(agrees)).toEqual([true, true, true])
    expect(['n', 'No', ''].map(agrees)).toEqual([false, false, false])
    speak('en')
    expect(agrees('s')).toBe(false)
  } finally { learn('es', {}); speak('ro') }
})
