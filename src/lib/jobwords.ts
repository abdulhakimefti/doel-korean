import { byId, ITEMS, JOBS } from '../content'
import { explain } from './parse'
import type { Item, Lesson } from './types'

/** Words so common that a job lesson need not stop for them. */
const SMALL = new Set('이 그 저 나 너 제 내 네 우리 것 거 이것 수 때 때문 하다 있다 없다 되다 이다 않다 아니다 주다 주세요 드리다 보다 싶다 같다 말다 안 못 못하다 더 좀 다 아 에 라힘 네 예 요 게 걸 건 이건 그건 데 지 적 제가 내가 한 두 세 하나 둘 셋 일 이 삼 사 오 칠 여섯 일곱 다섯 열 아니요 여보세요 안녕하세요 감사합니다 감사하다 삼 칠 마시오'.split(' '))
const taught = new Map<string, Item[]>()
for (const i of ITEMS) if (!i.ko.includes(' ')) taught.set(i.ko, [...(taught.get(i.ko) ?? []), i])
const memo = new Map<string, Item[]>(), made = new Map<string, Item>()

/** The words inside a job lesson's sentences, in the order they appear. A word taught anywhere else keeps its own record, so it is learned once. */
export function jobWords(l: Lesson): Item[] {
  if (l.kind !== 'job') return []
  const had = memo.get(l.id)
  if (had) return had
  const own = l.items.filter(i => !i.ko.includes(' ') && !/[.?!]/.test(i.ko)), seen = new Set(own.map(i => i.ko)), out: Item[] = []
  for (const i of l.items) for (const w of own.includes(i) ? [] : explain(i, l.id)) for (const [n, x] of w.parts.slice(0, 3).entries()) {
    if (x.kind !== 'word' || (n && x.ko === '이다') || /\d/.test(x.ko) || /^[\d ,]+$/.test(x.en)) continue
    // 확인하다 is only 확인 with "do" added, so the shorter word is taught.
    const noun = /^to (do|be|be done|become|make .*) \(/.test(x.en) ? x.ko.replace(/(하|되|시키)다$/, '') : x.ko
    const old = taught.get(x.ko)?.find(m => m.en === x.en) ?? (noun !== x.ko ? taught.get(noun)?.[0] : undefined), ko = old?.ko ?? x.ko
    if (SMALL.has(ko) || seen.has(ko)) continue
    seen.add(ko)
    const key = `${ko}|${x.en}`
    const item = old ?? made.get(key) ?? { id: `${l.id}~${ko}`, lesson: l.id, ko, bn: x.bn, en: x.en }
    if (!old) made.set(key, item)
    out.push({ ...item, ex: { ko: i.ko, bn: i.bn, en: i.en }, bare: true })
  }
  memo.set(l.id, out)
  return out
}
/** Words that only job lessons teach have a ~ in their id: the lesson where they first came up, then the word. */
export function jobWordById(id: string): Item | undefined {
  const l = id.includes('~') ? byId.get(id.split('~')[0]) : undefined
  if (!l) return
  for (const j of JOBS) { jobWords(j); if (j === l) break }
  return jobWords(l).find(i => i.id === id)
}
