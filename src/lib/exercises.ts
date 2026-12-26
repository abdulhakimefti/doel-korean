import { ITEMS, byId } from '../content'
import { jobWords } from './jobwords'
import { norm } from './korean'
import { get } from './store'
import type { Item, Lesson, Skill, Tri } from './types'

export type Mode = 'hear' | 'read' | 'recall'
export type Ex = Kind & { /** From an earlier lesson. */ old?: boolean }
type Kind =
  | { k: 'teach'; item: Item }
  | { k: 'grammar'; lesson: Lesson }
  | { k: 'sound'; lesson: Lesson }
  | { k: 'trace'; item: Item }
  | { k: 'sents'; list: Item[] }
  | { k: 'echo'; list: Item[] }
  | { k: 'gap'; item: Item; skill: 'R'; target: Tri; hole: number; right: string; options: string[] }
  | { k: 'pick'; mode: Mode; item: Item; skill: Skill; options: Item[] }
  | { k: 'type'; item: Item; skill: 'W'; dictation: boolean }
  | { k: 'build'; item: Item; skill: 'W' | 'L'; target: Tri; tiles: string[]; hear?: boolean }
  | { k: 'speak'; item: Item; skill: 'S'; target: Tri }
  | { k: 'dialog'; lesson: Lesson; skill: 'L' | 'R' }
type Shown = 'teach' | 'grammar' | 'sound' | 'trace' | 'sents' | 'echo'
export type Graded = Exclude<Ex, { k: Shown }>
export const isGraded = (e: Ex): e is Graded => !['teach', 'grammar', 'sound', 'trace', 'sents', 'echo'].includes(e.k)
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
export const sentenceOf = (item: Item): Tri => sentence(item)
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
export const gap = (item: Item, near: Item[]): Ex => gapAt(item, sentence(item), holeOf(item), near)
export function gapAt(item: Item, target: Tri, hole: number, near: Item[]): Ex {
  const ws = target.ko.split(' ').map(plain), out = [ws[hole]]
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
  const all = lessonSentences(l), list = shuffle(all).slice(0, get().way.sents)
  if (!list.length) return []
  return [{ k: 'sents', list }, ...list.map(i => gap(i, all)), ...shuffle(list).slice(0, Math.ceil(list.length * 0.6)).map((i, n) => building(i, sentence(i), n % 3 === 1))]
}
/** A word from an earlier lesson. With a skill, that is the one due for review. */
export interface Old { item: Item; skill?: Skill }
const again = ({ item, skill }: Old, n: number): Ex => ({ ...(skill ? forSkill(item, skill) : pick(item, (['hear', 'recall', 'hear', 'read'] as const)[n % 4])), old: true })

