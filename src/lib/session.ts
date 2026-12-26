import { exItem, isGraded, testPlan, variant, type Ex } from './exercises'
import type { Item } from './types'

export const LIVES = 5, PASS = 0.8
/** Lives at the start (0: mistakes cost none, but still come back) and the share of right answers a lesson needs. */
export interface Rules { lives: number; pass: number }
export type SessionMode = 'lesson' | 'review' | 'test' | /** A memory test: every question once, to the end, with no lives and no second tries. */ 'check'
export type Outcome = 'right' | 'shaky' | 'wrong' | 'skip'
export interface Entry { ex: Ex; fix?: boolean }
interface Need { left: number; round: number; item?: Item; dialog?: Ex }
export interface Session {
  mode: SessionMode; queue: Entry[]; pos: number; lives: number; repair: boolean; stash: Entry[]
  /** Missing in runs saved before these could be chosen. */ max?: number; pass?: number
  needs: Record<string, Need>; right: number; total: number; items: Item[]; missed: string[]
  phase: 'run' | 'repair-intro' | 'final-intro' | 'done' | 'failed'; gained: boolean
}
export const start = (plan: Ex[], items: Item[], mode: SessionMode, rules: Rules = { lives: LIVES, pass: PASS }): Session => ({
  mode, queue: plan.map(ex => ({ ex })), pos: 0, lives: mode === 'test' ? 3 : mode === 'check' ? 0 : rules.lives, max: mode === 'test' ? 3 : mode === 'check' ? 0 : rules.lives, pass: rules.pass, repair: false, stash: [], needs: {},
  right: 0, total: 0, items, missed: [], phase: plan.length ? 'run' : 'done', gained: false
})
export const maxOf = (s: Session) => s.max ?? LIVES
/** Lives given back after a repair round. */
export const regained = (s: Session) => Math.min(3, maxOf(s))
export const current = (s: Session): Entry | undefined => s.queue[s.pos]
const keyOf = (ex: Ex) => exItem(ex)?.id ?? 'dialog'
const fixesFor = (n: Need, last?: Ex): Entry[] => {
  if (!n.item) return [{ ex: n.dialog!, fix: true }]
  const a = variant(n.item, last, n.round), b = variant(n.item, a, n.round + 1)
  return [{ ex: a, fix: true }, { ex: b, fix: true }]
}

function finish(s: Session): Session {
  if (s.repair) {
    const back = { ...s, repair: false, lives: regained(s), queue: s.stash, stash: [], pos: 0, needs: {} }
    return back.queue.length ? back : finish(back)
  }
  const score = s.total ? s.right / s.total : 1
  if (s.mode !== 'lesson' || score >= (s.pass ?? PASS)) return { ...s, phase: 'done' }
  const weak = s.items.filter(i => s.missed.includes(i.id)), rest = s.items.filter(i => !s.missed.includes(i.id))
  return { ...s, phase: 'final-intro', queue: testPlan([...weak, ...rest.slice(0, Math.max(0, 8 - weak.length))], 10).map(ex => ({ ex })), pos: 0, right: 0, total: 0, missed: [], lives: Math.max(s.lives, regained(s)) }
}

/** Apply one answer. Pure, so the strict rules can be tested. */
export function answer(prev: Session, how: Outcome): Session {
  const cur = current(prev)
  if (!cur || prev.phase !== 'run') return prev
  let s: Session = { ...prev, gained: false, pos: prev.pos + 1 }
  if (isGraded(cur.ex) && how !== 'skip') {
    const id = keyOf(cur.ex), ok = how !== 'wrong'
    if (!cur.fix) s = { ...s, total: s.total + 1, right: s.right + (ok ? 1 : 0) }
    if (!ok) {
      if (!s.missed.includes(id)) s.missed = [...s.missed, id]
      if (!s.repair && maxOf(s)) s.lives--
      if (s.mode === 'check') { /* only counted */ }
      else if (s.mode === 'test') { if (s.lives <= 0) return { ...s, phase: 'failed' } }
      else {
        const need: Need = { left: exItem(cur.ex) ? 2 : 1, round: (s.needs[id]?.round ?? 0) + 1, item: exItem(cur.ex), dialog: exItem(cur.ex) ? undefined : cur.ex }
        s.needs = { ...s.needs, [id]: need }
        const past = s.queue.slice(0, s.pos), ahead = s.queue.slice(s.pos).filter(e => !(e.fix && keyOf(e.ex) === id))
        const [a, b] = fixesFor(need, cur.ex)
        if (s.repair) ahead.push(a, ...(b ? [b] : []))
        else { ahead.splice(Math.min(2, ahead.length), 0, a); if (b) ahead.splice(Math.min(5, ahead.length), 0, b) }
        s.queue = [...past, ...ahead]
        if (!s.repair && maxOf(s) && s.lives <= 0) {
          const sets = Object.values(s.needs).map(n => fixesFor(n))
          return { ...s, phase: 'repair-intro', repair: true, stash: s.queue.slice(s.pos).filter(e => !e.fix), queue: [...sets.map(x => x[0]), ...sets.flatMap(x => x[1] ?? [])], pos: 0,
            needs: Object.fromEntries(Object.entries(s.needs).map(([k, n]) => [k, { ...n, left: n.item ? 2 : 1 }])) }
        }
      }
    } else if (cur.fix && s.needs[id]) {
      const left = s.needs[id].left - 1
      s.needs = { ...s.needs }
      if (left > 0) s.needs[id] = { ...s.needs[id], left }
      else { delete s.needs[id]; if (!s.repair && s.lives < maxOf(s)) { s.lives++; s.gained = true } }
    }
  }
  return s.pos >= s.queue.length ? finish(s) : s
}
/** One unfinished lesson is kept, so a call or a closed tab does not cost the whole lesson. It is not part of the main save. */
const RUN = 'doel-run', KEEP = 3 * 86_400_000
export interface Run { key: string; at: number; s: Session; hits: number; earned: number }
export function savedRun(key: string, now = Date.now()): Run | undefined {
  try { const r = JSON.parse(localStorage.getItem(RUN) ?? 'null') as Run | null; return r?.key === key && now - r.at < KEEP && Array.isArray(r.s?.queue) ? r : undefined } catch { return undefined }
}
export function saveRun(r: Run) { try { localStorage.setItem(RUN, JSON.stringify(r)) } catch { dropRun() } }
export function dropRun() { try { localStorage.removeItem(RUN) } catch { /* nothing was kept */ } }
export const go = (s: Session): Session => ({ ...s, phase: 'run' })
export const progress = (s: Session) => (s.queue.length ? s.pos / s.queue.length : 1)
