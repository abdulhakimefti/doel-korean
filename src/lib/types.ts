export type Skill = 'L' | 'R' | 'S' | 'W'
export interface Tri { ko: string; bn: string; en: string }
export interface Item extends Tri { id: string; lesson: string; ex?: Tri }
export interface Line extends Tri { who: 'A' | 'B' }
export interface Choice { bn: string; en: string }
export interface Question { bn: string; en: string; options: Choice[] }
export interface Lesson {
  id: string; kind: 'main' | 'job'; n: number
  ko: string; bn: string; en: string; tag?: string
  items: Item[]
  grammar?: { pattern: string; bn: string; en: string; examples: Tri[] }
  sound?: { word: string; said: string; bn: string; en: string }
  dialog: Line[]
  question: Question
}
