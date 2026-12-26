import { beforeEach, describe, expect, it } from 'vitest'
import { JOBS, MAIN } from '../src/content'
import { checkPlan, dayIn, daysTo, enrol, fixPlan, GAPS, joinPlan, leave, missedWords, pin, record, repaired, today, waiting } from '../src/lib/check'
import { exItem, isGraded } from '../src/lib/exercises'
import { PATH, wordsOf } from '../src/lib/revise'
import { answer, current, start } from '../src/lib/session'
import { fresh, get, parse, serialize, set, setWay } from '../src/lib/store'
import { WAY } from '../src/lib/way'

beforeEach(() => set(fresh()))
const T0 = new Date(2027, 0, 5, 23, 40).getTime(), m = (id = 'M1') => get().mem[id], ids = (l: { id: string }[]) => l.map(x => x.id)
/** The first moment of the day the next test is due. */
const next = (id = 'M1') => m(id).due

describe('the days of the tests', () => {
  it('come after 1, 2, 7 and 15 days, counted in calendar days', () => {
    joinPlan('M1', T0); let now = T0; const gaps: number[] = []
    expect(waiting(get(), T0 + 10 * 60_000)).toEqual([]); expect(ids(waiting(get(), T0 + 30 * 60_000))).toEqual(['M1'])
    while (!m().won) { gaps.push(daysTo(m(), now)); expect(waiting(get(), next() - 1)).toEqual([]); now = next() + 9 * 3_600_000; expect(ids(today(get(), now))).toEqual(['M1']); expect(record('M1', 1, [], now)).toBe(true) }
    expect(gaps).toEqual([1, 2, 7, 15]); expect(waiting(get(), now + 9e10)).toEqual([]); expect(m().log).toHaveLength(4)
  })
  it('are as many as chosen', () => { for (const rounds of [3, 4, 5]) { set(fresh()); setWay({ rounds }); enrol('M1', false, T0); let n = 0; while (!m().won) { record('M1', 1, [], next()); n++ } expect(n).toBe(rounds) } expect(GAPS).toHaveLength(5) })
  it('do not drift when the clock changes', () => { for (let d = 0; d < 400; d++) { const x = new Date(dayIn(d, T0)); expect([x.getHours(), x.getMinutes()]).toEqual([0, 0]) } })
})
describe('less than full marks', () => {
  it('keeps the lesson today until its missed words are repeated, then tests it again tomorrow at the same step', () => {
    enrol('M1', false, T0); record('M1', 1, [], next()); const day = next() + 3_600_000, bad = MAIN[0].items.slice(0, 2).map(i => i.id)
    expect(record('M1', 0.99, bad, day)).toBe(false); expect(m()).toMatchObject({ step: 1, weak: bad }); expect(ids(today(get(), day))).toEqual(['M1'])
    repaired('M1', day); expect(m()).toMatchObject({ step: 1, weak: [] }); expect(today(get(), day)).toEqual([]); expect(daysTo(m(), day)).toBe(1)
    expect(record('M1', 1, [], next())).toBe(true); expect(m().step).toBe(2)
  })
  it('can pass with the mark the learner chose', () => { setWay({ full: 90 }); enrol('M1', false, T0); expect(record('M1', 0.89, ['M1.0'], T0)).toBe(false); expect(record('M1', 0.9, ['M1.0'], T0)).toBe(true); expect(m().weak).toEqual([]) })
  it('teaches the missed words again and asks them as often as in a lesson', () => {
    for (const l of [MAIN[0], MAIN[80], MAIN[300], JOBS[4]]) for (const n of [1, 3, 9]) { const bad = wordsOf(l).slice(0, n).map(w => w.id), p = fixPlan(l, bad); expect(p[0].k).toBe('teach'); expect(p.filter(e => e.k === 'teach')).toHaveLength(bad.length); for (const id of bad) expect(p.filter(e => isGraded(e) && exItem(e)?.id === id)).toHaveLength(WAY.asks); expect(missedWords(l, bad)).toHaveLength(bad.length) }
    expect(fixPlan(MAIN[0], ['gone'])).toEqual([])
  })
})
describe('the test itself', () => {
  it('asks every word of the lesson, in other ways each time, and never tells beforehand', () => {
    for (const l of PATH.filter((_, i) => i % 9 === 0)) for (const step of [0, 1, 4]) { const p = checkPlan(l, step), asked = new Set(p.map(e => exItem(e)?.id)); expect(p.every(isGraded)).toBe(true); expect(wordsOf(l).every(w => asked.has(w.id)), l.id).toBe(true); expect(p.length).toBeLessThanOrEqual(wordsOf(l).length + 3); expect([...asked].every(id => wordsOf(l).some(w => w.id === id))).toBe(true) }
  })
  it('goes on to the end without lives or second tries and lists what was missed', () => {
    const l = MAIN[8], p = checkPlan(l); let s = start(p, [], 'check'), n = 0; const bad = new Set<string>()
    while (s.phase === 'run') { const wrong = n++ % 2 === 0; if (wrong) bad.add(exItem(current(s)!.ex)!.id); s = answer(s, wrong ? 'wrong' : 'right') }
    expect(n).toBe(p.length); expect(s.phase).toBe('done'); expect(s.right).toBe(Math.floor(p.length / 2)); expect(new Set(s.missed)).toEqual(bad)
  })
})
describe('the list for today', () => {
  it('holds to the daily limit, but always brings repairs and daily lessons', () => {
    for (const l of PATH.slice(0, 12)) enrol(l.id, false, T0); const day = dayIn(1, T0) + 1; expect(waiting(get(), day)).toHaveLength(12); expect(today(get(), day)).toHaveLength(5)
    pin(PATH[11].id, true, T0); expect(today(get(), day)).toHaveLength(6); expect(today(get(), day)[0].id).toBe(PATH[11].id)
    const a = today(get(), day).slice(1); a.slice(0, 4).forEach(l => record(l.id, 1, [], day)); record(a[4].id, 0, ['x'], day); expect(ids(today(get(), day))).toEqual([a[4].id, PATH[11].id]); setWay({ most: 0 }); expect(today(get(), day).length).toBe(8)
  })
  it('brings a daily lesson every day until three good days in a row, then at growing gaps', () => {
    enrol('M1', true, T0); const go = (ok: boolean) => { const at = next(); record('M1', ok ? 1 : 0.5, ok ? [] : ['M1.0'], at); if (!ok) repaired('M1', at); return daysTo(m(), at) }
    expect([go(true), go(true), go(false), go(true), go(true)]).toEqual([1, 1, 1, 1, 1]); expect(m().daily).toBe(true); expect(go(true)).toBe(2); expect(m()).toMatchObject({ daily: false, step: 1 })
  })
  it('takes lessons in by itself, by choice, or not at all', () => {
    setWay({ check: 'pick' }); joinPlan('M1', T0); expect(m()).toBeUndefined(); enrol('M1', false, T0); expect(waiting(get(), T0 + 9e7)).toHaveLength(1); setWay({ check: 'off' }); expect(waiting(get(), T0 + 9e7)).toEqual([]); leave('M1'); expect(get().mem).toEqual({})
  })
  it('does not start a lesson again when it is only repeated', () => { enrol('M1', false, T0); record('M1', 1, [], next()); const was = m(); joinPlan('M1', T0 + 9e8); expect(m()).toBe(was) })
  it('pinning never moves a test away, and unpinning keeps the step', () => { enrol('M1', false, T0); record('M1', 1, [], next()); const t = T0 + 9e7; pin('M1', true, t); expect(daysTo(m(), t)).toBeLessThanOrEqual(1); pin('M1', false, t); expect(m()).toMatchObject({ step: 1, daily: false }) })
})
it('survives a save, old saves and nonsense', () => {
  enrol('M1', true, T0); record('M1', 0.5, ['M1.0'], T0); expect(parse(serialize(get())).mem).toEqual(get().mem)
  const { mem: _, ...old } = fresh(); expect(parse(serialize(old)).mem).toEqual({}); expect(parse(serialize({ ...fresh(), mem: { M1: { step: 99, due: 'x', log: [1, [2, 3]] }, M2: null } as never })).mem).toEqual({ M1: { step: 4, due: 0, weak: [], daily: false, run: 0, won: 0, log: [[2, 3]] } })
  set({ mem: { gone: { step: 0, due: 0, weak: [], daily: false, run: 0, won: 0, log: [] } } }); expect(today()).toEqual([])
})
