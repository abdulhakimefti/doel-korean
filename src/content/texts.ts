import r1 from './texts/read1.txt?raw'
import r2 from './texts/read2.txt?raw'
import r3 from './texts/read3.txt?raw'
import r4 from './texts/read4.txt?raw'
import l1 from './texts/listen1.txt?raw'
import l2 from './texts/listen2.txt?raw'
import d1 from './texts/talk1.txt?raw'
import d2 from './texts/talk2.txt?raw'
import say from './texts/say.txt?raw'
import { levelOf } from '.'
import type { Line, Question } from '../lib/types'
import { learn, type Fix } from '../lib/parse'

/** A reading text (R), a listening piece (L), a long talk (D) or a question with a model answer (S). `at` is the lesson it fits. */
export interface Text { id: string; kind: 'R' | 'L' | 'D' | 'S'; at: number; level: number; ko: string; bn: string; en: string; solo: boolean; lines: Line[]; questions: Question[]; fix: Fix; words: number }
function parse(raw: string): Text[] {
  const out: Text[] = []; let t: Text | undefined
  for (const l of raw.split(/\r?\n/)) {
    if (!l) continue
    const f = l.split('|')
    if (l[0] === '=') { const at = Number(f[1]); t = { id: f[0].slice(1), kind: f[0][1] as 'R', at, level: levelOf(at), ko: f[2], bn: f[3], en: f[4], solo: true, lines: [], questions: [], fix: { word: {}, form: {} }, words: 0 }; out.push(t); continue }
    if (!t) throw new Error('line before a title')
    const want = { t: [4], d: [5], q: [6], f: [4], F: [3] }[f[0]]
    if (!want?.includes(f.length)) throw new Error(`${t.id}: bad line ${l}`)
    if (f[0] === 't') t.lines.push({ who: 'A', ko: f[1], bn: f[2], en: f[3] })
    if (f[0] === 'd') { t.lines.push({ who: f[1] as 'A', ko: f[2], bn: f[3], en: f[4] }); t.solo = false }
    if (f[0] === 'q') t.questions.push({ bn: f[1], en: f[2], options: f.slice(3).map(s => { const i = s.lastIndexOf(' / '); return { bn: s.slice(0, i), en: s.slice(i + 3) } }) })
    if (f[0] === 'f') { t.fix.word![f[1]] = { bn: f[2], en: f[3] }; learn(f[1], f[2], f[3]) }
    if (f[0] === 'F') t.fix.form![f[1]] = f[2]
  }
  out.forEach(x => { x.words = x.lines.reduce((n, l) => n + l.ko.split(' ').length, 0) })
  return out
}
export const READ = parse([r1, r2, r3, r4].join('\n'))
export const HEAR = parse([l1, l2].join('\n'))
export const TALKS = parse([d1, d2].join('\n'))
export const ASK = parse(say)
export const TEXTS = [...READ, ...HEAR, ...TALKS, ...ASK]
export const textById = new Map(TEXTS.map(t => [t.id, t]))
