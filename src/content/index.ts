import m1 from './main1.txt?raw'
import m2 from './main2.txt?raw'
import m3 from './main3.txt?raw'
import j1 from './jobs1.txt?raw'
import j2 from './jobs2.txt?raw'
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
        id: kind === 'main' ? `M${f[0].slice(1)}` : f[0].slice(1), kind, n: startAt + out.length,
        ko: f[1], bn: f[2], en: f[3], tag: f[4], items: [], dialog: [],
        question: { bn: '', en: '', options: [] }
      }
      out.push(cur)
      continue
    }
    if (!cur) throw new Error(`line ${ln + 1}: content before a lesson`)
    const id = `${cur.id}.${cur.items.length + 1}`
    const want = { w: 7, p: 4, g: 4, x: 4, s: 5, d: 5, q: 6 }[f[0]]
    if (want !== f.length) throw new Error(`${cur.id} line ${ln + 1}: "${f[0]}" needs ${want} fields, has ${f.length}: ${line}`)
    if (f[0] === 'w') cur.items.push({ id, lesson: cur.id, ko: f[1], bn: f[2], en: f[3], ex: { ko: f[4], bn: f[5], en: f[6] } })
    if (f[0] === 'p') cur.items.push({ id, lesson: cur.id, ko: f[1], bn: f[2], en: f[3] })
    if (f[0] === 'g') cur.grammar = { pattern: f[1], bn: f[2], en: f[3], examples: [] }
    if (f[0] === 'x') cur.grammar!.examples.push({ ko: f[1], bn: f[2], en: f[3] })
    if (f[0] === 's') cur.sound = { word: f[1], said: f[2], bn: f[3], en: f[4] }
    if (f[0] === 'd') cur.dialog.push({ who: f[1] as 'A' | 'B', ko: f[2], bn: f[3], en: f[4] })
    if (f[0] === 'q') cur.question = { bn: f[1], en: f[2], options: f.slice(3).map(choice) }
  }
  return out
}

export const MAIN: Lesson[] = [...parse(m1, 'main', 1), ...parse(m2, 'main', 11), ...parse(m3, 'main', 21)]
export const JOBS: Lesson[] = [...parse(j1, 'job', 1), ...parse(j2, 'job', 16)]
export const LESSONS: Lesson[] = [...MAIN, ...JOBS]
export const byId = new Map(LESSONS.map(l => [l.id, l]))
export const ITEMS: Item[] = LESSONS.flatMap(l => l.items)
export const itemById = new Map(ITEMS.map(i => [i.id, i]))

export const UNITS = [
  { ko: '첫걸음', bn: 'প্রথম পা', en: 'First steps', tone: 'wine', from: 1, to: 10 },
  { ko: '하루', bn: 'প্রতিদিনের জীবন', en: 'Everyday life', tone: 'cobalt', from: 11, to: 20 },
  { ko: '나의 계획', bn: 'আমার লক্ষ্য', en: 'My plans', tone: 'forest', from: 21, to: 30 }
] as const

export const JOB_TAGS: Record<string, Choice> = {
  find: { bn: 'চাকরি খোঁজা', en: 'Finding a job' }, money: { bn: 'চুক্তি ও বেতন', en: 'Contract and pay' },
  shift: { bn: 'শিফট ও ছুটি', en: 'Shifts and days off' }, people: { bn: 'মানুষের সাথে কথা', en: 'People at work' },
  orders: { bn: 'বসের নির্দেশ', en: 'Orders from the boss' }, safety: { bn: 'নিরাপত্তা ও পরিচ্ছন্নতা', en: 'Safety and hygiene' },
  hall: { bn: 'রেস্টুরেন্ট হল', en: 'Restaurant hall' }, kitchen: { bn: 'রান্নাঘর', en: 'Kitchen' }
}
