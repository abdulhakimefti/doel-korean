import { ITEMS, LESSONS } from '../content'
import type { Item, Lesson, Skill, Tri } from './types'

export type Mode = 'hear' | 'read' | 'recall'
export type Ex =
  | { k: 'teach'; item: Item }
  | { k: 'grammar'; lesson: Lesson }
  | { k: 'sound'; lesson: Lesson }
  | { k: 'pick'; mode: Mode; item: Item; skill: Skill; options: Item[] }
  | { k: 'type'; item: Item; skill: 'W'; dictation: boolean }
  | { k: 'build'; item: Item; skill: 'W'; target: Tri; tiles: string[] }
  | { k: 'speak'; item: Item; skill: 'S'; target: Tri }
  | { k: 'dialog'; lesson: Lesson; skill: 'L' | 'R' }
export type Graded = Exclude<Ex, { k: 'teach' | 'grammar' | 'sound' }>
export const isGraded = (e: Ex): e is Graded => e.k !== 'teach' && e.k !== 'grammar' && e.k !== 'sound'
export const exItem = (e: Ex): Item | undefined => ('item' in e ? e.item : undefined)

export function shuffle<T>(a: readonly T[], rnd = Math.random): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
const isPhrase = (i: Item) => i.ko.includes(' ')
export function options(item: Item, n = 4): Item[] {
  const same = LESSONS.find(l => l.id === item.lesson)?.items ?? []
  const differs = (o: Item) => o.id !== item.id && o.bn !== item.bn && o.ko !== item.ko && o.en !== item.en
  const out: Item[] = [item]
  for (const pool of [shuffle(same), shuffle(ITEMS.filter(i => isPhrase(i) === isPhrase(item)))])
    for (const o of pool) if (out.length < n && differs(o) && out.every(x => x.bn !== o.bn && x.ko !== o.ko)) out.push(o)
  return shuffle(out)
}
export const pick = (item: Item, mode: Mode): Ex => ({ k: 'pick', mode, item, skill: mode === 'hear' ? 'L' : mode === 'read' ? 'R' : 'W', options: options(item) })
export const typing = (item: Item, dictation = false): Ex => ({ k: 'type', item, skill: 'W', dictation })
const sentence = (item: Item): Tri => item.ex ?? item
export const speaking = (item: Item): Ex => ({ k: 'speak', item, skill: 'S', target: sentence(item) })
export function building(item: Item, target: Tri = sentence(item)): Ex {
  const words = target.ko.split(' ')
  if (words.length < 3) return item.ko.length <= 12 ? typing(item) : pick(item, 'recall')
  const extra = shuffle(ITEMS.flatMap(i => sentence(i).ko.split(' ')).filter(w => !words.includes(w))).slice(0, 2)
  return { k: 'build', item, skill: 'W', target, tiles: shuffle([...words, ...extra]) }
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
/** Teach in twos and check at once, then use the words in all four skills. */
export function lessonPlan(l: Lesson, known: (id: string) => boolean = () => false): Ex[] {
  const out: Ex[] = []
  const its = l.items
  for (let i = 0; i < its.length; i += 2) {
    const two = its.slice(i, i + 2)
    two.forEach(it => { if (!known(it.id)) out.push({ k: 'teach', item: it }) })
    out.push(...shuffle(two.map((it, j) => pick(it, j % 2 ? 'read' : 'hear'))))
    if (i === 4 && l.grammar) {
      out.push({ k: 'grammar', lesson: l })
      l.grammar.examples.slice(0, 2).forEach((x, j) => out.push(building({ ...its[j], ex: x }, x)))
    }
    if (i === 2 && l.sound) out.push({ k: 'sound', lesson: l })
  }
  const mix = shuffle(its)
  const third = Math.ceil(its.length / 3)
  out.push(...shuffle([
    ...mix.slice(0, third).map(i => (i.ko.length <= 7 ? typing(i) : building(i))),
    ...mix.slice(third, third * 2).map(speaking),
    ...mix.slice(third * 2).map(i => pick(i, 'recall'))
  ]))
  out.push({ k: 'dialog', lesson: l, skill: 'L' })
  out.push(...mix.slice(0, 3).map(i => building(i)))
  return out
}
export const testPlan = (items: Item[], n = 10): Ex[] => shuffle(items).slice(0, n).map((it, i) => [pick(it, 'recall'), pick(it, 'hear'), building(it)][i % 3])
