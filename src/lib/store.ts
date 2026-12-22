import { useSyncExternalStore } from 'react'
import type { Skill } from './types'

export interface CardLite { due: number; s: number; d: number; reps: number; lapses: number; state: number; last: number }
export interface ItemState { sk: Partial<Record<Skill, CardLite>>; miss: number; shaky?: boolean; known?: boolean }
export interface Custom { id: string; ko: string; bn: string; at: number }
export interface Shift { id: string; date: string; hours: number }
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
}
const KEY = 'doel-korean-v1'
export const fresh = (): State => ({
  v: 1, name: '', avatar: 0, lang: 'bn', sound: true, rate: 0.9, goal: 100, xp: {}, done: {}, items: {},
  skill: { L: [0, 0], R: [0, 0], S: [0, 0], W: [0, 0] }, missions: {}, custom: [], shifts: [], limit: 10, checks: {},
  sim: { best: 0, served: 0 }, board: { joined: false, key: '' }
})
function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return { ...fresh(), ...JSON.parse(raw) } } catch { /* start fresh when storage is blocked */ }
  return fresh()
}
let state = load()
const subs = new Set<() => void>()
export const get = () => state
export function set(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* keep going in memory */ }
  subs.forEach(f => f())
}
export const useStore = () => useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, get)
export function replaceAll(json: string) {
  const s = JSON.parse(json)
  if (s?.v !== 1 || typeof s.items !== 'object' || typeof s.done !== 'object') throw new Error('not a Doel backup')
  set({ ...fresh(), ...s })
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
