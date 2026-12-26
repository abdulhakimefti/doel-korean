import { beforeEach, describe, expect, it } from 'vitest'
import { JOBS, LESSONS, MAIN } from '../src/content'
import { exItem, isGraded, lessonPlan, wordPlan, type Ex } from '../src/lib/exercises'
import { jobWords } from '../src/lib/jobwords'
import { before, bridges, dueStop, loopOf, oldFor, PATH, revisionPlan, STOPS, stopOpen, wordsOf } from '../src/lib/revise'
import { grade } from '../src/lib/srs'
import { fresh, get, parse, serialize, set, setWay } from '../src/lib/store'
import { STYLES, styleOf, WAY } from '../src/lib/way'

beforeEach(() => set(fresh()))
/** Finishes the first n lessons of the course, with every word answered. */
const finish = (n: number, now = Date.now()) => { set({ done: Object.fromEntries(PATH.slice(0, n).map(l => [l.id, { score: 1, at: now }])) }); for (const l of PATH.slice(Math.max(0, n - 6), n)) for (const w of wordsOf(l)) { grade(w.id, 'L', 'good', now); grade(w.id, 'R', 'good', now) } }
const times = (p: Ex[]) => { const n: Record<string, number> = {}; for (const e of p) if (isGraded(e) && 'item' in e && !e.old) n[e.item.id] = (n[e.item.id] ?? 0) + 1; return n }
const heard = (p: Ex[], id: string) => p.reduce((n, e) => n + (e.k === 'teach' && e.item.id === id ? 3 : e.k === 'echo' ? 2 * e.list.filter(i => i.id === id).length : isGraded(e) && exItem(e)?.id === id ? 1 : 0), 0)

