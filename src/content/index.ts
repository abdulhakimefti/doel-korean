import m1 from './main1.txt?raw'
import m2 from './main2.txt?raw'
import m3 from './main3.txt?raw'
import j1 from './jobs1.txt?raw'
import j2 from './jobs2.txt?raw'
import j3 from './jobs3.txt?raw'
import j4 from './jobs4.txt?raw'
import c1 from './course1.txt?raw'
import c2 from './course2.txt?raw'
import c3 from './course3.txt?raw'
import c4 from './course4.txt?raw'
import type { Choice, Item, Lesson } from '../lib/types'

const choice = (s: string): Choice => {
  const i = s.lastIndexOf(' / ')
  return i < 0 ? { bn: s, en: s } : { bn: s.slice(0, i), en: s.slice(i + 3) }
}

/** One record per line, fields split by "|". See README for the format. */
export function parse(raw: string, kind: 'main' | 'job', startAt: number): Lesson[] {
  const out: Lesson[] = []
  let cur: Lesson | undefined
  for (const [ln, line] of raw.split(/\r?\n/).entries()) {
    if (!line.trim()) continue
    const f = line.split('|')
    if (line.startsWith('=')) {
      cur = {
        id: kind === 'main' ? `M${f[0].slice(1)}` : f[0].slice(1), kind, n: startAt + out.length, at: startAt + out.length,
        ko: f[1], bn: f[2], en: f[3], tag: f[4], items: [], dialog: [],
        question: { bn: '', en: '', options: [] }
      }
      out.push(cur)
      continue
    }
    if (!cur) throw new Error(`line ${ln + 1}: content before a lesson`)
    const id = `${cur.id}.${cur.items.length + 1}`
    const want = { w: 7, p: 4, g: 4, x: 4, s: 5, d: 5, q: 6, v: 6 }[f[0]]
    // A word carries its own sentence in three fields, or points at one of the lesson's lines in one.
    if (want !== f.length && !(f[0] === 'v' && f.length === 8)) throw new Error(`${cur.id} line ${ln + 1}: "${f[0]}" needs ${want} fields, has ${f.length}: ${line}`)
    if (f[0] === 'w') cur.items.push({ id, lesson: cur.id, ko: f[1], bn: f[2], en: f[3], ex: { ko: f[4], bn: f[5], en: f[6] } })
    if (f[0] === 'v') cur.items.push({ id, lesson: cur.id, ko: f[1], bn: f[2], en: f[3], fam: f[4] ? f[4].split(' ') : undefined, ex: f[5] ? { ko: f[5], bn: f[6] ?? '', en: f[7] ?? '' } : undefined })
    if (f[0] === 'p') cur.items.push({ id, lesson: cur.id, ko: f[1], bn: f[2], en: f[3] })
    if (f[0] === 'g') cur.grammar = { pattern: f[1], bn: f[2], en: f[3], examples: [] }
    if (f[0] === 'x') cur.grammar!.examples.push({ ko: f[1], bn: f[2], en: f[3] })
    if (f[0] === 's') cur.sound = { word: f[1], said: f[2], bn: f[3], en: f[4] }
    if (f[0] === 'd') cur.dialog.push({ who: f[1] as 'A' | 'B', ko: f[2], bn: f[3], en: f[4] })
    if (f[0] === 'q') cur.question = { bn: f[1], en: f[2], options: f.slice(3).map(choice) }
  }
  // A word can point at one of its lesson's own sentences (d2 or x1) instead of repeating it.
  for (const l of out) for (const i of l.items) if (i.ex && /^[dx]\d$/.test(i.ex.ko)) {
    const { ko, bn, en } = (i.ex.ko[0] === 'd' ? l.dialog : l.grammar!.examples)[Number(i.ex.ko[1]) - 1]
    i.ex = { ko, bn, en }
  }
  return out
}

