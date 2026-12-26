import type { Skill } from './types'

/** How this learner wants to study. Every number the lesson and revision builders use is here. */
export interface Way {
  /** How often a lesson asks each new word, how often it is played when taught, and after a right answer. */
  asks: number; hear: number; after: number
  /** New words shown before the first question. */
  group: number
  focus: 'all' | Skill
  echo: boolean; gram: boolean; talk: boolean; sents: number
  /** Old words mixed into a new lesson, and how many lessons back they come from. */
  old: number; back: number
  /** A revision stop after this many lessons. 0 is never. */
  every: number
  /** Due words that hold back new lessons (0 never), and words in one review. */
  gate: number; batch: number
  /** Lives in a lesson (0: mistakes cost nothing) and the percentage it needs. */
  lives: number; pass: number
  path: 'both' | 'main'
  /** The repeat player: plays of each word, and seconds of silence to say it along. */
  loop: number; pause: number
}
export const WAY: Way = { asks: 5, hear: 3, after: 1, group: 2, focus: 'all', echo: true, gram: true, talk: true, sents: 5, old: 12, back: 3, every: 3, gate: 60, batch: 30, lives: 5, pass: 80, path: 'both', loop: 3, pause: 1 }
/** What each setting may be. Anything else in a saved file falls back to the default. */
export const CHOICES = {
  asks: [2, 3, 4, 5, 6, 7, 8, 10, 12], hear: [1, 2, 3, 5, 7], after: [0, 1, 2, 3], group: [1, 2, 3, 4, 5], focus: ['all', 'L', 'R', 'S', 'W'], sents: [0, 3, 5, 8],
  old: [0, 6, 12, 18, 24], back: [1, 3, 5, 10], every: [0, 1, 2, 3, 5, 10], gate: [30, 60, 120, 0], batch: [10, 20, 30, 50], lives: [3, 5, 8, 0], pass: [70, 80, 90], path: ['both', 'main'], loop: [1, 2, 3, 5, 10], pause: [0.5, 1, 2, 3]
} as const
export function tidy(w: unknown): Way {
  const out: Record<string, unknown> = { ...WAY }, from = (w && typeof w === 'object' ? w : {}) as Record<string, unknown>
  for (const k of Object.keys(WAY)) { const v = from[k], ok = (CHOICES as Record<string, readonly unknown[]>)[k]; if (ok ? ok.includes(v) : typeof v === 'boolean') out[k] = v }
  return out as unknown as Way
}
/** Ready-made ways. They change only how lessons repeat, never lives, goals or speed. */
export type Style = 'light' | 'normal' | 'deep' | 'ear'
const { asks, hear, after, group, focus, echo, sents, old, back, every, loop } = WAY, base = { asks, hear, after, group, focus, echo, sents, old, back, every, loop }
export const STYLES: Record<Style, Partial<Way>> = {
  light: { ...base, asks: 2, hear: 1, echo: false, sents: 3, old: 6, every: 5 },
  normal: base,
  deep: { ...base, asks: 8, hear: 5, after: 2, sents: 8, old: 18, back: 5, every: 2, loop: 5 },
  ear: { ...base, asks: 7, hear: 7, after: 3, focus: 'L', loop: 5 }
}
export const styleOf = (w: Way): Style | undefined => (Object.keys(STYLES) as Style[]).find(k => Object.entries(STYLES[k]).every(([f, v]) => w[f as keyof Way] === v))

/** A revision the learner put together: from one lesson to another, done in sittings. */
export interface Own {
  id: string; name: string; line: 'both' | 'main' | 'job'; from: string; to: string; off: string[]
  which: 'all' | 'weak' | 'due'; order: 'weak' | 'order' | 'mix'
  size: number; times: number; ask: Skill[]; sents: number; talk: boolean; gram: boolean; echo: boolean
  /** Words already gone over in this round, and rounds finished. */
  seen: string[]; rounds: number; at: number
}
export const OWN = { size: [10, 20, 30, 50], times: [1, 2, 3, 4, 5, 6, 8], sents: [0, 3, 6, 10], which: ['all', 'weak', 'due'], order: ['weak', 'order', 'mix'], line: ['both', 'main', 'job'] } as const
export function tidyOwn(list: unknown): Own[] {
  const text = (x: unknown): x is string => typeof x === 'string', texts = (x: unknown) => (Array.isArray(x) ? x.filter(text) : []), one = <T,>(all: readonly T[], x: unknown, d: T) => (all.includes(x as T) ? (x as T) : d), count = (x: unknown) => (typeof x === 'number' && x >= 0 ? x : 0)
  return (Array.isArray(list) ? list : []).filter(o => o && text(o.id) && text(o.from) && text(o.to)).map(o => {
    const ask = (['L', 'R', 'W', 'S'] as const).filter(k => texts(o.ask).includes(k))
    return { id: o.id, name: text(o.name) ? o.name : '', line: one(OWN.line, o.line, 'both'), from: o.from, to: o.to, off: texts(o.off), which: one(OWN.which, o.which, 'all'), order: one(OWN.order, o.order, 'weak'), size: one<number>(OWN.size, o.size, 20), times: one<number>(OWN.times, o.times, 2), ask: ask.length ? ask : ['L', 'W'],
      sents: one<number>(OWN.sents, o.sents, 3), talk: o.talk !== false, gram: !!o.gram, echo: o.echo !== false, seen: texts(o.seen), rounds: count(o.rounds), at: count(o.at) }
  })
}
