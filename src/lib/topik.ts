import { PAPERS_T, PRACTICE, type QType, type TopikQ } from '../content/topik'
import type { State } from './store'

/** Minutes for each part. Our papers have half as many questions as the paper exam, so listening and reading get half the time. */
export const MINUTES = { L: 30, R: 35, W: 50 }
export const LEVEL_3 = 120, LEVEL_4 = 150
export type Answers = Record<string, number>
export const marks = (qs: TopikQ[], a: Answers) => qs.filter(q => a[q.id] === q.right).length
/**
 * Our questions sit in the easier half of the real paper (levels 3 and 4). The other half is for levels 5 and 6.
 * The estimate gives the same share for the easier half and only lucky guesses, one in four, for the harder half.
 */
export const estimate = (right: number, of: number) => Math.round(50 * right / of + 12.5)
/** What the writing part must add to reach a level. Undefined when even full marks would not be enough. */
export const needWriting = (sum: number, level: number) => { const n = Math.max(0, level - sum); return n > 100 ? undefined : n }
/** Practice uses its own questions first, then those of papers already sat, so a mock paper is never spoiled. */
export const poolFor = (type: QType, s: State): TopikQ[] => [...PRACTICE, ...PAPERS_T.filter(p => s.topik.papers[p.id]).flatMap(p => p.qs)].filter(q => q.type === type)
/** Characters are counted with spaces, the way the answer sheet counts them. Line breaks do not count. */
export const letters = (t: string) => [...t.replace(/\r?\n/g, '')].length
export const plain = (t: string) => t.normalize('NFC').replace(/[\s.,!?~'"“”‘’()]/g, '')
export const fits = (typed: string, answers: string[]) => answers.some(a => plain(a) === plain(typed))
