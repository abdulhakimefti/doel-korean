import { describe, expect, it } from 'vitest'
import { PAPERS_T, PRACTICE, READING, TYPES } from '../src/content/topik'
import { WRITING } from '../src/content/topikWriting'
import { estimate, fits, letters, marks, needWriting, poolFor } from '../src/lib/topik'
import { fresh } from '../src/lib/store'

const all = [...PAPERS_T.flatMap(p => p.qs), ...PRACTICE], bangla = /[ঀ-৿]/, hangul = /[가-힣]/
describe('TOPIK questions', () => {
  it('gives every paper 25 listening and 25 reading questions', () => PAPERS_T.forEach(p => {
    expect([p.id, p.qs.filter(q => q.skill === 'L').length, p.qs.filter(q => q.skill === 'R').length]).toEqual([p.id, 25, 25])
    expect(p.qs.findIndex(q => q.skill === 'R')).toBe(25)
  }))
  it('is complete: a question, something to hear or read, four different choices and a reason in two languages', () => all.forEach(q => {
    expect(q.ask, q.id).toMatch(hangul); expect(q.ask, q.id).not.toMatch(bangla)
    if (q.skill === 'L') { expect(q.talk.length, q.id).toBeGreaterThan(0); expect(q.text, q.id).toBe('') } else expect(q.text, q.id).toMatch(hangul)
    expect(new Set(q.opts).size, q.id).toBe(4); q.opts.forEach(o => { expect(o, q.id).toBeTruthy(); expect(o, q.id).not.toMatch(bangla) })
    expect(q.why.bn, q.id).toMatch(bangla); expect(q.why.en, q.id).toMatch(/[A-Za-z]/); expect(q.why.en, q.id).not.toMatch(bangla)
  }))
  it('marks what is underlined and what is missing', () => all.forEach(q => {
    if (q.type === 'mean') expect(q.text, q.id).toMatch(/\[.+\]/)
    if (q.type === 'gram' || q.type === 'blank') expect(q.text.match(/\( {8}\)/g), q.id).toHaveLength(1)
    if (q.type === 'order') { expect(q.text.match(/\([가나다라]\)/g), q.id).toHaveLength(4); q.opts.forEach(o => expect([...o.replace(/[()-]/g, '')].sort().join(''), q.id).toBe('가나다라')) }
  }))
  it('has no question twice', () => { const seen = all.map(q => q.same ? q.id : q.text + q.talk.map(t => t.ko).join()); expect(seen.length).toBe(new Set(seen).size) })
  it('spreads right answers over the four places', () => PAPERS_T.forEach(p => [0, 1, 2, 3].forEach(n => expect(p.qs.filter(q => q.right === n).length).toBeGreaterThan(9))))
  it('does not give answers away by length', () => { const n = all.filter(q => q.type !== 'order' && q.opts.every((o, i) => i === q.right || o.length < q.opts[q.right].length)).length; expect(n / all.length).toBeLessThan(0.33) })
  it('has practice for every type and keeps unsat papers out of it', () => {
    const s = fresh();
    (Object.keys(TYPES) as (keyof typeof TYPES)[]).forEach(t => expect(poolFor(t, s).length, t).toBeGreaterThanOrEqual(3))
    expect(poolFor('gram', s).every(q => q.id.startsWith('x'))).toBe(true)
    s.topik.papers.p1 = { L: 1, R: 1, at: 1 }
    expect(poolFor('gram', s).some(q => q.id.startsWith('p1'))).toBe(true); expect(READING).toContain('gram')
  })
})
describe('TOPIK writing and score', () => {
  it('has model answers of the length the exam asks for', () => Object.entries(WRITING).forEach(([k, w]) => {
    const a = letters(w.chartModel), b = letters(w.essayModel)
    expect([k, a >= 200 && a <= 300, a]).toEqual([k, true, a]); expect([k, b >= 600 && b <= 700, b]).toEqual([k, true, b])
    expect(w.chart.bars.reduce((n, x) => n + x[1], 0)).toBe(100); w.chart.bars.forEach(x => expect(w.chartModel).toContain(`${x[1]}%`))
    w.blanks.forEach(q => { expect(q.text).toContain('( ㉠ )'); expect(q.text).toContain('( ㉡ )') })
    expect(`${w.chartModel}${w.essayModel}`).not.toMatch(/(니다|어요|아요)\./)
  }))
  it('estimates honestly', () => {
    expect([estimate(25, 25), estimate(0, 25)]).toEqual([63, 13])
    expect([needWriting(110, 150), needWriting(130, 120), needWriting(26, 150)]).toEqual([40, 0, undefined])
    const [q] = PAPERS_T[0].qs; expect([marks([q], { [q.id]: q.right }), marks([q], {})]).toEqual([1, 0])
    expect(fits('돌아가기 ', ['돌아가기'])).toBe(true); expect(fits('가기', ['돌아가기'])).toBe(false)
  })
})
