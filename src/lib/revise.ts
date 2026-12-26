import { JOBS, MAIN } from '../content'
import { gap, gapAt, lessonSentences, pick, put, shuffle, speaking, typing, building, sentenceOf, type Ex, type Old } from './exercises'
import { jobWords } from './jobwords'
import { explain } from './parse'
import { box, dueItems, skillsOf } from './srs'
import { get, set, type State } from './store'
import type { Item, Lesson, Skill, Tri } from './types'
import type { Own, Way } from './way'

/** The order lessons are taken in: a job lesson comes right after the main lesson that opens it. */
const jobAt = new Map(JOBS.map(j => [j.at, j]))
export const PATH: Lesson[] = MAIN.flatMap(m => { const j = jobAt.get(m.n); return j ? [m, j] : [m] })
const place = new Map(PATH.map((l, i) => [l.id, i]))
/** After every few lessons there is a stop that brings them all back. The learner chooses how many. */
export interface Stop { id: string; n: number; lessons: Lesson[] }
const made = new Map<string, Stop[]>()
export function stopsFor({ every, path }: Pick<Way, 'every' | 'path'>): Stop[] {
  // The first version had three lessons on both lines and plain names, V1 and up.
  const tag = `${every === 3 ? '' : `x${every}`}${path === 'main' ? 'm' : ''}`, kept = made.get(tag)
  if (kept || !every) return kept ?? []
  const all = path === 'main' ? MAIN : PATH, out = Array.from({ length: Math.ceil(all.length / every) }, (_, i) => ({ id: `V${i + 1}${tag}`, n: i + 1, lessons: all.slice(i * every, (i + 1) * every) }))
  made.set(tag, out); return out
}
export const STOPS = stopsFor({ every: 3, path: 'both' })
export function findStop(id: string): Stop | undefined {
  const m = /^V(\d+)(?:x(\d+))?(m?)$/.exec(id); if (!m) return
  const every = Number(m[2] ?? 3); return every > 0 && every <= 50 ? stopsFor({ every, path: m[3] ? 'main' : 'both' })[Number(m[1]) - 1] : undefined
}
export const stopOpen = (v: Stop, s: State) => v.lessons.every(l => s.done[l.id])
let last: { rev: State['prac']['rev']; ids: Set<string> } | undefined
/** Gone over already, at this stop or at others that cover the same lessons. Changing the distance must not bring everything back. */
export function stopDone(v: Stop, s: State): boolean {
  const rev = s.prac.rev
  if (last?.rev !== rev) last = { rev, ids: new Set(Object.keys(rev).flatMap(k => findStop(k)?.lessons.map(l => l.id) ?? [k])) }
  return !!rev[v.id] || v.lessons.every(l => last!.ids.has(l.id))
}

export const wordsOf = (l: Lesson): Item[] => { const own = new Set(l.items.map(i => i.ko)); return [...jobWords(l).filter(w => !own.has(w.ko)), ...l.items] }
const once = (list: Item[]) => { const had = new Set<string>(); return list.filter(i => !had.has(i.ko) && had.add(i.ko)) }
const RANK = { red: 0, orange: 1, new: 2, yellow: 3, green: 4, blue: 5 }
const weakFirst = (list: Item[], s: State) => { const r = new Map(list.map(i => [i.id, RANK[box(s.items[i.id], skillsOf(i.id))]])); return shuffle(list).sort((a, b) => r.get(a.id)! - r.get(b.id)!) }

