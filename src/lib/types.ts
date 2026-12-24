export type Skill = 'L' | 'R' | 'S' | 'W'
export interface Tri { ko: string; bn: string; en: string }
/** `fam` lists words built from this one, such as 기억하다 from 기억. A * marks an adjective. */
export interface Item extends Tri { id: string; lesson: string; ex?: Tri; fam?: string[]; /** Ask only for the word itself, never for a sentence. */ bare?: boolean }
export interface Line extends Tri { who: 'A' | 'B' }
export interface Choice { bn: string; en: string }
export interface Question { bn: string; en: string; options: Choice[] }
export interface Lesson {
  id: string; kind: 'main' | 'job'; n: number
  /** The main lesson this one opens with. For a main lesson it is its own number. */
  at: number
  ko: string; bn: string; en: string; tag?: string
  items: Item[]
  grammar?: { pattern: string; bn: string; en: string; examples: Tri[] }
  sound?: { word: string; said: string; bn: string; en: string }
  dialog: Line[]
  question: Question
}
