import { beforeEach, describe, expect, it } from 'vitest'
import { JOBS, LESSONS, MAIN } from '../src/content'
import { isGraded, lessonPlan, wordPlan, type Ex } from '../src/lib/exercises'
import { jobWords } from '../src/lib/jobwords'
import { gated, nextLesson } from '../src/lib/progress'
import { before, oldFor, PATH, wordsOf } from '../src/lib/revise'
import { answer, current, go, start } from '../src/lib/session'
import { grade } from '../src/lib/srs'
import { fresh, get, set, setWay } from '../src/lib/store'
import { CHOICES, STYLES, styleOf, tidy, WAY, type Style, type Way } from '../src/lib/way'

beforeEach(() => set(fresh()))
const finish = (n: number, now = Date.now()) => { set({ done: Object.fromEntries(PATH.slice(0, n).map(l => [l.id, { score: 1, at: now }])) }); for (const l of PATH.slice(Math.max(0, n - 6), n)) for (const w of wordsOf(l)) grade(w.id, 'L', 'good', now) }
const times = (p: Ex[]) => { const n: Record<string, number> = {}; for (const e of p) if (isGraded(e) && 'item' in e && !e.old) n[e.item.id] = (n[e.item.id] ?? 0) + 1; return n }
const some = [...MAIN.filter((_, i) => i % 37 === 0), ...JOBS.filter((_, i) => i % 16 === 0)]

describe('how often a lesson repeats', () => {
  it('asks each new word at least as often as chosen, and little more', () => {
    for (const asks of CHOICES.asks) for (const group of CHOICES.group) {
      setWay({ asks, group, sents: 0 })
      for (const l of some.slice(0, 5)) { const n = times(lessonPlan(l)), few = l.items.length <= group * 2; for (const i of l.items) { expect(n[i.id], `${l.id} ${asks}/${group}`).toBeGreaterThanOrEqual(few ? Math.min(asks, 3) : Math.min(asks, 2)); expect(n[i.id]).toBeLessThanOrEqual(asks + 1) } }
    }
  })
  it('gives exactly the chosen number when a lesson has no grammar questions', () => {
    for (const asks of CHOICES.asks) { setWay({ asks, sents: 0, gram: false }); for (const l of some) for (const [id, n] of Object.entries(times(lessonPlan(l)))) expect(n, `${id} ${asks}`).toBe(asks) }
    for (const asks of CHOICES.asks) { setWay({ asks }); for (const l of JOBS.slice(0, 8)) { const n = times(wordPlan(l)); for (const w of jobWords(l)) expect(n[w.id]).toBe(asks) } }
  })
  it('works for every setting and shows a word before asking it', () => {
    for (const [k, all] of Object.entries(CHOICES)) for (const v of all) {
      set({ way: { ...WAY, [k]: v } as Way })
      for (const l of some.slice(0, 4)) { const shown = new Set<string>(); for (const e of lessonPlan(l)) { if (e.k === 'teach') shown.add(e.item.id); else if (e.k === 'sents') e.list.forEach(x => shown.add(x.id)); else if ('item' in e && !e.old) expect(shown.has(e.item.id), `${k} ${v}`).toBe(true) } }
    }
  })
  it('leaves out what is switched off', () => {
    const kinds = (l = MAIN[8]) => new Set(lessonPlan(l).map(e => e.k)); expect(MAIN[8].grammar).toBeTruthy(); expect(kinds().has('grammar') && kinds().has('dialog') && kinds().has('echo') && kinds().has('sents')).toBe(true)
    setWay({ gram: false, talk: false, echo: false, sents: 0 }); for (const k of ['grammar', 'dialog', 'echo', 'sents'] as const) expect(kinds().has(k), k).toBe(false)
  })
  it('puts grammar and sound cards in every lesson that has them, however many words come at once', () => { for (const group of CHOICES.group) { setWay({ group }); for (const l of LESSONS.filter((_, i) => i % 7 === 0)) { const p = lessonPlan(l); expect(p.filter(e => e.k === 'grammar')).toHaveLength(l.grammar ? 1 : 0); expect(p.filter(e => e.k === 'sound')).toHaveLength(l.sound ? 1 : 0) } } })
  it('asks most in the skill in focus', () => {
    const share = (f: Way['focus'], k: string) => { setWay({ focus: f, asks: 8 }); const g = some.flatMap(l => lessonPlan(l)).filter(isGraded); return g.filter(e => e.skill === k).length / g.length }
    for (const k of ['L', 'R', 'W', 'S'] as const) expect(share(k, k), k).toBeGreaterThan(share('all', k) * 1.25)
  })
  it('has ready styles that are recognised and leave lives and goals alone', () => {
    for (const k of Object.keys(STYLES) as Style[]) { setWay({ lives: 8 }); setWay(STYLES[k]); expect(styleOf(get().way)).toBe(k); expect(get().way.lives).toBe(8); expect(tidy(get().way)).toEqual(get().way) }
    setWay({ asks: 12 }); expect(styleOf(get().way)).toBeUndefined()
  })
  it('takes old words from as many lessons as chosen', () => { finish(30); setWay({ old: 24, back: 10 }); expect(before(PATH[30])).toHaveLength(10); expect(oldFor(PATH[30])).toHaveLength(24); setWay({ old: 0 }); expect(oldFor(PATH[30])).toEqual([]) })
})
describe('rules', () => {
  const play = (lives: number, pass: number, miss: number) => { let n = 0, s = start(lessonPlan(MAIN[8]), MAIN[8].items, 'lesson', { lives, pass }), low = 99, repairs = 0; while (s.phase !== 'done' && s.phase !== 'final-intro' && n < 3000) { low = Math.min(low, s.lives); if (s.phase === 'repair-intro') repairs++; s = s.phase === 'run' ? answer(s, !current(s)!.fix && n++ % miss === 0 ? 'wrong' : 'right') : go(s) } return { s, low, repairs } }
  it('can go without lives: no repair round, but mistakes still come back', () => {
    const { s, repairs } = play(0, 0.7, 4); expect(repairs).toBe(0); expect(s.phase).toBe('done')
    let x = start(lessonPlan(MAIN[8]), [], 'lesson', { lives: 0, pass: 0.7 }); while (!isGraded(current(x)!.ex)) x = answer(x, 'right'); x = answer(x, 'wrong'); expect(x.queue.filter(e => e.fix)).toHaveLength(2)
  })
  it('never gives more lives than chosen', () => { for (const lives of [3, 5, 8]) { let s = start(lessonPlan(MAIN[8]), [], 'lesson', { lives, pass: 0.8 }); for (let i = 0; i < 40; i++) { s = s.phase === 'run' ? answer(s, i % 9 === 0 ? 'wrong' : 'right') : go(s); expect(s.lives).toBeLessThanOrEqual(lives) } } })
  it('uses the chosen pass mark', () => { expect(play(0, 0.7, 4).s.phase).toBe('done'); expect(play(0, 0.9, 4).s.phase).toBe('final-intro') })
  it('can follow the main line only and move or drop the review gate', () => { set({ done: { M1: { score: 1, at: 1 }, M2: { score: 1, at: 1 } } }); expect(nextLesson(get())!.kind).toBe('job'); setWay({ path: 'main' }); expect(nextLesson(get())!.id).toBe('M3'); expect(gated(60, get())).toBe(true); setWay({ gate: 0 }); expect(gated(999, get())).toBe(false) })
})