/** The newest finished stop that has not been revised. Lessons skipped by the placement test have nothing to revise. */
export function dueStop(s: State): Stop | undefined {
  const all = stopsFor(s.way)
  for (let i = all.length - 1; i >= 0; i--) if (stopOpen(all[i], s)) {
    const v = all[i]
    return !stopDone(v, s) && v.lessons.some(l => l.items.some(x => Object.keys(s.items[x.id]?.sk ?? {}).length)) ? v : undefined
  }
}
/** The lessons finished just before this one, nearest first. */
export function before(l: Lesson, s: State = get(), n = s.way.back): Lesson[] {
  const out: Lesson[] = []
  for (let i = place.get(l.id)! - 1; i >= 0 && out.length < n; i--) if (s.done[PATH[i].id]) out.push(PATH[i])
  return out
}
/** Old words to mix into a new lesson: some that are due for review anyway, the rest from the last few lessons, weak ones first. */
export function oldFor(l: Lesson, s: State = get(), n = s.way.old): Old[] {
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
interface Mix { times: number; ask: Skill[]; echo: boolean; lines: Item[]; gram: Lesson[]; talk?: Lesson; tail?: boolean }
const HOW: Record<Skill, 'hear' | 'read' | 'recall' | 'say'> = { L: 'hear', R: 'read', W: 'recall', S: 'say' }
/** Six words at a time: hear them, answer, and meet them again after the next six, until each was asked often enough. Then grammar, sentences and a talk. */
function compose(words: Item[], near: Lesson[], m: Mix): Ex[] {
  const out: Ex[] = [], sets: Item[][] = [], all = near.flatMap(lessonSentences)
  for (let i = 0; i < words.length; i += 6) sets.push(words.slice(i, i + 6))
  const ask = (w: Item, r: number, j: number) => { const k = m.ask[(r < m.ask.length ? r : r + j) % m.ask.length]; return put(w, k === 'W' && r > 1 ? 'type' : HOW[k], words) }
  for (let g = 0; g < sets.length + m.times - 1; g++) {
    if (sets[g] && m.echo) out.push({ k: 'echo', list: sets[g] })
    for (let r = 0; r < m.times; r++) if (sets[g - r]) out.push(...shuffle(sets[g - r]).map((w, j) => ask(w, r, j)))
  }
  if (m.tail) out.push(...words.slice(0, 6).map((w, i) => (i % 2 ? speaking(w) : w.ko.length <= 7 ? typing(w) : pick(w, 'read', words))))
  for (const l of m.gram) out.push({ k: 'grammar', lesson: l }, ...l.grammar!.examples.slice(0, 1).map(x => building({ ...l.items[0], ex: x }, x)))
  if (m.lines.length) out.push({ k: 'sents', list: m.lines }, ...shuffle(m.lines).map(i => gap(i, all)), ...shuffle(m.lines).slice(0, Math.ceil(m.lines.length / 2)).map(i => building(i, sentenceOf(i), true)))
  if (m.talk) out.push({ k: 'dialog', lesson: m.talk, skill: 'L' })
  return out
}
/** The lessons of a stop in one sitting, weak words first. It follows how much repetition the learner wants. */
export function revisionPlan(v: Stop, s: State = get()): Ex[] {
  const { asks, echo } = s.way, ls = v.lessons, words = weakFirst(once(ls.flatMap(wordsOf)), s).slice(0, asks > 2 ? 30 : 18)
  return compose(words, ls, { times: asks < 3 ? 1 : asks < 7 ? 2 : 3, ask: ['L', 'W', 'R'], echo, tail: true, gram: [], lines: shuffle(ls.flatMap(l => shuffle(lessonSentences(l)).slice(0, 2))).slice(0, 6), talk: ls.filter(l => l.dialog.length).at(-1) })
}

/* Revisions the learner puts together. */
const LINES = { both: PATH, main: MAIN, job: JOBS }
/** Finished lessons to choose from. */
export const linesOf = (line: Own['line'], s: State = get()): Lesson[] => LINES[line].filter(l => s.done[l.id])
/** Every finished lesson from the first one chosen to the last, in either direction. */
export function range(o: Pick<Own, 'line' | 'from' | 'to'>, s: State = get()): Lesson[] {
  const all = LINES[o.line], a = all.findIndex(l => l.id === o.from), b = all.findIndex(l => l.id === o.to)
  return a < 0 || b < 0 ? [] : all.slice(Math.min(a, b), Math.max(a, b) + 1).filter(l => s.done[l.id])
}
export const scope = (o: Own, s: State = get()): Lesson[] => { const off = new Set(o.off); return range(o, s).filter(l => !off.has(l.id)) }
/** The words still to do in this round. */
export function leftOf(o: Own, s: State = get()): Item[] {
  const seen = new Set(o.seen), due = o.which === 'due' ? new Set(dueItems(s).map(d => d.item.id)) : undefined
  return once(scope(o, s).flatMap(wordsOf)).filter(w => !seen.has(w.id) && (due ? due.has(w.id) : o.which === 'all' || ['red', 'orange'].includes(box(s.items[w.id], skillsOf(w.id)))))
}
export const sitting = (o: Own, s: State = get()): Item[] => { const left = leftOf(o, s); return (o.order === 'order' ? left : o.order === 'mix' ? shuffle(left) : weakFirst(left, s)).slice(0, o.size) }
/** The lessons these words belong to. */
const homes = (words: Item[], ls: Lesson[]) => { const ids = new Set(words.map(w => w.ko)); return ls.filter(l => wordsOf(l).some(w => ids.has(w.ko))) }
export function ownPlan(o: Own, words: Item[], s: State = get()): Ex[] {
  const near = homes(words, scope(o, s))
  return compose(words, near, { times: o.times, ask: o.ask, echo: o.echo, lines: shuffle(near.flatMap(lessonSentences)).slice(0, o.sents), gram: o.gram ? shuffle(near.filter(l => l.grammar)).slice(0, 3) : [], talk: o.talk ? shuffle(near.filter(l => l.dialog.length))[0] : undefined })
}
/** Count a finished sitting. When no word is left the round is complete, and its lessons count as revised. */
export function endSitting(id: string, words: Item[], now = Date.now()): boolean {
  const o = get().own.find(x => x.id === id); if (!o) return false
  const next = { ...o, seen: [...new Set([...o.seen, ...words.map(w => w.id)])], at: now }, full = !leftOf(next).length
  set(s => ({ own: s.own.map(x => (x.id !== id ? x : full ? { ...next, seen: [], rounds: o.rounds + 1 } : next)),
    ...(full && o.which === 'all' ? { prac: { ...s.prac, rev: { ...s.prac.rev, ...Object.fromEntries(scope(o, s).map(l => [l.id, now])) } } } : {}) }))
  return full
}
/** What to play on repeat for a lesson or a stop: each word, then the sentences. */
export const loopOf = (ls: Lesson[]): Item[] => [...once(ls.flatMap(wordsOf)), ...ls.filter(l => l.kind === 'job').flatMap(lessonSentences)]
