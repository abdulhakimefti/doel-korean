import { ITEMS, byId } from '../content'
import { jobWords } from './jobwords'
import { norm } from './korean'
import { get } from './store'
import type { Item, Lesson, Skill, Tri } from './types'

export type Mode = 'hear' | 'read' | 'recall'
export type Ex =
  | { k: 'teach'; item: Item }
  | { k: 'grammar'; lesson: Lesson }
  | { k: 'sound'; lesson: Lesson }
  | { k: 'trace'; item: Item }
  | { k: 'sents'; list: Item[] }
  | { k: 'gap'; item: Item; skill: 'R'; target: Tri; hole: number; right: string; options: string[] }
  | { k: 'pick'; mode: Mode; item: Item; skill: Skill; options: Item[] }
  | { k: 'type'; item: Item; skill: 'W'; dictation: boolean }
  | { k: 'build'; item: Item; skill: 'W' | 'L'; target: Tri; tiles: string[]; hear?: boolean }
  | { k: 'speak'; item: Item; skill: 'S'; target: Tri }
  | { k: 'dialog'; lesson: Lesson; skill: 'L' | 'R' }
type Shown = 'teach' | 'grammar' | 'sound' | 'trace' | 'sents'
export type Graded = Exclude<Ex, { k: Shown }>
export const isGraded = (e: Ex): e is Graded => !['teach', 'grammar', 'sound', 'trace', 'sents'].includes(e.k)
export const exItem = (e: Ex): Item | undefined => ('item' in e ? e.item : undefined)

