import { beforeEach, describe, expect, it } from 'vitest'
import { ITEMS, JOBS, LESSONS, MAIN, byId } from '../src/content'
import pairs from '../src/content/pairs.txt?raw'
import { gap, isGraded, lessonPlan, lessonSentences, options, typing, wordPlan } from '../src/lib/exercises'
import { jobWordById, jobWords } from '../src/lib/jobwords'
import { sentByKey, sentsOf, remember } from '../src/lib/memo'
import { explain } from '../src/lib/parse'
import { wordScores } from '../src/lib/score'
import { grade, seenItems, skillsOf } from '../src/lib/srs'
import { earn, fresh, get, parse, serialize, set } from '../src/lib/store'
import { even, judge, strokesOf } from '../src/lib/strokes'

beforeEach(() => set(fresh()))
describe('job lessons', () => {
  it('teach the words inside their sentences', () => {
    for (const l of JOBS) for (const i of l.items) for (const w of explain(i, l.id)) expect(w.ok, `${l.id} ${w.core}`).toBe(true)
    expect(jobWords(byId.get('J1')!).map(w => w.ko)).toContain('직원')
    for (const l of JOBS) { const ws = jobWords(l); expect(new Set(ws.map(w => w.ko)).size, l.id).toBe(ws.length); for (const w of ws) { expect(w.bn).toMatch(/[\u0980-\u09ff]/); expect(w.en).toBeTruthy() } }
  })
  it('ask every new word at least four times, and never ask before showing it', () => {
    for (const l of JOBS) {
      const p = wordPlan(l), seen = new Set<string>(), asked: Record<string, number> = {}
      for (const e of p) { if (e.k === 'teach') seen.add(e.item.id); else if ('item' in e) { expect(seen.has(e.item.id), e.item.ko).toBe(true); asked[e.item.id] = (asked[e.item.id] ?? 0) + 1 } }
      for (const w of jobWords(l)) expect(asked[w.id], `${l.id} ${w.ko}`).toBeGreaterThanOrEqual(4)
    }
  })
  it('do not teach known words again and skip solid ones', () => {
    const l = byId.get('J2')!
    expect(wordPlan(l, () => 'once').some(e => e.k === 'teach')).toBe(false); expect(wordPlan(l, () => 'once')).toHaveLength(jobWords(l).length); expect(wordPlan(l, () => 'solid')).toHaveLength(0)
  })
  it('keep one record for a word, wherever it is met, and bring it back for review', () => {
    const own = JOBS.flatMap(jobWords).filter(w => w.id.includes('~')); expect(own.length).toBeGreaterThan(50)
    for (const w of own) { expect(jobWordById(w.id)?.ko, w.id).toBe(w.ko); expect(skillsOf(w.id)).toEqual(['R', 'L']) }
    const w = jobWords(byId.get('J1')!)[0]; grade(w.id, 'R', 'good'); set({ done: { J1: { score: 1, at: 0 } } })
    const ids = seenItems(get()).map(i => i.id); expect(ids).toContain(w.id); expect(new Set(ids).size).toBe(ids.length)
  })
  it('do not give a word away by offering sentences beside it', () => { for (const l of JOBS) for (const w of jobWords(l)) expect(options(w, 4, jobWords(l)).every(o => !o.ko.includes(' ')), w.ko).toBe(true) })
})
describe('lesson choices', () => {
  it('leave typing and speaking out when the learner wants that', () => {
    set(s => ({ opt: { ...s.opt, write: false, speak: false } }))
    for (const l of LESSONS) for (const e of [...lessonPlan(l), ...wordPlan(l)]) expect(['type', 'speak', 'trace']).not.toContain(e.k)
    expect(typing(ITEMS[0]).k).toBe('pick')
  })
  it('add handwriting only when it is switched on', () => {
    expect(lessonPlan(MAIN[0]).some(e => e.k === 'trace')).toBe(false); set(s => ({ opt: { ...s.opt, trace: true } })); expect(lessonPlan(MAIN[0]).some(e => e.k === 'trace')).toBe(true)
  })
  it('end every lesson with sentences made of its words', () => {
    for (const l of LESSONS) { const p = lessonPlan(l), at = p.findIndex(e => e.k === 'sents'); expect(at, l.id).toBeGreaterThan(0); expect(p.slice(at).filter(isGraded).length, l.id).toBeGreaterThanOrEqual(4) }
  })
  it('blank out one word and offer it once', () => {
    for (const l of LESSONS) { const all = lessonSentences(l); for (const i of all.slice(0, 6)) { const g = gap(i, all); if (g.k !== 'gap') throw 0; expect(new Set(g.options).size).toBe(4); expect(g.options.filter(o => o === g.right)).toHaveLength(1); expect(g.target.ko.split(' ')[g.hole]).toContain(g.right) } }
  })
})
describe('sentences by heart', () => {
  it('exist for every lesson and can be found again', () => { for (const l of LESSONS) { const s = sentsOf(l); expect(s.length, l.id).toBeGreaterThan(2); expect(sentByKey(s[0].key)?.t.ko).toBe(s[0].t.ko); expect(sentByKey(s.at(-1)!.key)?.t.ko).toBe(s.at(-1)!.t.ko) } })
  it('wait longer each time and start again after a miss', () => {
    const D = 86_400_000, t = Date.now(); remember('M1.1', true, t); expect(get().prac.memo['M1.1']).toEqual([0, t + D]); remember('M1.1', true, t + 5); expect(get().prac.memo['M1.1'][0]).toBe(0)
    remember('M1.1', true, t + D); expect(get().prac.memo['M1.1']).toEqual([1, t + 4 * D]); remember('M1.1', false, t + 4 * D); expect(get().prac.memo['M1.1']).toEqual([0, t + 5 * D])
  })
  it('earn XP once a day', () => { expect(earn('x', 5)).toBe(5); expect(earn('x', 5)).toBe(0) })
})
describe('handwriting', () => {
  it('knows the strokes of every syllable the app teaches', () => {
    for (const c of new Set(ITEMS.flatMap(i => [...i.ko, ...(i.ex?.ko ?? '')]).filter(c => c >= '가' && c <= '힣'))) { const s = strokesOf(c); expect(s.length, c).toBeGreaterThan(1); for (const p of s.flat()) { expect(p[0], c).toBeGreaterThanOrEqual(0); expect(p[0]).toBeLessThanOrEqual(100); expect(p[1]).toBeGreaterThanOrEqual(0); expect(p[1]).toBeLessThanOrEqual(100) } }
    expect(strokesOf('한')).toHaveLength(6); expect(strokesOf('국')).toHaveLength(4)
  })
  it('accepts a shaky line, and refuses a wrong place, direction or length', () => {
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 8
    for (const c of 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎㅏㅓㅗㅜㅡㅣ밥꽃읽원') strokesOf(c).forEach((s, i, all) => {
      expect(judge(even(s, 40).map(([x, y]) => [x + r(), y + r()]), s), `${c}${i}`).toBe('ok')
      const round = s.length > 20
      if (!round) expect(judge([...s].reverse(), s), `${c}${i} back`).toBe('back')
      expect(judge(s.map(([x, y]) => [x + 32, y]), s), `${c}${i} off`).not.toBe('ok'); expect(judge(s.slice(0, 1), s)).toBe('short')
      if (all[i + 1] && c >= '가') expect(judge(all[all.length - 1], all[0]), c).not.toBe('ok')
    })
  })
})
describe('speaking', () => {
  it('finds the word that went wrong', () => {
    expect(wordScores('저는 학교에 가요', '저는 학교에 가요').every(x => x > 0.95)).toBe(true)
    const s = wordScores('저는 학교에 가요', '저는 병원에 가요'); expect(s[0]).toBeGreaterThan(0.9); expect(s[1]).toBeLessThan(0.8); expect(s[2]).toBeGreaterThan(0.9)
    expect(wordScores('안녕하세요', '').every(x => x === 0)).toBe(true)
  })
  it('has clean sound pairs', () => { for (const l of pairs.trim().split(/\r?\n/)) { const p = l.split('|').map(x => x.split(':')); expect(p.length, l).toBeGreaterThan(1); for (const x of p) expect(x).toHaveLength(3) } })
})
describe('progress saved by an older version', () => {
  it('opens with the new choices on their defaults and loses nothing', () => {
    const { opt: _o, prac: _p, ...old } = fresh(), s = parse(serialize({ ...old, xp: 42, done: { M1: { score: 1, at: 5 } } } as never))
    expect(s.xp).toBe(42); expect(s.done.M1.score).toBe(1); expect(s.opt).toEqual(fresh().opt); expect(s.prac).toEqual(fresh().prac)
  })
})