export const MAIN: Lesson[] = [...parse(m1, 'main', 1), ...parse(m2, 'main', 11), ...parse(m3, 'main', 21),
  ...parse(c1, 'main', 31), ...parse(c2, 'main', 74), ...parse(c3, 'main', 143), ...parse(c4, 'main', 251)]
export const JOBS: Lesson[] = [...parse(j1, 'job', 1), ...parse(j2, 'job', 16), ...parse(j3, 'job', 36)]
// Factory work needs a higher TOPIK level on a student visa, so it sits next to level 4 lessons.
JOBS.push(...parse(j4, 'job', JOBS.length + 1).map((l, i) => ({ ...l, at: 300 + i * 8 })))
export const LESSONS: Lesson[] = [...MAIN, ...JOBS]
export const byId = new Map(LESSONS.map(l => [l.id, l]))
export const ITEMS: Item[] = LESSONS.flatMap(l => l.items)
export const itemById = new Map(ITEMS.map(i => [i.id, i]))

/** Which level a main lesson belongs to, and the last lesson of each level in the finished course. */
export const LEVEL_ENDS = [73, 142, 250, 370]
export const levelOf = (n: number) => 1 + LEVEL_ENDS.findIndex(e => n <= e)
export interface Unit { ko: string; bn: string; en: string; tone: string; from: number; to: number; level: number }
const TONES = ['wine', 'cobalt', 'forest', 'plum']
const bnNum = (n: number) => n.toLocaleString('bn-BD')
export const UNITS: Unit[] = [
  { ko: '첫걸음', bn: 'প্রথম পা', en: 'First steps', tone: 'wine', from: 1, to: 10, level: 1 },
  { ko: '하루', bn: 'প্রতিদিনের জীবন', en: 'Everyday life', tone: 'cobalt', from: 11, to: 20, level: 1 },
  { ko: '나의 계획', bn: 'আমার লক্ষ্য', en: 'My plans', tone: 'forest', from: 21, to: 30, level: 1 }
]
for (const [k, end] of LEVEL_ENDS.entries()) {
  const last = Math.min(end, MAIN.length)
  for (let from = k ? LEVEL_ENDS[k - 1] + 1 : 31, part = k ? 1 : 4; from <= last; from += 10, part++) {
    const next = from + 9, to = last - next < 4 ? last : next
    UNITS.push({ ko: `${k + 1}단계 ${part}호선`, bn: `লেভেল ${bnNum(k + 1)}, লাইন ${bnNum(part)}`, en: `Level ${k + 1}, line ${part}`, tone: TONES[(part + k) % 4], from, to, level: k + 1 })
    if (to === last) break
  }
}
export const unitOf = (n: number) => UNITS.find(u => n >= u.from && n <= u.to)!

export const JOB_TAGS: Record<string, Choice> = {
  find: { bn: 'চাকরি খোঁজা', en: 'Finding a job' }, money: { bn: 'চুক্তি ও বেতন', en: 'Contract and pay' },
  shift: { bn: 'শিফট ও ছুটি', en: 'Shifts and days off' }, people: { bn: 'মানুষের সাথে কথা', en: 'People at work' },
  orders: { bn: 'বসের নির্দেশ', en: 'Orders from the boss' }, safety: { bn: 'নিরাপত্তা ও পরিচ্ছন্নতা', en: 'Safety and hygiene' },
  hall: { bn: 'রেস্টুরেন্ট হল', en: 'Restaurant hall' }, kitchen: { bn: 'রান্নাঘর', en: 'Kitchen' },
  cafe: { bn: 'ক্যাফে', en: 'Cafe' }, store: { bn: 'কনভিনিয়েন্স স্টোর', en: 'Convenience store' }, hotel: { bn: 'হোটেল', en: 'Hotel' },
  clean: { bn: 'পরিষ্কারের কাজ', en: 'Cleaning' }, factory: { bn: 'কারখানা (TOPIK ৪-এর পরে)', en: 'Factory (after TOPIK 4)' }
}
