import { beforeEach, describe, expect, it } from 'vitest'
import { MAIN } from '../src/content'
import { exItem, isGraded, lessonSentences, type Ex } from '../src/lib/exercises'
import { dueStop, endSitting, findStop, leftOf, ownPlan, PATH, range, revisionPlan, scope, sitting, stopDone, stopsFor, wordsOf } from '../src/lib/revise'
import { grade } from '../src/lib/srs'
import { fresh, get, parse, serialize, set, setWay } from '../src/lib/store'
import { OWN, STYLES, tidy, tidyOwn, WAY, type Own, type Style } from '../src/lib/way'

beforeEach(() => set(fresh()))
const finish = (n: number, now = Date.now()) => { set({ done: Object.fromEntries(PATH.slice(0, n).map(l => [l.id, { score: 1, at: now }])) }); for (const l of PATH.slice(Math.max(0, n - 6), n)) for (const w of wordsOf(l)) grade(w.id, 'L', 'good', now) }
const times = (p: Ex[]) => { const n: Record<string, number> = {}; for (const e of p) if (isGraded(e) && 'item' in e && !e.old) n[e.item.id] = (n[e.item.id] ?? 0) + 1; return n }
const own = (p: Partial<Own>): Own => ({ id: 'own1', name: '', line: 'both', from: PATH[0].id, to: PATH[0].id, off: [], which: 'all', order: 'order', size: 20, times: 2, ask: ['L', 'W'], sents: 3, talk: true, gram: false, echo: true, seen: [], rounds: 0, at: 0, ...p })

