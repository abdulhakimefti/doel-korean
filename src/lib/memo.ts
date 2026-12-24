import { byId } from '../content'
import { lessonSentences } from './exercises'
import { findItem } from './srs'
import { earn, get, set, type State } from './store'
import type { Lesson, Tri } from './types'

/** Sentences to know by heart. Each one returns after more and more days. */
export interface Sent { key: string; t: Tri; lesson: string }
const DAY = 86_400_000, WAIT = [1, 3, 7, 16, 35, 80]
export function sentsOf(l: Lesson): Sent[] {
  if (l.kind === 'main') return lessonSentences(l).map(i => ({ key: i.id, t: i.ex!, lesson: l.id }))
  return [...l.items.filter(i => i.ko.includes(' ')), ...lessonSentences(l)].map(i => ({ key: i.id, t: i, lesson: l.id }))
}
export function sentByKey(key: string): Sent | undefined {
  if (key.includes('@')) { const l = byId.get(key.split('@')[0]); return l && sentsOf(l).find(x => x.key === key) }
  const i = findItem(key)
  return i && { key, t: i.ex ?? i, lesson: i.lesson }
}
export const dueSents = (s: State = get(), now = Date.now()) => Object.entries(s.prac.memo).filter(([, [, due]]) => due <= now).sort((a, b) => a[1][1] - b[1][1]).map(([k]) => k)
export function remember(key: string, ok: boolean, now = Date.now()) {
  const old = get().prac.memo[key]
  // Saying it twice on one day must not push it further away.
  if (ok && old && old[1] > now) return
  const step = ok ? Math.min((old?.[0] ?? -1) + 1, WAIT.length - 1) : 0
  set(s => ({ prac: { ...s.prac, memo: { ...s.prac.memo, [key]: [step, now + (ok ? WAIT[step] : 1) * DAY] } } }))
  if (ok) earn(`m:${key}`, 3)
}
