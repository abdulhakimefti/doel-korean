import { JOBS, LESSONS, MAIN } from '../content'
import type { State } from './store'
import type { Lesson } from './types'

/** Reviews pile up faster than they fade, so new lessons wait once this many are due. The learner sets the number. */
export const gated = (due: number, s: State) => s.way.gate > 0 && due >= s.way.gate
export function isOpen(l: Lesson, s: State): boolean {
  if (s.done[l.id]) return true
  if (l.kind === 'main') return l.n === 1 || !!s.done[MAIN[l.n - 2].id]
  const main = MAIN[Math.min(l.at, MAIN.length) - 1]
  return !!s.done[main.id] && (l.n === 1 || !!s.done[JOBS[l.n - 2].id])
}
/** Main and job lessons take turns, unless the learner wants the main line only. */
export const nextLesson = (s: State): Lesson | undefined =>
  (s.way.path === 'main' ? undefined : JOBS.find(l => !s.done[l.id] && isOpen(l, s))) ?? MAIN.find(l => !s.done[l.id] && isOpen(l, s))
export const countDone = (s: State, ids: string[]) => ids.filter(i => s.done[i]).length
export const allDone = (s: State) => LESSONS.every(l => s.done[l.id])

export interface Ability { ko: string; bn: string; en: string; needs: string[]; mission?: string; group: 'talk' | 'job' }
const M = (a: number, b = a) => Array.from({ length: b - a + 1 }, (_, i) => `M${a + i}`)
const J = (p: 'J' | 'R' | 'C' | 'S' | 'H' | 'L' | 'F', a: number, b = a) => Array.from({ length: b - a + 1 }, (_, i) => `${p}${a + i}`)
export const ABILITIES: Ability[] = [
  { group: 'talk', ko: '자기소개', bn: 'নিজের পরিচয় দেওয়া', en: 'Introduce yourself', needs: [...M(1, 4)], mission: 'intro' },
  { group: 'talk', ko: '다시 말해 주세요', bn: 'না বুঝলে আবার বলতে বলা', en: 'Ask people to repeat', needs: M(3) },
  { group: 'talk', ko: '카페에서 주문', bn: 'ক্যাফেতে অর্ডার দেওয়া', en: 'Order at a cafe', needs: [...M(5, 7), ...M(11, 13)], mission: 'cafe' },
  { group: 'talk', ko: '길 묻기', bn: 'পথ জিজ্ঞেস করা', en: 'Ask the way', needs: [...M(9), ...M(16, 18)], mission: 'way' },
  { group: 'job', ko: '아르바이트 전화', bn: 'কাজের জন্য ফোন করা', en: 'Call about a job', needs: [...M(1, 10), ...J('J', 1, 3)], mission: 'call' },
  { group: 'job', ko: '면접', bn: 'ইন্টারভিউ দেওয়া', en: 'Do an interview', needs: [...M(1, 15), ...J('J', 4, 5)], mission: 'interview' },
  { group: 'job', ko: '몸이 아플 때', bn: 'অসুস্থ হলে বসকে জানানো', en: 'Call in sick', needs: [...M(24), ...J('J', 13)], mission: 'sick' },
  { group: 'job', ko: '주문 받기', bn: 'অর্ডার নেওয়া', en: 'Take an order', needs: [...M(6, 7), ...M(11, 12), ...J('R', 1, 5)], mission: 'order' },
  { group: 'job', ko: '계산하기', bn: 'বিল নেওয়া', en: 'Take payment', needs: [...M(6), ...M(13), ...J('R', 7)], mission: 'pay' },
  { group: 'job', ko: '불만 해결', bn: 'কাস্টমারের অভিযোগ সামলানো', en: 'Handle a complaint', needs: J('R', 6, 10), mission: 'complaint' },
  { group: 'job', ko: '카페 일', bn: 'ক্যাফেতে কাজ', en: 'Work in a cafe', needs: J('C', 1, 6), mission: 'cafework' },
  { group: 'job', ko: '편의점 일', bn: 'স্টোরে কাজ', en: 'Work in a store', needs: J('S', 1, 7), mission: 'storework' },
  { group: 'job', ko: '호텔 일', bn: 'হোটেলে কাজ', en: 'Work in a hotel', needs: J('H', 1, 5), mission: 'hotelwork' },
  { group: 'job', ko: '청소 일', bn: 'পরিষ্কারের কাজ', en: 'Cleaning work', needs: J('L', 1, 4), mission: 'cleanwork' },
  { group: 'job', ko: '공장 일', bn: 'কারখানার কাজ', en: 'Factory work', needs: J('F', 1, 8), mission: 'factorywork' }
]
export interface JobReady { id: string; ko: string; bn: string; en: string; needs: string[]; missions: string[] }
export const READY: JobReady[] = [
  { id: 'kitchen', ko: '주방 보조', bn: 'রান্নাঘরের সহকারী', en: 'Kitchen helper', needs: [...M(1, 10), ...M(20), ...J('J', 9, 13), ...J('R', 11, 20)], missions: ['call', 'interview', 'sick'] },
  { id: 'hall', ko: '홀 서빙', bn: 'হল সার্ভার', en: 'Restaurant server', needs: [...M(1, 15), ...J('J', 1, 15), ...J('R', 1, 10)], missions: ['call', 'interview', 'order', 'pay', 'complaint'] },
  { id: 'cafe', ko: '카페', bn: 'ক্যাফে', en: 'Cafe', needs: [...M(1, 15), ...J('J', 1, 9), ...J('C', 1, 6)], missions: ['call', 'interview', 'cafework'] },
  { id: 'store', ko: '편의점', bn: 'কনভিনিয়েন্স স্টোর', en: 'Convenience store', needs: [...M(1, 15), ...J('J', 1, 9), ...J('S', 1, 7)], missions: ['call', 'interview', 'storework'] },
  { id: 'hotel', ko: '호텔', bn: 'হোটেল', en: 'Hotel', needs: [...M(1, 20), ...J('J', 1, 9), ...J('H', 1, 5)], missions: ['call', 'interview', 'hotelwork'] },
  { id: 'clean', ko: '청소', bn: 'পরিষ্কারের কাজ', en: 'Cleaning', needs: [...M(1, 10), ...J('J', 1, 9), ...J('L', 1, 4)], missions: ['call', 'interview', 'cleanwork'] },
  { id: 'factory', ko: '공장', bn: 'কারখানা (TOPIK ৪-এর পরে)', en: 'Factory (after TOPIK 4)', needs: [...M(1, 20), ...J('J', 1, 9), ...J('F', 1, 8)], missions: ['interview', 'sick', 'factorywork'] }
]
/** Lessons count for 70%, passed talks for 30%. */
export function readiness(r: JobReady, s: State): number {
  const passed = r.missions.filter(m => (s.missions[m]?.length ?? 0) >= 2).length
  return Math.round(70 * countDone(s, r.needs) / r.needs.length + 30 * passed / r.missions.length)
}