type Ask = Mode | 'type' | 'dict' | 'say'
export function put(i: Item, how: Ask, near?: Item[]): Ex {
  if (how === 'say') return speaking(i)
  if (how === 'type') return i.ko.length <= 7 && get().opt.write ? typing(i) : pick(i, 'recall', near)
  if (how === 'dict') return i.ko.length <= 6 && get().opt.write ? typing(i, true) : pick(i, 'hear', near)
  return pick(i, how, near)
}
/** The order in which one word is asked, for each skill the learner may want most of. */
const ORDER: Record<'all' | Skill, Ask[]> = {
  all: ['hear', 'read', 'recall', 'hear', 'recall', 'read', 'type', 'hear', 'recall', 'read', 'hear', 'recall'],
  L: ['hear', 'read', 'hear', 'recall', 'hear', 'dict', 'hear', 'hear', 'recall', 'hear', 'dict', 'hear'],
  R: ['read', 'hear', 'read', 'recall', 'read', 'read', 'recall', 'read', 'hear', 'read', 'recall', 'read'],
  W: ['read', 'recall', 'type', 'hear', 'type', 'recall', 'type', 'dict', 'type', 'recall', 'type', 'type'],
  S: ['hear', 'read', 'say', 'recall', 'say', 'hear', 'say', 'recall', 'say', 'hear', 'say', 'say']
}
/** Teach a few words, check them at once, and bring each group back after later ones, at growing distances. `extra` adds cards after a group. */
function drill(its: Item[], known: (id: string) => boolean, mixed: Ex[], near?: Item[], extra: (g: number, last: boolean) => Ex[] = () => []): Ex[] {
  const { asks, group, echo, focus } = get().way, out: Ex[] = [], groups: Item[][] = [], order = ORDER[focus], now = asks < 4 ? 1 : 2, end = asks < 7 ? 1 : 2
  for (let i = 0; i < its.length; i += group) groups.push(its.slice(i, i + group))
  const gaps = [1, 3, 5, 2, 7, 4, 9, 6].slice(0, asks - now - end).sort((a, b) => a - b)
  let heard: Item[] = []
  out.push(...mixed.splice(0, 4))
  for (let g = 0; g < groups.length + Math.max(0, ...gaps); g++) {
    const set = groups[g], last = g === groups.length - 1
    if (set) {
      for (const it of set) if (!known(it.id)) { out.push({ k: 'teach', item: it }); if (get().opt.trace && it.ko.length <= 5) out.push({ k: 'trace', item: it }) }
      out.push(...shuffle(set.map((it, j) => put(it, order[j % 2], near))))
      if (now > 1) out.push(...shuffle(set.flatMap((it, j) => (known(it.id) ? [] : [put(it, order[1 - (j % 2)], near)]))))
      out.push(...extra(g, last)); heard.push(...set)
    }
    gaps.forEach((far, r) => { if (groups[g - far]) out.push(...shuffle(groups[g - far].filter(i => !known(i.id))).map(i => put(i, order[now + r], near))) })
    if (echo && set && (heard.length >= 6 || last)) { out.push({ k: 'echo', list: heard }); heard = [] }
    if (g % 2) out.push(...mixed.splice(0, 1))
  }
  return out
}
/** The last round of a lesson: every word once more, in the skills the learner wants. The second time round each word gets another kind of question. */
function mix(its: Item[], round: number, near?: Item[]): Ex[] {
  const long = (i: Item) => (i.ko.length <= 7 ? typing(i) : building(i)), kinds: Record<'all' | Skill, ((i: Item) => Ex)[]> = {
    all: [long, speaking, i => pick(i, 'recall', near)],
    L: [i => put(i, 'dict', near), i => pick(i, 'hear', near), i => building(i, sentence(i), true)],
    R: [i => pick(i, 'read', near), i => pick(i, 'recall', near), building],
    W: [long, i => put(i, 'type', near), i => pick(i, 'recall', near)],
    S: [speaking, speaking, i => pick(i, 'recall', near)]
  }
  return shuffle(its).map((i, n) => kinds[get().way.focus][(n + round) % 3](i))
}
const rounds = () => (get().way.asks < 7 ? 1 : 2)
/** Words that were forgotten: taught again and asked as often as new ones, with known words of the same lesson between them. */
export function relearn(bad: Item[], near: Item[]): Ex[] {
  const ids = new Set(bad.map(b => b.id)), out = drill(bad, () => false, shuffle(near.filter(n => !ids.has(n.id))).slice(0, 8).map((n, i) => pick(n, i % 2 ? 'recall' : 'hear', near)).reverse(), near)
  // Nothing known to start with here: the forgotten word comes first.
  const first = out.findIndex(e => e.k === 'teach'), lead = out.splice(0, first)
  for (let r = 0; r < rounds(); r++) out.push(...shuffle([...mix(bad, r, near), ...(r ? [] : lead)]))
  return out
}
export type Knows = 'new' | 'once' | 'solid'
/** The words of a job lesson before any sentence. Words known a little are only checked at the end. A miss brings a word back until it is right twice. */
export function wordPlan(l: Lesson, knows: (id: string) => Knows = () => 'new', old: Old[] = []): Ex[] {
  const ws = jobWords(l), fresh = ws.filter(w => knows(w.id) === 'new'), known = ws.filter(w => knows(w.id) === 'once')
  if (!fresh.length && !known.length) return []
  const mixed = old.map(again), out = drill(fresh, () => false, mixed, ws)
  for (let r = 0; r < rounds(); r++) out.push(...shuffle([...fresh.map((w, i) => (r || w.ko.length > 5 ? pick(w, r && i % 2 ? 'hear' : 'recall', ws) : typing(w))), ...(r ? [] : [...known.map((w, i) => pick(w, i % 2 ? 'recall' : 'hear', ws)), ...mixed])]))
  return out
}
/** New words a few at a time, with old ones first and in between. Then every word is used in the skills the learner chose, and whole sentences close the lesson. */
export function lessonPlan(l: Lesson, known: (id: string) => boolean = () => false, old: Old[] = [], bridge: Ex[] = []): Ex[] {
  const { gram, talk } = get().way, its = l.items, mixed = old.map(again); let told = false, sounded = false
  const out = drill(its, known, mixed, undefined, (g, last) => {
    const more: Ex[] = []
    if (l.grammar && gram && !told && (g === 2 || last)) { told = true; more.push({ k: 'grammar', lesson: l }, ...l.grammar.examples.slice(0, 2).map((x, j) => building({ ...its[j], ex: x }, x))) }
    if (l.sound && !sounded && (g === 1 || last)) { sounded = true; more.push({ k: 'sound', lesson: l }) }
    return more
  })
  for (let r = 0; r < rounds(); r++) out.push(...shuffle([...mix(r ? its.filter(i => !known(i.id)) : its, r), ...(r ? [] : mixed)]))
  if (talk) out.push({ k: 'dialog', lesson: l, skill: l.kind === 'main' && l.n > 30 && l.n % 2 ? 'R' : 'L' })
  return [...out, ...bridge, ...closing(l)]
}
export const testPlan = (items: Item[], n = 10): Ex[] => shuffle(items).slice(0, n).map((it, i) => [pick(it, 'recall'), pick(it, 'hear'), building(it)][i % 3])
