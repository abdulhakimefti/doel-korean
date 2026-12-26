import { byId } from '../content'
import { building, pick, put, relearn, shuffle, type Ex } from './exercises'
import { wordsOf } from './revise'
import { dayKey, get, set, type State } from './store'
import type { Item, Lesson } from './types'
import type { Mem } from './way'

/** Days from one memory test of a lesson to the next. The learner chooses how many of them there are. */
export const GAPS = [1, 2, 7, 15, 30]
/** A lesson pinned to every day moves to the growing gaps after this many good tests in a row. */
export const RUN = 3
/** The start of the day `n` days from now, so that a lesson finished at night is ready the next morning. */
export function dayIn(n: number, now = Date.now()): number { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d.getTime() }
export const daysTo = (m: Mem, now = Date.now()) => Math.max(0, Math.round((m.due - dayIn(0, now)) / 86_400_000))

const put1 = (id: string, m: Mem | undefined) => set(s => { const { [id]: _, ...rest } = s.mem; return { mem: m ? { ...rest, [id]: m } : rest } })
/** Put a lesson on the plan, or start it again. */
export const enrol = (id: string, daily = false, now = Date.now()) => put1(id, { step: 0, due: dayIn(1, now), weak: [], daily, run: 0, won: 0, log: get().mem[id]?.log ?? [] })
export const leave = (id: string) => put1(id, undefined)
/** Every day, or back to the growing gaps. */
export function pin(id: string, daily: boolean, now = Date.now()) {
  const m = get().mem[id]; if (!m) return enrol(id, daily, now)
  put1(id, { ...m, daily, run: 0, won: 0, step: m.won ? 0 : m.step, due: m.won || daily ? Math.min(m.won ? Infinity : m.due, dayIn(1, now)) : m.due })
}
/** Every passed lesson joins by itself when the learner wants that. */
export function joinPlan(id: string, now = Date.now()) { if (get().way.check === 'all' && !get().mem[id]) enrol(id, false, now) }

const ready = (s: State, now: number) => (s.way.check === 'off' ? [] : Object.entries(s.mem).filter(([id, m]) => !m.won && m.due <= now && byId.has(id)))
/** Tests waiting now: words still to repair first, then lessons pinned to every day, then the ones waiting longest. */
export function waiting(s: State = get(), now = Date.now()): Lesson[] {
  const rank = (m: Mem) => (m.weak.length ? 0 : m.daily ? 1 : 2)
  return ready(s, now).sort(([, a], [, b]) => rank(a) - rank(b) || a.due - b.due).map(([id]) => byId.get(id)!)
}
/** Tests for today. Above the learner's daily limit they wait for tomorrow, but words to repair and daily lessons always come. */
export function today(s: State = get(), now = Date.now()): Lesson[] {
  const all = waiting(s, now); if (!s.way.most) return all
  const day = dayKey(now), taken = Object.values(s.mem).filter(m => m.log.some(([at]) => dayKey(at) === day)).length; let room = Math.max(0, s.way.most - taken)
  return all.filter(l => { const m = s.mem[l.id]; return m.weak.length > 0 || m.daily || room-- > 0 })
}

/** Every word of the lesson once, from memory: say what it is in Korean, or know it by ear. The kind changes from test to test. Three whole sentences follow. */
export function checkPlan(l: Lesson, step = 0): Ex[] {
  const words = wordsOf(l), long = l.items.filter(i => (i.ex ?? i).ko.split(' ').length > 2)
  return [...shuffle(words).map((w, i) => ((i + step) % 3 === 2 ? pick(w, 'hear', words) : put(w, (i + step) % 3 ? 'recall' : 'type', words))), ...shuffle(long).slice(0, 3).map(i => building(i))]
}
const itemsOf = (l: Lesson, ids: string[]): Item[] => wordsOf(l).filter(w => ids.includes(w.id))
/** The missed words taught again and asked as often as in a lesson, with a few known ones between them. */
export function fixPlan(l: Lesson, ids: string[]): Ex[] { const bad = itemsOf(l, ids); return bad.length ? relearn(bad, wordsOf(l)) : [] }
export const missedWords = itemsOf

/** Count one test. Full marks (or the mark the learner chose) moves the lesson on. Otherwise its missed words must be repeated, and the same test comes again tomorrow. */
export function record(id: string, score: number, missed: string[], now = Date.now()): boolean {
  const m = get().mem[id]; if (!m) return false
  const { full, rounds } = get().way, ok = full >= 100 ? !missed.length : score * 100 >= full, log = [...m.log, [now, Math.floor(score * 100)] as [number, number]].slice(-12)
  if (!ok) put1(id, { ...m, log, run: 0, weak: missed, due: dayIn(missed.length ? 0 : 1, now) })
  else if (m.daily) { const run = m.run + 1, free = run >= RUN; put1(id, { ...m, log, weak: [], run: free ? 0 : run, daily: !free, step: free ? 1 : m.step, due: dayIn(free ? GAPS[1] : 1, now) }) }
  else { const step = m.step + 1, won = step >= rounds; put1(id, { ...m, log, weak: [], step, won: won ? now : 0, due: dayIn(won ? 0 : GAPS[step], now) }) }
  return ok
}
/** The missed words were repeated. The whole test returns tomorrow. */
export function repaired(id: string, now = Date.now()) { const m = get().mem[id]; if (m?.weak.length) put1(id, { ...m, weak: [], due: dayIn(1, now) }) }