describe('repetition', () => {
  it('asks every word of a lesson at least five times and plays it ten times', () => {
    for (const l of LESSONS) { const p = lessonPlan(l), n = times(p); for (const i of l.items) { expect(n[i.id], `${l.id} ${i.ko}`).toBeGreaterThanOrEqual(5); expect(heard(p, i.id), `${l.id} ${i.ko}`).toBeGreaterThanOrEqual(10) } }
    for (const l of JOBS) { const p = wordPlan(l); for (const w of jobWords(l)) expect(heard(p, w.id), `${l.id} ${w.ko}`).toBeGreaterThanOrEqual(9) }
  })
  it('never asks a new word before it was shown, and spreads the questions out', () => {
    for (const l of LESSONS) {
      const p = lessonPlan(l), shown = new Set<string>(), at: Record<string, number[]> = {}
      p.forEach((e, i) => { if (e.k === 'teach') shown.add(e.item.id); else if (e.k === 'sents') e.list.forEach(x => shown.add(x.id)); else if (e.k === 'echo') expect(e.list.every(x => shown.has(x.id)), l.id).toBe(true); else if ('item' in e && e.k !== 'trace') { expect(shown.has(e.item.id), `${l.id} ${e.item.ko}`).toBe(true); (at[e.item.id] ??= []).push(i) } })
      for (const [id, a] of Object.entries(at)) if (!id.includes('@')) expect(a[a.length - 1] - a[0]).toBeGreaterThan(8)
    }
  })
  it('can be turned down', () => {
    const long = MAIN.slice(0, 40).reduce((n, l) => n + lessonPlan(l).length, 0); setWay(STYLES.light)
    expect(MAIN.slice(0, 40).reduce((n, l) => n + lessonPlan(l).length, 0)).toBeLessThan(long * 0.65); expect(lessonPlan(MAIN[0]).some(e => e.k === 'echo')).toBe(false)
  })
  it('teaches words marked as known neither again nor over and over', () => { const l = MAIN[4], p = lessonPlan(l, () => true); expect(p.some(e => e.k === 'teach')).toBe(false); expect(p.length).toBeLessThan(lessonPlan(l).length * 0.7) })
})
describe('lessons that carry the earlier ones', () => {
  it('mix in words from the last three lessons, never the ones being taught', () => {
    for (const n of [1, 2, 5, 9, 40, 90, 200, 434]) {
      set(fresh()); finish(n); const l = PATH[n], old = oldFor(l), here = new Set(wordsOf(l).map(i => i.ko)), prev = new Set(before(l).flatMap(wordsOf).map(i => i.ko))
      expect(old.length, l.id).toBeGreaterThanOrEqual(Math.min(8, n * 8)); expect(old.some(o => here.has(o.item.ko))).toBe(false); expect(old.every(o => o.skill || prev.has(o.item.ko))).toBe(true); expect(new Set(old.map(o => o.item.ko)).size).toBe(old.length)
      const p = lessonPlan(l, () => false, old, bridges(l)); expect(p.filter(e => e.old && isGraded(e)).length).toBeGreaterThanOrEqual(old.length); expect(p[0].old).toBe(true)
    }
  })
  it('take words that are due for review first', () => { finish(8, Date.now() - 5 * 86_400_000); expect(oldFor(PATH[8]).some(o => o.skill)).toBe(true) })
  it('have nothing old in the very first lesson', () => { expect(oldFor(PATH[0])).toEqual([]); expect(bridges(PATH[0])).toEqual([]) })
  it('ask for an old word inside a new sentence', () => {
    set({ done: Object.fromEntries(PATH.map(l => [l.id, { score: 1, at: 0 }])) }); let some = 0
    for (const l of PATH.slice(5, 200)) { const b = bridges(l), here = new Set(wordsOf(l).map(i => i.ko)); if (b.length) some++; for (const e of b) { if (e.k !== 'gap') throw 0; expect(here.has(e.item.ko)).toBe(false); expect(e.options.filter(o => o === e.right)).toHaveLength(1); expect(new Set(e.options).size).toBe(4); expect(e.target.ko.split(' ')[e.hole]).toContain(e.right) } }
    expect(some).toBeGreaterThan(150)
  })
})
describe('revision stops', () => {
  it('cover every lesson once, three at a time, in the order they are taken', () => { expect(PATH).toHaveLength(LESSONS.length); expect(STOPS.flatMap(v => v.lessons.map(l => l.id))).toEqual(PATH.map(l => l.id)); expect(STOPS.slice(0, -1).every(v => v.lessons.length === 3)).toBe(true) })
  it('are offered after three lessons, once, and not for lessons skipped by the test', () => {
    finish(2); expect(dueStop(get())).toBeUndefined(); finish(3); expect(dueStop(get())?.id).toBe('V1'); finish(4); expect(dueStop(get())?.id).toBe('V1')
    set(s => ({ prac: { ...s.prac, rev: { V1: 1 } } })); expect(dueStop(get())).toBeUndefined(); finish(6); expect(dueStop(get())?.id).toBe('V2')
    set({ ...fresh(), done: Object.fromEntries(PATH.slice(0, 9).map(l => [l.id, { score: 0.8, at: 1 }])) }); expect(dueStop(get())).toBeUndefined(); expect(stopOpen(STOPS[2], get())).toBe(true)
  })
  it('go over words of all three lessons by ear and in Korean, then sentences and a talk', () => {
    for (const v of [...STOPS.slice(0, 12), STOPS[60], STOPS[144]]) {
      const p = revisionPlan(v), n = times(p), asked = Object.keys(n); expect(asked.length, v.id).toBeGreaterThanOrEqual(18)
      for (const w of p.flatMap(e => (e.k === 'echo' ? e.list : []))) expect(n[w.id], `${v.id} ${w.ko}`).toBeGreaterThanOrEqual(2)
      expect(p.some(e => e.k === 'sents') && p.some(e => e.k === 'dialog') && p.some(e => e.k === 'echo')).toBe(true); expect(loopOf(v.lessons).length).toBeGreaterThan(20)
    }
  })
  it('put weak words first', () => { finish(3); const w = wordsOf(PATH[1])[3]; grade(w.id, 'R', 'miss'); const e = revisionPlan(STOPS[0])[0]; expect(e.k === 'echo' && e.list.some(i => i.ko === w.ko)).toBe(true) })
})
it('a save from before these settings opens, and one with short lessons keeps them short', () => {
  const { way: _w, own: _o, ...f } = fresh(), { rev: _r, ...prac } = f.prac, old = (more?: boolean) => parse(serialize({ ...f, opt: { ...f.opt, write: false, ...(more === undefined ? {} : { more }) }, prac: { ...prac, words: { J1: 5 } } } as never))
  expect(old().way).toEqual(WAY); expect(old(true).way).toEqual(WAY); expect(styleOf(old(false).way)).toBe('light'); expect('more' in old(false).opt).toBe(false)
  expect(old().opt.write).toBe(false); expect(old().prac.rev).toEqual({}); expect(old().prac.words.J1).toBe(5); expect(old().own).toEqual([])
})
