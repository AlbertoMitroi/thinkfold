import { expect, test } from 'vitest'
import { SOURCES } from '../src/ui/history/sources'
import { TEXT } from '../src/ui/history/text'

const steps = (lang: 'en' | 'ro') => TEXT[lang].chapters.map((c) => c.steps.map((s) => s.id))

test('aceleași repere, în aceeași ordine, în ambele limbi', () => {
  expect(steps('ro')).toEqual(steps('en'))
  expect(steps('en').flat()).toHaveLength(11)
})
test('fără liniuța lungă', () => {
  expect(JSON.stringify([TEXT, SOURCES])).not.toMatch(/\u2014/)
})
test('fiecare sursă are un link sigur și apare o singură dată', () => {
  const urls = Object.values(SOURCES).map((s) => s.url)
  expect(urls.every((u) => u.startsWith('https://'))).toBe(true)
  expect(new Set(urls).size).toBe(urls.length)
})
