import { createEmptyCard, fsrs, Rating, type Card } from 'ts-fsrs'
import { LESSONS, itemById, levelOf } from '../content'
import { jobWordById, jobWords } from './jobwords'
import { get, set, type CardLite, type ItemState, type State } from './store'
import type { Item, Skill } from './types'

const f = fsrs({ enable_short_term: false, enable_fuzz: false, request_retention: 0.9 })
const DAY = 86_400_000
export type Grade = 'miss' | 'shaky' | 'good'

const toCard = (c: CardLite): Card => ({ ...createEmptyCard(new Date(c.last)), due: new Date(c.due), stability: c.s, difficulty: c.d, reps: c.reps, lapses: c.lapses, state: c.state as Card['state'], last_review: new Date(c.last) })
export function nextCard(c: CardLite | undefined, g: Grade, now = Date.now()): CardLite {
  const r = g === 'miss' ? Rating.Again : g === 'shaky' ? Rating.Hard : Rating.Good
  const n = f.next(c ? toCard(c) : createEmptyCard(new Date(now)), new Date(now), r).card
  return { due: g === 'miss' ? now + DAY : n.due.getTime(), s: n.stability, d: n.difficulty, reps: n.reps, lapses: n.lapses, state: n.state, last: now }
}
/** Save the result of the first answer of the day for one skill of one item. */
export function grade(id: string, skill: Skill, g: Grade, now = Date.now()) {
  set(s => {
    const old: ItemState = s.items[id] ?? { sk: {}, miss: 0 }
    const prev = old.sk[skill]
    // A second answer within the same sitting must not push the next review further away.
    const again = prev && now - prev.last < DAY / 4 && g !== 'miss'
    return { items: { ...s.items, [id]: {
      ...old, known: g === 'miss' ? false : old.known, miss: old.miss + (g === 'miss' ? 1 : 0), shaky: g !== 'good',
      sk: again ? old.sk : { ...old.sk, [skill]: nextCard(prev, g, now) }
    } } }
  })
}
export type Box = 'new' | 'red' | 'orange' | 'yellow' | 'green' | 'blue'
const ORDER: Skill[] = ['R', 'L', 'W', 'S']
/** Level 3 and 4 words come back in reading and listening only. That is what the exam asks of them, and it keeps reviews possible. */
export const skillsOf = (id: string): Skill[] => { const m = /^M(\d+)\./.exec(id); return id.includes('~') || (m && levelOf(Number(m[1])) > 2) ? ['R', 'L'] : ORDER }
export function box(st: ItemState | undefined, skills: Skill[] = ORDER): Box {
  if (!st || !Object.keys(st.sk).length) return st?.known ? 'green' : 'new'
  const c = Object.values(st.sk) as CardLite[]
  const min = Math.min(...c.map(x => x.s))
  if (st.shaky && c.some(x => x.lapses > 0 || x.s < 1)) return 'red'
  if (st.shaky || st.miss >= 4) return 'orange'
  if (skills.every(k => (st.sk[k]?.s ?? 0) >= 21)) return 'blue'
  return min >= 7 ? 'green' : 'yellow'
}
/** Items that can be reviewed: finished lessons plus the learner's own words. */
export function seenItems(s: State): Item[] {
  const own: Item[] = s.custom.map(c => ({ id: c.id, lesson: 'own', ko: c.ko, bn: c.bn, en: c.bn }))
  const done = LESSONS.filter(l => s.done[l.id]), base = done.flatMap(l => l.items), have = new Set(base.map(i => i.id)), extra: Item[] = []
  // Words met in a job lesson come back too, once they have been practised.
  for (const l of done) for (const w of jobWords(l)) if (!have.has(w.id) && Object.keys(s.items[w.id]?.sk ?? {}).length) { have.add(w.id); extra.push(itemById.get(w.id) ?? w) }
  return [...base, ...extra, ...own]
}
/** The one skill to practise now: something due, or the next skill not yet started once the word is known for a day. */
export function dueSkill(st: ItemState | undefined, now = Date.now(), skills: Skill[] = ORDER): Skill | undefined {
  if (!st) return 'R'
  // Words skipped in the placement test have no history; they are not owed a review.
  if (st.known && !Object.keys(st.sk).length) return undefined
  const due = skills.filter(k => st.sk[k] && st.sk[k]!.due <= now).sort((a, b) => st.sk[a]!.s - st.sk[b]!.s)
  if (due.length) return due[0]
  const cards = Object.values(st.sk) as CardLite[]
  const rested = !cards.length || cards.every(c => now - c.last >= DAY * 0.6)
  return rested ? skills.find(k => !st.sk[k]) : undefined
}
type Due = { item: Item; skill: Skill }[]
let last: { s: State; at: number; due: Due } | undefined
/** Everything waiting for review, weakest first. The list is kept while nothing has changed, because every screen asks for it. */
export function dueItems(s: State = get(), now = Date.now()): Due {
  if (last?.s === s && now >= last.at && now - last.at < 30_000) return last.due
  last = { s, at: now, due: findDue(s, now) }
  return last.due
}
function findDue(s: State, now: number): Due {
  const rank = { red: 0, orange: 1, yellow: 2, new: 3, green: 4, blue: 5 }
  return seenItems(s).flatMap(item => { const skill = dueSkill(s.items[item.id], now, skillsOf(item.id)); return skill ? [{ item, skill }] : [] })
    .sort((a, b) => rank[box(s.items[a.item.id])] - rank[box(s.items[b.item.id])])
}
export const findItem = (id: string, s: State = get()): Item | undefined => itemById.get(id) ?? jobWordById(id) ?? seenItems(s).find(i => i.id === id)