describe('revision distance', () => {
  it('covers every lesson once at any distance, and every name can be read back', () => {
    for (const every of [1, 2, 3, 5, 10]) for (const path of ['both', 'main'] as const) { const all = stopsFor({ every, path }); expect(all.flatMap(v => v.lessons)).toEqual(path === 'main' ? MAIN : PATH); for (const v of all) expect(findStop(v.id)).toBe(v) }
    expect(stopsFor({ every: 0, path: 'both' })).toEqual([]); for (const x of ['V0', 'V999', 'x', 'V1x0', 'V1x999', 'own1', '']) expect(findStop(x), x).toBeUndefined()
  })
  it('follows the setting, and does not ask again for what was revised', () => {
    finish(6); expect(dueStop(get())!.id).toBe('V2'); setWay({ every: 0 }); expect(dueStop(get())).toBeUndefined(); setWay({ every: 5 }); expect(dueStop(get())!.lessons).toHaveLength(5)
    set(s => ({ prac: { ...s.prac, rev: { V1: 1, V2: 1 } } })); expect(dueStop(get())).toBeUndefined(); expect(stopDone(stopsFor({ every: 2, path: 'both' })[2], get())).toBe(true)
  })
  it('makes a plan for every distance', () => { finish(20); for (const every of [1, 2, 5, 10]) for (const s of Object.keys(STYLES) as Style[]) { setWay({ ...STYLES[s], every }); const p = revisionPlan(stopsFor(get().way)[0]); expect(p.filter(isGraded).length).toBeGreaterThan(10) } })
})
describe('a revision of one\'s own', () => {
  it('takes the lessons between the two chosen ones, in either direction, without those left out', () => {
    finish(20); const a = PATH[4].id, b = PATH[11].id
    expect(range(own({ from: a, to: b }))).toEqual(PATH.slice(4, 12)); expect(range(own({ from: b, to: a }))).toEqual(PATH.slice(4, 12)); expect(scope(own({ from: a, to: b, off: [PATH[6].id] }))).toHaveLength(7)
    expect(range(own({ from: a, to: PATH[60].id }))).toEqual(PATH.slice(4, 20)); expect(range(own({ from: 'gone', to: b }))).toEqual([]); expect(range(own({ line: 'main', from: 'M2', to: 'M5' })).map(l => l.id)).toEqual(['M2', 'M3', 'M4', 'M5'])
  })
  it('goes over every word once in sittings, then starts a new round and counts the lessons as revised', () => {
    finish(9); const o = own({ to: PATH[8].id, order: 'mix' }); set({ own: [o] }); const all = leftOf(o).length, had = new Set<string>(); let n = 0
    for (;;) { const x = get().own[0], w = sitting(x); expect(w.length).toBeLessThanOrEqual(20); w.forEach(i => { expect(had.has(i.id)).toBe(false); had.add(i.id) }); n++; if (endSitting('own1', w)) break }
    expect(had.size).toBe(all); expect(n).toBe(Math.ceil(all / 20)); expect(get().own[0]).toMatchObject({ rounds: 1, seen: [] }); expect(leftOf(get().own[0])).toHaveLength(all); expect(dueStop(get())).toBeUndefined(); expect(stopDone(stopsFor(WAY)[0], get())).toBe(true)
  })
  it('asks each word as often as chosen, only in the skills chosen', () => {
    finish(12); for (const t of OWN.times) for (const ask of [['L'], ['R', 'S'], ['L', 'R', 'W', 'S']] as Own['ask'][]) {
      const o = own({ to: PATH[11].id, times: t, ask, sents: 0, talk: false, echo: false }), w = sitting(o), p = ownPlan(o, w), n = times(p); expect(Object.keys(n)).toHaveLength(w.length); expect(Object.values(n).every(x => x === t)).toBe(true); expect(p.filter(isGraded).every(e => ask.includes(e.skill))).toBe(true)
    }
  })
  it('includes the extras chosen, from the lessons of that sitting', () => {
    finish(12); const o = own({ to: PATH[11].id, sents: 6, gram: true }), w = sitting(o), p = ownPlan(o, w), ids = new Set(PATH.slice(0, 12).map(l => l.id)), words = new Set(PATH.slice(0, 12).flatMap(l => [...wordsOf(l), ...lessonSentences(l)]).map(i => i.id))
    expect(p.some(e => e.k === 'grammar') && p.some(e => e.k === 'dialog')).toBe(true); expect(p.find(e => e.k === 'sents')).toMatchObject({ list: { length: 6 } }); expect(p.every(e => !('lesson' in e) || ids.has(e.lesson.id))).toBe(true); expect(p.every(e => !exItem(e) || words.has(exItem(e)!.id))).toBe(true)
  })
  it('can take weak words only', () => { finish(6); const w = wordsOf(PATH[2])[1]; expect(leftOf(own({ to: PATH[5].id, which: 'weak' }))).toEqual([]); grade(w.id, 'R', 'miss'); const o = own({ to: PATH[5].id, which: 'weak' }); expect(leftOf(o).map(i => i.id)).toEqual([w.id]); expect(ownPlan(o, sitting(o)).filter(isGraded).length).toBeGreaterThan(1) })
  it('stays quick for the whole course', () => { set({ done: Object.fromEntries(PATH.map(l => [l.id, { score: 1, at: 1 }])) }); const o = own({ to: PATH.at(-1)!.id, order: 'weak', size: 50, times: 8, ask: ['L', 'R', 'W', 'S'] }), t = performance.now(), w = sitting(o); ownPlan(o, w); expect(leftOf(o).length).toBeGreaterThan(5000); expect(performance.now() - t).toBeLessThan(3000) })
})
it('saves the settings and revisions, and repairs values that make no sense', () => {
  setWay({ asks: 8, focus: 'L', path: 'main', echo: false }); const o = own({ name: 'পরীক্ষা', seen: ['M1.1'] }); set({ own: [o] }); const s = parse(serialize(get())); expect(s.way).toEqual(get().way); expect(s.own).toEqual([o])
  expect(tidy({ asks: 1e9, group: 0, every: -1, focus: 'X', echo: 'yes', loop: null })).toEqual(WAY); expect(tidy(null)).toEqual(WAY); expect(tidyOwn('x')).toEqual([]); expect(tidyOwn([null, {}, { ...o, size: 0, times: 999, ask: [], seen: 5 }])).toEqual([{ ...o, size: 20, times: 2, ask: ['L', 'W'], seen: [] }])
})
