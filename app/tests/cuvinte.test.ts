// Cuvintele scrise în fișierele omului se recunosc în orice limbă, oricând ar fi fost scrise.
import { afterEach, expect, test } from 'vitest'
import { TAG, countWords, pieces, plain } from '../src/core/doc'
import { CODES, sentences, speak } from '../src/core/lang'
import { talkNote, turnsOf } from '../src/core/talks'
import { terms } from '../src/core/wiki'
import { word, words } from '../src/core/words'

afterEach(() => speak('ro'))

test('fiecare variantă e recunoscută, oricare ar fi limba de acum', () => {
  for (const l of CODES) {
    speak(l)
    for (const w of ['sources', 'me', 'footnotes', 'empty'] as const) expect(word(w), `${l} ${w}`).toMatch(new RegExp(`^${words(w)}$`))
    expect(word('page', { n: 12 }), l).toMatch(new RegExp(`^${words('page')}$`))
    expect(word('page', { n: 12 }), l).toContain('12')
    expect(word('from', { x: 'Contract.pdf (1)' }), l).toMatch(new RegExp(`^${words('from')}$`))
    expect(word('from', { x: 'Contract.pdf' }), l).toContain('Contract.pdf')
  }
  expect('Sourcess').not.toMatch(new RegExp(`^${words('sources')}$`))
})

test('o conversație adusă în japoneză se citește ca dialog și după trecerea la română', () => {
  speak('ja')
  const { text } = talkNote({ id: '1', source: 'claude', title: '', project: '', turns: [{ who: 'eu', text: 'こんにちは' }, { who: 'ai', text: 'はい' }] })
  speak('ro')
  expect(turnsOf(text.split('\n---\n')[1]).map((x) => [x.who, x.text])).toEqual([['eu', 'こんにちは'], ['ai', 'はい']])
})

test('etichetele și căutarea merg în orice alfabet', () => {
  expect([...'एक #उदाहरण और #सीखना। 例 #レシピ/ご飯 와 #요리 и #рецепты'.matchAll(TAG)].map((m) => m[2])).toEqual(['उदाहरण', 'सीखना', 'レシピ/ご飯', '요리', 'рецепты'])
  expect(plain('ガイド 한국어 हिन्दी')).toBe('ガイド 한국어 हिन्दी')
})

test('paginile înrudite se găsesc și fără spații între cuvinte', () => {
  const both = [...terms('賃貸契約の敷金は二か月分です')].filter((w) => terms('敷金は二か月分を支払う').has(w))
  expect(both.length).toBeGreaterThan(3)
  expect([...terms('short words here')]).toEqual(['short', 'words'])
})

test('cuvintele se numără și rândurile se rup și unde nu se pun spații', () => {
  expect(countWords('unu doi  trei\n')).toBe(3)
  expect(countWords('')).toBe(0)
  expect(countWords('賃貸契約の敷金は二か月分です。')).toBeGreaterThan(5)
  for (const s of ['Drum prin Japonia', '12月24日木曜日', '「復習」と注意力。', '일본 여행 경로', '你的笔记，和 AI 的记忆']) expect(pieces(s).join('')).toBe(s)
  expect(pieces('Drum prin Japonia')).toEqual(['Drum', ' prin', ' Japonia'])
  expect(pieces('12月24日木曜日').length).toBeGreaterThan(1)
  expect(pieces('「復習」と注意力。').some((p) => /^[」。、]|「$/.test(p))).toBe(false)
  speak('zh')
  expect(sentences(['一。', false, '二。'])).toBe('一。二。')
  speak('en')
  expect(sentences(['One.', '', 'Two.'])).toBe('One. Two.')
})