export function shuffle<T>(a: readonly T[], rnd = Math.random): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const isPhrase = (i: Item) => i.ko.includes(' ')
const PHRASES = ITEMS.filter(isPhrase), WORDS = ITEMS.filter(i => !isPhrase(i))
/** The separate senses in "to look, to see" or "দেখা (ছবি)", without the hints in brackets. */
const senses = (t: string) => t.toLowerCase().replace(/\(.*?\)/g, '').split(/[,;]/).map(x => x.trim().replace(/^(to be|to|the|a|an) /, '')).filter(Boolean)
const meets = (a: string, b: string) => { const y = senses(b); return senses(a).some(x => y.includes(x)) }
export const sameMeaning = (a: Item, b: Item) => meets(a.bn, b.bn) || meets(a.en, b.en)
/** Another Korean word that also fits the meaning asked for, so the learner can be told instead of punished. */
export const alsoRight = (typed: string, item: Item) => WORDS.some(o => o.id !== item.id && norm(o.ko) === norm(typed) && sameMeaning(o, item))
export function options(item: Item, n = 4, near: Item[] = byId.get(item.lesson)?.items ?? []): Item[] {
  const out: Item[] = [item], add = (o: Item) => { if (out.length < n && out.every(x => x.id !== o.id && x.ko !== o.ko && !sameMeaning(x, o))) out.push(o) }
  shuffle(near.filter(o => isPhrase(o) === isPhrase(item))).forEach(add)
  const pool = isPhrase(item) ? PHRASES : WORDS
  while (out.length < n) add(pool[Math.floor(Math.random() * pool.length)])
  return shuffle(out)
}
export const pick = (item: Item, mode: Mode, near?: Item[]): Ex => ({ k: 'pick', mode, item, skill: mode === 'hear' ? 'L' : mode === 'read' ? 'R' : 'W', options: options(item, 4, near) })
/** Typing and speaking can be switched off by the learner. Then the same word is asked by choosing. */
export const typing = (item: Item, dictation = false): Ex => (get().opt.write ? { k: 'type', item, skill: 'W', dictation } : pick(item, dictation ? 'hear' : 'recall'))
const sentence = (item: Item): Tri => (item.bare ? item : item.ex ?? item)
export const speaking = (item: Item): Ex => (get().opt.speak ? { k: 'speak', item, skill: 'S', target: sentence(item) } : pick(item, 'hear'))
export function building(item: Item, target: Tri = sentence(item), hear = false): Ex {
  const words = target.ko.split(' ')
  if (words.length < 3) return item.ko.length <= 12 ? typing(item) : pick(item, 'recall')
  const extra: string[] = []
  while (extra.length < 2) {
    const other = sentence(ITEMS[Math.floor(Math.random() * ITEMS.length)]).ko.split(' '), w = other[Math.floor(Math.random() * other.length)]
    if (!words.includes(w) && !extra.includes(w)) extra.push(w)
  }
  return { k: 'build', item, skill: hear ? 'L' : 'W', target, tiles: shuffle([...words, ...extra]), hear }
}
/** A fresh question on the same item, never the kind that was just missed. */
export function variant(item: Item, avoid?: Ex, round = 0): Ex {
  const kinds: (() => Ex)[] = [() => pick(item, 'recall'), () => pick(item, 'read'), () => pick(item, 'hear'), () => building(item)]
  const all = kinds.map(f => f()).filter(e => !(avoid && e.k === avoid.k && (e.k !== 'pick' || (avoid.k === 'pick' && e.mode === avoid.mode))))
  return all[round % all.length]
}
export function forSkill(item: Item, skill: Skill): Ex {
  if (skill === 'L') return Math.random() < 0.35 && item.ko.length <= 6 ? typing(item, true) : pick(item, 'hear')
  if (skill === 'R') return pick(item, 'read')
  if (skill === 'S') return speaking(item)
  return item.ko.length <= 7 ? typing(item) : building(item)
}
const plain = (w: string) => w.replace(/^[^가-힣\dA-Za-z]+|[^가-힣\dA-Za-z%]+$/g, '')
/** The place of an item in its own sentence: the word that begins like it, or else the longest one. */
function holeOf(item: Item): number {
  const ws = sentence(item).ko.split(' ').map(plain), stem = item.ko.split(' ')[0].replace(/다$/, '')
  for (let n = stem.length; n > 0; n--) { const i = ws.findIndex(w => w.startsWith(stem.slice(0, n))); if (i >= 0 && (n > 1 || stem.length === 1)) return i }
  return ws.reduce((best, w, i) => (w.length > ws[best].length ? i : best), 0)
}
/** A sentence with one word missing. The wrong choices are the same kind of word from other sentences. */
export function gap(item: Item, near: Item[]): Ex {
  const target = sentence(item), hole = holeOf(item), ws = target.ko.split(' ').map(plain), out = [ws[hole]]
  const add = (o: Item) => { const w = plain(sentence(o).ko.split(' ')[holeOf(o)]); if (out.length < 4 && w && !ws.includes(w) && !out.includes(w) && !sameMeaning(o, item)) out.push(w) }
  shuffle(near.filter(o => o.id !== item.id)).forEach(add)
  while (out.length < 4) add(ITEMS[Math.floor(Math.random() * ITEMS.length)])
  return { k: 'gap', item, skill: 'R', target, hole, right: ws[hole], options: shuffle(out) }
}
/** Sentences that close a lesson: the examples of its words, or for a job lesson the lines of its talk. An @ marks a line that has no review card. */
export function lessonSentences(l: Lesson): Item[] {
  if (l.kind === 'job') return l.dialog.map((d, j) => ({ id: `${l.id}@${j}`, lesson: l.id, ko: d.ko, bn: d.bn, en: d.en }))
  return l.items.filter(i => i.ex && i.ex.ko.includes(' '))
}
function closing(l: Lesson): Ex[] {
  const all = lessonSentences(l), list = shuffle(all).slice(0, 5)
  if (!list.length) return []
  return [{ k: 'sents', list }, ...list.map(i => gap(i, all)), ...shuffle(list).slice(0, 3).map((i, n) => building(i, sentence(i), n === 1))]
}
export type Knows = 'new' | 'once' | 'solid'
/** The words of a job lesson before any sentence. A new word is shown, then asked in three ways, then once more at the end. A miss brings it back until it is right twice. */
export function wordPlan(l: Lesson, knows: (id: string) => Knows = () => 'new'): Ex[] {
  const ws = jobWords(l), fresh = ws.filter(w => knows(w.id) === 'new'), old = ws.filter(w => knows(w.id) === 'once'), out: Ex[] = []
  for (let i = 0; i < fresh.length; i += 3) {
    const set = fresh.slice(i, i + 3)
    for (const w of set) { out.push({ k: 'teach', item: w }); if (get().opt.trace) out.push({ k: 'trace', item: w }) }
    out.push(...shuffle(set).map(w => pick(w, 'read', ws)), ...shuffle(set).map(w => pick(w, 'hear', ws)), ...shuffle(set).map(w => pick(w, 'recall', ws)))
  }
  return [...out, ...shuffle([...fresh.map(w => (w.ko.length <= 5 ? typing(w) : pick(w, 'recall', ws))), ...old.map((w, i) => pick(w, i % 2 ? 'recall' : 'hear', ws))])]
}
/** Teach in twos and check at once, then use the words in all four skills, and close with whole sentences. */
export function lessonPlan(l: Lesson, known: (id: string) => boolean = () => false): Ex[] {
  const out: Ex[] = []
  const its = l.items
  for (let i = 0; i < its.length; i += 2) {
    const two = its.slice(i, i + 2)
    two.forEach(it => { if (!known(it.id)) { out.push({ k: 'teach', item: it }); if (get().opt.trace && it.ko.length <= 5) out.push({ k: 'trace', item: it }) } })
    out.push(...shuffle(two.map((it, j) => pick(it, j % 2 ? 'read' : 'hear'))))
    if (i === 4 && l.grammar) {
      out.push({ k: 'grammar', lesson: l })
      l.grammar.examples.slice(0, 2).forEach((x, j) => out.push(building({ ...its[j], ex: x }, x)))
    }
    if (i === 2 && l.sound) out.push({ k: 'sound', lesson: l })
  }
  // Long lessons practise twelve of their words again at the end; reviews bring the rest.
  const mix = shuffle(its).slice(0, 12)
  const third = Math.ceil(mix.length / 3)
  out.push(...shuffle([
    ...mix.slice(0, third).map(i => (i.ko.length <= 7 ? typing(i) : building(i))),
    ...mix.slice(third, third * 2).map(speaking),
    ...mix.slice(third * 2).map(i => pick(i, 'recall'))
  ]))
  out.push({ k: 'dialog', lesson: l, skill: l.kind === 'main' && l.n > 30 && l.n % 2 ? 'R' : 'L' })
  out.push(...closing(l))
  return out
}
export const testPlan = (items: Item[], n = 10): Ex[] => shuffle(items).slice(0, n).map((it, i) => [pick(it, 'recall'), pick(it, 'hear'), building(it)][i % 3])
