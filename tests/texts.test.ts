import { describe, expect, it } from 'vitest'
import { HEAR, READ, TALKS, TEXTS } from '../src/content/texts'
import { explain } from '../src/lib/parse'

const HANGUL = /[가-힣]/, BANGLA = /[\u0980-\u09ff]/
describe('reading, listening and talk texts', () => {
  it('has enough of each, spread over the four levels', () => {
    expect([READ.length, HEAR.length, TALKS.length]).toEqual([40, 24, 24])
    for (const set of [READ, HEAR, TALKS]) for (const n of [1, 2, 3, 4]) expect(set.filter(t => t.level === n).length, `level ${n}`).toBeGreaterThanOrEqual(5)
    expect(new Set(TEXTS.map(t => t.id)).size).toBe(TEXTS.length)
  })
  it('grows from very short to well over a hundred words', () => {
    const mean = (n: number) => { const l = READ.filter(t => t.level === n); return l.reduce((a, t) => a + t.words, 0) / l.length }
    expect(READ[0].words).toBeLessThan(20)
    expect(mean(2)).toBeGreaterThan(mean(1)); expect(mean(3)).toBeGreaterThan(mean(2)); expect(mean(4)).toBeGreaterThan(mean(3))
    expect(mean(4)).toBeGreaterThan(125)
    for (const set of [READ, HEAR, TALKS]) for (let i = 1; i < set.length; i++) expect(set[i].at).toBeGreaterThan(set[i - 1].at)
  })
  it('is complete in Korean, Bangla and English', () => {
    for (const t of TEXTS) {
      if (t.kind !== 'S') expect(t.questions.length, t.id).toBeGreaterThanOrEqual(t.words < 45 ? 1 : 2)
      for (const l of [t, ...t.lines]) { expect(l.ko, t.id).toMatch(HANGUL); expect(l.ko).not.toMatch(BANGLA); expect(l.bn, t.id).toMatch(BANGLA); expect(l.en, t.id).not.toMatch(BANGLA) }
      for (const q of t.questions) { expect(q.options.length, t.id).toBe(3); expect(new Set(q.options.map(o => o.en)).size).toBe(3); for (const o of q.options) { expect(o.bn).toBeTruthy(); expect(o.en).toBeTruthy() } }
    }
  })
  it('can take every word apart', () => {
    const lost = TEXTS.flatMap(t => t.lines.flatMap(l => explain(l, undefined, t.fix).filter(w => !w.ok).map(w => `${t.id} ${w.core}`)))
    expect(lost).toEqual([])
  })
  it('uses the meaning fixed for a text', () => {
    const t = READ.find(x => x.id === 'R39')!, w = explain(t.lines[0], undefined, t.fix)
    expect(w.find(x => x.core === '이가')?.parts[0].en).toContain('rim')
  })
})
