import { useSyncExternalStore } from 'react'
import type { Skill } from './types'
import { STYLES, tidy, tidyMem, tidyOwn, WAY, type Mem, type Own, type Way } from './way'

export interface CardLite { due: number; s: number; d: number; reps: number; lapses: number; state: number; last: number }
export interface ItemState { sk: Partial<Record<Skill, CardLite>>; miss: number; shaky?: boolean; known?: boolean }
export interface Custom { id: string; ko: string; bn: string; at: number }
export interface Shift { id: string; date: string; hours: number }
/** A mock test in progress, saved so that closing the app does not lose it. */
export interface Sitting { id: string; part: 'L' | 'R'; i: number; a: Record<string, number>; left: number }
export interface State {
  v: 1; name: string; avatar: number; lang: 'bn' | 'en'; sound: boolean; rate: number; goal: number
  xp: Record<string, number>
  done: Record<string, { score: number; at: number }>
  items: Record<string, ItemState>
  skill: Record<Skill, [right: number, total: number]>
  missions: Record<string, string[]>
  custom: Custom[]; shifts: Shift[]; limit: number; checks: Record<string, boolean>
  sim: { best: number; served: number }
  board: { joined: boolean; key: string }
  /** What the learner wants inside lessons, and which helps are shown under a text. */
  opt: Record<'write' | 'speak' | 'trace' | 'said' | 'mean' | 'tran', boolean>
  way: Way
  /** Revisions the learner made. */
  own: Own[]
  /** Memory tests, by lesson. */
  mem: Record<string, Mem>
  /** Free practice: the day each piece last earned XP, sentences being memorised, and job lessons whose words are confirmed. */
  prac: { got: Record<string, string>; memo: Record<string, [step: number, due: number]>; words: Record<string, number>; /** Revision stops passed, and lessons gone over completely in a revision of one's own. */ rev: Record<string, number> }
  topik: { papers: Record<string, { L: number; R: number; at: number; a?: Record<string, number>; text?: boolean }>; now?: Sitting; types: Record<string, [right: number, total: number]>; drafts: Record<string, string> }
}
const KEY = 'doel-korean-v1'
export const fresh = (): State => ({
  v: 1, name: '', avatar: 0, lang: 'bn', sound: true, rate: 0.9, goal: 100, xp: {}, done: {}, items: {},
  skill: { L: [0, 0], R: [0, 0], S: [0, 0], W: [0, 0] }, missions: {}, custom: [], shifts: [], limit: 10, checks: {},
  sim: { best: 0, served: 0 }, board: { joined: false, key: '' }, opt: { write: true, speak: true, trace: false, said: true, mean: true, tran: true }, way: { ...WAY }, own: [], mem: {},
  prac: { got: {}, memo: {}, words: {}, rev: {} }, topik: { papers: {}, types: {}, drafts: {} }
})
/** Cards are stored as short number lists, so thousands of words fit in the browser. Older saves with full objects still open. */
type Packed = [flags: number, miss: number, ...cards: (number[] | 0)[]]
const SK: Skill[] = ['L', 'R', 'S', 'W'], MIN = 60_000, r2 = (n: number) => Math.round(n * 100) / 100
export const pack = (items: State['items']): Record<string, Packed> => Object.fromEntries(Object.entries(items).map(([id, i]) => {
  const p: Packed = [(i.known ? 1 : 0) + (i.shaky ? 2 : 0), i.miss, ...SK.map(k => { const c = i.sk[k]; return c ? [Math.round(c.due / MIN), r2(c.s), r2(c.d), c.reps, c.lapses, c.state, Math.round(c.last / MIN)] : 0 as const })]
  while (p.length > 2 && p[p.length - 1] === 0) p.pop()
  return [id, p]
}))
export const unpack = (items: Record<string, Packed | ItemState>): State['items'] => Object.fromEntries(Object.entries(items).map(([id, p]) => {
  if (!Array.isArray(p)) return [id, p]
  const [flags, miss, ...cards] = p, sk: ItemState['sk'] = {}
  cards.forEach((c, n) => { if (c) sk[SK[n]] = { due: c[0] * MIN, s: c[1], d: c[2], reps: c[3], lapses: c[4], state: c[5], last: c[6] * MIN } })
  return [id, { sk, miss, ...(flags & 1 ? { known: true } : {}), ...(flags & 2 ? { shaky: true } : {}) }]
}))
export const parse = (raw: string): State => {
  // "More repetition" was a single switch once. Someone who had turned it off keeps short lessons.
  const s = JSON.parse(raw), f = fresh(), { more, ...opt } = s.opt ?? {}, way = tidy(s.way ?? (more === false ? { ...WAY, ...STYLES.light } : WAY))
  return { ...f, ...s, opt: { ...f.opt, ...opt }, way, own: tidyOwn(s.own), mem: tidyMem(s.mem), prac: { ...f.prac, ...s.prac }, items: unpack(s.items ?? {}) }
}
export const serialize = (s: Partial<State>) => JSON.stringify({ ...s, items: pack(s.items ?? {}) })
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return parse(raw) } catch { /* start fresh when storage is blocked */ }
  return fresh()
}
let state = load()
const subs = new Set<() => void>()
export const get = () => state
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  // One answer changes the state several times. Save them together, and at once when the page is left.
  saving ??= setTimeout(flush, 250)
  subs.forEach(f => f())
}
let saving: ReturnType<typeof setTimeout> | undefined
export function flush() {
  if (saving === undefined) return
  clearTimeout(saving); saving = undefined
  try { localStorage.setItem(KEY, serialize(state)) } catch { /* keep going in memory */ }
}
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush() }) }
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, get)
export function replaceAll(json: string) {
  const s = JSON.parse(json)
  if (s?.v !== 1 || typeof s.items !== 'object' || typeof s.done !== 'object') throw new Error('not a Doel backup')
  set(parse(json)); flush()
}

export const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
const DAY = 86_400_000
export const addXp = (n: number) => set(s => ({ xp: { ...s.xp, [dayKey()]: (s.xp[dayKey()] ?? 0) + Math.round(n) } }))
export const totalXp = (s: State) => Object.values(s.xp).reduce((a, b) => a + b, 0)
export function streak(s: State, now = Date.now()): number {
  let n = 0, t = now
  if (!s.xp[dayKey(t)]) t -= DAY
  while (s.xp[dayKey(t)]) { n++; t -= DAY }
  return n
}
/** Monday of the week, as a local date key. */
export const weekStart = (now = Date.now()) => dayKey(now - ((new Date(now).getDay() + 6) % 7) * DAY)
export const weekXp = (s: State, now = Date.now()) => { const from = weekStart(now); return Object.entries(s.xp).filter(([k]) => k >= from).reduce((a, [, v]) => a + v, 0) }
export const recordSkill = (k: Skill, ok: boolean) => set(s => ({ skill: { ...s.skill, [k]: [s.skill[k][0] + (ok ? 1 : 0), s.skill[k][1] + 1] } }))
/** XP for free practice, once a day for each piece. */
export function earn(key: string, n: number): number {
  if (get().prac.got[key] === dayKey()) return 0
  set(s => ({ prac: { ...s.prac, got: { ...s.prac.got, [key]: dayKey() } } })); addXp(n)
  return n
}
export const setWay = (p: Partial<Way>) => set(s => ({ way: { ...s.way, ...p } }))
export const flipOpt = (k: keyof State['opt']) => set(s => ({ opt: { ...s.opt, [k]: !s.opt[k] } }))
