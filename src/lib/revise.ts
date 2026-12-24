import { JOBS, MAIN } from '../content'
import { gap, gapAt, lessonSentences, pick, shuffle, speaking, typing, building, sentenceOf, type Ex, type Old } from './exercises'
import { jobWords } from './jobwords'
import { explain } from './parse'
import { box, dueItems, skillsOf } from './srs'
import { get, type State } from './store'
import type { Item, Lesson, Tri } from './types'

/** The order lessons are taken in: a job lesson comes right after the main lesson that opens it. */
const jobAt = new Map(JOBS.map(j => [j.at, j]))
export const PATH: Lesson[] = MAIN.flatMap(m => { const j = jobAt.get(m.n); return j ? [m, j] : [m] })
const place = new Map(PATH.map((l, i) => [l.id, i]))
/** Every three lessons there is a stop that brings all three back. */
export interface Stop { id: string; n: number; lessons: Lesson[] }
export const STOPS: Stop[] = Array.from({ length: Math.ceil(PATH.length / 3) }, (_, i) => ({ id: `V${i + 1}`, n: i + 1, lessons: PATH.slice(i * 3, i * 3 + 3) }))
export const stopById = new Map(STOPS.map(v => [v.id, v]))
export const stopOpen = (v: Stop, s: State) => v.lessons.every(l => s.done[l.id])

export const wordsOf = (l: Lesson): Item[] => { const own = new Set(l.items.map(i => i.ko)); return [...jobWords(l).filter(w => !own.has(w.ko)), ...l.items] }
const once = (list: Item[]) => { const had = new Set<string>(); return list.filter(i => !had.has(i.ko) && had.add(i.ko)) }
const RANK = { red: 0, orange: 1, new: 2, yellow: 3, green: 4, blue: 5 }
const weakFirst = (list: Item[], s: State) => { const r = new Map(list.map(i => [i.id, RANK[box(s.items[i.id], skillsOf(i.id))]])); return shuffle(list).sort((a, b) => r.get(a.id)! - r.get(b.id)!) }

/** The newest finished stop that has not been revised. Lessons skipped by the placement test have nothing to revise. */
export function dueStop(s: State): Stop | undefined {
  for (let i = STOPS.length - 1; i >= 0; i--) if (stopOpen(STOPS[i], s)) {
    const v = STOPS[i]
    return !s.prac.rev[v.id] && v.lessons.some(l => l.items.some(x => Object.keys(s.items[x.id]?.sk ?? {}).length)) ? v : undefined
  }
}
/** The lessons finished just before this one, nearest first. */
export function before(l: Lesson, s: State = get(), n = 3): Lesson[] {
  const out: Lesson[] = []
  for (let i = place.get(l.id)! - 1; i >= 0 && out.length < n; i--) if (s.done[PATH[i].id]) out.push(PATH[i])
  return out
}
/** Old words to mix into a new lesson: some that are due for review anyway, the rest from the last three lessons, weak ones first. */
export function oldFor(l: Lesson, s: State = get(), n = 12): Old[] {
  const here = new Set(wordsOf(l).map(i => i.ko)), out: Old[] = [], add = (o: Old) => { if (out.length < n && !here.has(o.item.ko)) { here.add(o.item.ko); out.push(o) } }
  const near = before(l, s).map(b => weakFirst(wordsOf(b), s))
  dueItems(s).slice(0, Math.floor(n / 3)).forEach(({ item, skill }) => add({ item, skill }))
  // The lesson just finished gives the most.
  for (let k = 0; out.length < n && k < 40; k++) for (const [j, list] of near.entries()) if (k % (j + 1) === 0 && list[Math.floor(k / (j + 1))]) add({ item: list[Math.floor(k / (j + 1))] })
  return shuffle(out)
}
/** Old words inside this lesson's own sentences. The sentence is new, the missing word is not. */
export function bridges(l: Lesson, s: State = get(), n = 3): Ex[] {
  const here = new Set(wordsOf(l).map(i => i.ko)), known = new Map<string, { item: Item; at: number }>()
  for (let i = 0; i < place.get(l.id)!; i++) if (s.done[PATH[i].id]) for (const w of wordsOf(PATH[i])) if (w.ko.length > 1 && !w.ko.includes(' ') && !here.has(w.ko)) known.set(`${w.ko}|${w.en}`, { item: w, at: i })
  const lines: Tri[] = [...l.items.flatMap(i => (i.ex ? [i.ex] : i.ko.includes(' ') ? [i] : [])), ...l.dialog, ...(l.grammar?.examples ?? [])], near = lessonSentences(l), found: { item: Item; at: number; t: Tri; hole: number }[] = []
  for (const t of lines) {
    const ws = t.ko.split(' ')
    if (ws.length < 3 || ws.length > 12) continue
    explain(t, l.id).forEach((w, hole) => { const p = w.parts[0], k = p?.kind === 'word' && known.get(`${p.ko}|${p.en}`); if (k && ws[hole] === w.text) found.push({ ...k, t, hole }) })
  }
  const used = new Set<string>(), out: Ex[] = []
  for (const f of found.sort((a, b) => b.at - a.at)) if (out.length < n && !used.has(f.item.ko) && !used.has(f.t.ko)) { used.add(f.item.ko); used.add(f.t.ko); out.push({ ...gapAt(f.item, f.t, f.hole, near), old: true }) }
  return out
}
/** Three lessons in one sitting: hear the words, answer by ear, say what they are in Korean, then their sentences and a talk. */
export function revisionPlan(v: Stop, s: State = get()): Ex[] {
  const words = weakFirst(once(v.lessons.flatMap(wordsOf)), s).slice(0, get().opt.more ? 30 : 18), out: Ex[] = [], sets: Item[][] = []
  for (let i = 0; i < words.length; i += 6) sets.push(words.slice(i, i + 6))
  sets.forEach((set, i) => {
    out.push({ k: 'echo', list: set }, ...shuffle(set).map(w => pick(w, 'hear', words)))
    if (i) out.push(...shuffle(sets[i - 1]).map(w => pick(w, 'recall', words)))
  })
  if (sets.length) out.push(...shuffle(sets[sets.length - 1]).map(w => pick(w, 'recall', words)))
  out.push(...words.slice(0, 6).map((w, i) => (i % 2 ? speaking(w) : w.ko.length <= 7 ? typing(w) : pick(w, 'read', words))))
  const all = v.lessons.flatMap(lessonSentences), list = v.lessons.flatMap(l => shuffle(lessonSentences(l)).slice(0, 2))
  if (list.length) out.push({ k: 'sents', list }, ...shuffle(list).map(i => gap(i, all)), ...shuffle(list).slice(0, 3).map(i => building(i, sentenceOf(i), true)))
  const talk = v.lessons.filter(l => l.dialog.length).at(-1)
  if (talk) out.push({ k: 'dialog', lesson: talk, skill: 'L' })
  return out
}
/** What to play on repeat for a lesson or a stop: each word, then the sentences. */
export const loopOf = (ls: Lesson[]): Item[] => [...once(ls.flatMap(wordsOf)), ...ls.filter(l => l.kind === 'job').flatMap(lessonSentences)]
