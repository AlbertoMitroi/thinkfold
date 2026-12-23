import { describe, expect, it } from 'vitest'
import { cut, has, put } from '../src/core/jsonc'

const MINE = { command: 'node', args: ['a', 'mcp'] }
const clean = (t: string) => JSON.parse(t.replace(/^\s*\/\/.*$/gm, '').replace(/,(\s*[}\]])/g, '$1'))
describe('schimbarea unui fișier JSON al altui program', () => {
  it('într-un fișier gol sau lipsă', () => expect(clean(put('', ['mcpServers', 'thinkfold'], MINE))).toEqual({ mcpServers: { thinkfold: MINE } }))
  it('păstrează comentariile, ordinea și virgula de la coadă', () => {
    const t = '{\n  // al meu\n  "tema": "alba", /* bine */\n  "mcpServers": {\n    "altul": { "url": "https://x//y" },\n  },\n}\n'
    const next = put(t, ['mcpServers', 'thinkfold'], MINE)
    expect(next).toContain('// al meu'); expect(next).toContain('/* bine */')
    expect(has(next, ['mcpServers', 'thinkfold'])).toBe(true); expect(has(next, ['mcpServers', 'altul'])).toBe(true)
    expect(cut(next, ['mcpServers', 'thinkfold'])).toBe(t)
  })
  it('pune și scoate fără să lase urme, oricum e scris fișierul', () => {
    for (const t of ['{}\n', '{"a":1}', '{"mcpServers":{}}', '{"mcpServers":{"altul":{"command":"x"}},"tema":"alba"}', '{\r\n\t"mcpServers": {\r\n\t\t"altul": 1\r\n\t}\r\n}\r\n']) {
      const next = put(t, ['mcpServers', 'thinkfold'], MINE)
      expect(clean(next).mcpServers.thinkfold, t).toEqual(MINE)
      const back = clean(cut(next, ['mcpServers', 'thinkfold'])); const was = clean(t)
      expect({ mcpServers: {}, ...back }, t).toEqual({ mcpServers: {}, ...was })
    }
  })
  it('înlocuiește ce era și scoate ultimul din rând', () => {
    const t = '{ "m": { "a": 1, "thinkfold": { "x": [1, "}"] } } }'
    expect(clean(put(t, ['m', 'thinkfold'], 2))).toEqual({ m: { a: 1, thinkfold: 2 } })
    expect(cut(t, ['m', 'thinkfold'])).toBe('{ "m": { "a": 1 } }')
  })
  it('ultimul scos nu lasă o virgulă în urmă, nici după un comentariu', () => {
    const t = '{\n  "m": {\n    "a": { "x": 1 }, // al meu, cu virgulă\n    "thinkfold": 1\n  }\n}\n'
    const back = cut(t, ['m', 'thinkfold'])
    expect(back).toBe('{\n  "m": {\n    "a": { "x": 1 } // al meu, cu virgulă\n  }\n}\n')
  })
  it('nu ghicește: fișierul stricat rămâne neatins', () => {
    for (const t of ['{"a":', '[]', '{"a":1} x', '{a:1}', '{"a" 1}', '{"mcpServers":[]}']) expect(() => put(t, ['mcpServers', 'thinkfold'], 1), t).toThrow(SyntaxError)
  })
})
