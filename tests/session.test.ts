import { describe, expect, it } from 'vitest'
import { MAIN } from '../src/content'
import { exItem, isGraded, lessonPlan, pick } from '../src/lib/exercises'
import { answer, current, go, start, type Outcome, type Session } from '../src/lib/session'

const l = MAIN[8]
const run = (s: Session, f: (s: Session) => Outcome, max = 2000) => { let n = 0; while (s.phase !== 'done' && s.phase !== 'failed' && n++ < max) s = s.phase === 'run' ? answer(s, f(s)) : go(s); return s }

describe('strict lives', () => {
  it('passes a clean lesson with all lives', () => {
    const s = run(start(lessonPlan(l), l.items, 'lesson'), () => 'right'); expect(s.phase).toBe('done'); expect(s.lives).toBe(5); expect(s.right).toBe(s.total)
  })
  it('takes a life for a mistake and gives it back after two new right answers', () => {
    let s = start(l.items.map(i => pick(i, 'read')), l.items, 'lesson'); const first = l.items[0].id
    s = answer(s, 'wrong'); expect(s.lives).toBe(4)
    const fixes = s.queue.filter(e => e.fix); expect(fixes).toHaveLength(2); expect(fixes.every(e => exItem(e.ex)!.id === first)).toBe(true)
    let back = 0; while (s.phase === 'run') { s = answer(s, 'right'); if (s.gained) back++ }
    expect(back).toBe(1); expect(s.lives).toBe(5); expect(s.phase).toBe('done')
  })
  it('opens a repair round at zero lives, then returns with three', () => {
    let s = start(l.items.map(i => pick(i, 'read')), l.items, 'lesson')
    while (s.phase === 'run') s = answer(s, current(s)!.fix ? 'skip' : 'wrong')
    expect(s.phase).toBe('repair-intro'); expect(s.lives).toBe(0); expect(s.repair).toBe(true)
    s = go(s); while (s.repair) s = answer(s, 'right')
    expect(s.lives).toBe(3)
  })
  it('keeps the rest of the lesson when a repair answer is wrong too', () => {
    let s = start(lessonPlan(l), l.items, 'lesson'); while (s.phase === 'run') s = answer(s, isGraded(current(s)!.ex) && !current(s)!.fix ? 'wrong' : 'skip')
    const rest = s.stash.length; expect(rest).toBeGreaterThan(20); s = go(s); s = answer(s, 'wrong'); s = answer(s, 'wrong'); expect(s.repair).toBe(true); expect(s.stash).toHaveLength(rest)
    while (s.repair) s = s.phase === 'run' ? answer(s, 'right') : go(s)
    expect(s.queue).toHaveLength(rest); expect(s.lives).toBe(3)
  })
  it('does not pass below 80 percent until a final check is passed', () => {
    let n = 0, s = start(l.items.map(i => pick(i, 'read')), l.items, 'lesson')
    while (s.phase !== 'final-intro') s = s.phase === 'run' ? answer(s, !current(s)!.fix && n++ % 3 === 0 ? 'wrong' : 'right') : go(s)
    s = run(s, () => 'right'); expect(s.phase).toBe('done')
  })
  it('always ends for someone who gets better, however bad the start', () => {
    for (let seed = 1; seed < 40; seed++) {
      let r = seed, turns = 0; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
      const s = run(start(lessonPlan(l), l.items, 'lesson'), () => (rnd() < Math.max(0, 0.6 - turns++ / 150) ? 'wrong' : 'right'))
      expect(s.phase).toBe('done'); expect(s.lives).toBeGreaterThan(0)
    }
  })
  it('fails a skip test after three mistakes and never costs lives for lessons cards or skips', () => {
    expect(run(start(l.items.map(i => pick(i, 'read')), l.items, 'test'), () => 'wrong').phase).toBe('failed')
    const s = run(start(lessonPlan(l), l.items, 'lesson'), x => (isGraded(current(x)!.ex) ? 'skip' : 'right')); expect(s.lives).toBe(5)
  })
})
