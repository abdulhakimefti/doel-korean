const L = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ']
const V = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ']
const T = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ']
type Syl = [string, string, string]

export const isSyl = (c: string) => c >= '가' && c <= '힣'
export function split(c: string): Syl {
  const n = c.charCodeAt(0) - 0xac00
  return [L[Math.floor(n / 588)], V[Math.floor((n % 588) / 28)], T[n % 28]]
}
export const join = ([l, v, t]: Syl) => String.fromCharCode(0xac00 + L.indexOf(l) * 588 + V.indexOf(v) * 28 + T.indexOf(t))

const PAIRS: Record<string, [string, string]> = {
  ㄳ: ['ㄱ', 'ㅅ'], ㄵ: ['ㄴ', 'ㅈ'], ㄶ: ['ㄴ', 'ㅎ'], ㄺ: ['ㄹ', 'ㄱ'], ㄻ: ['ㄹ', 'ㅁ'], ㄼ: ['ㄹ', 'ㅂ'], ㄽ: ['ㄹ', 'ㅅ'],
  ㄾ: ['ㄹ', 'ㅌ'], ㄿ: ['ㄹ', 'ㅍ'], ㅀ: ['ㄹ', 'ㅎ'], ㅄ: ['ㅂ', 'ㅅ'],
  ㅘ: ['ㅗ', 'ㅏ'], ㅙ: ['ㅗ', 'ㅐ'], ㅚ: ['ㅗ', 'ㅣ'], ㅝ: ['ㅜ', 'ㅓ'], ㅞ: ['ㅜ', 'ㅔ'], ㅟ: ['ㅜ', 'ㅣ'], ㅢ: ['ㅡ', 'ㅣ']
}
const merge = (a: string, b: string) => Object.keys(PAIRS).find(k => PAIRS[k][0] === a && PAIRS[k][1] === b)

/** Type one jamo key at the end of a text, the way a Korean keyboard does. */
export function addKey(text: string, key: string): string {
  const last = text.slice(-1), head = text.slice(0, -1)
  const isV = V.includes(key)
  if (last && isSyl(last)) {
    const [l, v, t] = split(last)
    if (isV) {
      if (!t) { const m = merge(v, key); return m ? head + join([l, m, '']) : text + key }
      const p = PAIRS[t]
      return p ? head + join([l, v, p[0]]) + join([p[1], key, '']) : head + join([l, v, '']) + join([t, key, ''])
    }
    if (!t) return T.includes(key) ? head + join([l, v, key]) : text + key
    const m = merge(t, key)
    return m && T.includes(m) ? head + join([l, v, m]) : text + key
  }
  if (last && L.includes(last) && isV) return head + join([last, key, ''])
  return text + key
}
/** Remove one jamo from the end. */
export function backspace(text: string): string {
  const last = text.slice(-1), head = text.slice(0, -1)
  if (!last || !isSyl(last)) return head
  const [l, v, t] = split(last)
  if (t) return head + join([l, v, PAIRS[t]?.[0] ?? ''])
  return PAIRS[v] ? head + join([l, PAIRS[v][0], '']) : head + l
}

const FINAL: Record<string, string> = {
  ㄲ: 'ㄱ', ㅋ: 'ㄱ', ㄳ: 'ㄱ', ㄺ: 'ㄱ', ㅅ: 'ㄷ', ㅆ: 'ㄷ', ㅈ: 'ㄷ', ㅊ: 'ㄷ', ㅌ: 'ㄷ', ㅎ: 'ㄷ',
  ㅍ: 'ㅂ', ㅄ: 'ㅂ', ㄿ: 'ㅂ', ㄵ: 'ㄴ', ㄶ: 'ㄴ', ㄼ: 'ㄹ', ㄽ: 'ㄹ', ㄾ: 'ㄹ', ㅀ: 'ㄹ', ㄻ: 'ㅁ'
}
const TENSE: Record<string, string> = { ㄱ: 'ㄲ', ㄷ: 'ㄸ', ㅂ: 'ㅃ', ㅅ: 'ㅆ', ㅈ: 'ㅉ' }
const ASP: Record<string, string> = { ㄱ: 'ㅋ', ㄷ: 'ㅌ', ㅂ: 'ㅍ', ㅈ: 'ㅊ' }
const NASAL: Record<string, string> = { ㄱ: 'ㅇ', ㄷ: 'ㄴ', ㅂ: 'ㅁ' }
/** Words whose sound does not follow the regular rules. */
const IRREGULAR: Record<string, string> = {
  지하철역: '지하철력', 열쇠: '열쐬', 거스름돈: '거스름똔', 물기를: '물끼를', 물컵: '물컵', 손등: '손뜽'
}

function sayWord(word: string): string {
  if (IRREGULAR[word]) return IRREGULAR[word]
  const s = [...word].map(c => (isSyl(c) ? split(c) : c)) as (Syl | string)[]
  for (let i = 0; i < s.length; i++) {
    const a = s[i], b = s[i + 1]
    if (typeof a === 'string') continue
    if (!a[2]) continue
    if (!b || typeof b === 'string') { a[2] = FINAL[a[2]] ?? a[2]; continue }
    const t = a[2], hasH = t === 'ㅎ' || t === 'ㄶ' || t === 'ㅀ', rest = t === 'ㅎ' ? '' : PAIRS[t]?.[0] ?? ''
    if (b[0] === 'ㅇ') {
      if (t === 'ㅇ') continue
      if (hasH) { a[2] = ''; if (rest) b[0] = rest; continue }
      const p = t === 'ㄲ' || t === 'ㅆ' ? undefined : PAIRS[t]
      let moved = p ? p[1] : t
      a[2] = p ? p[0] : ''
      if (p && moved === 'ㅅ') moved = 'ㅆ'
      if (b[1] === 'ㅣ' && moved === 'ㄷ') moved = 'ㅈ'
      if (b[1] === 'ㅣ' && moved === 'ㅌ') moved = 'ㅊ'
      b[0] = moved
      continue
    }
    if (hasH) {
      if (ASP[b[0]]) { a[2] = rest; b[0] = ASP[b[0]]; continue }
      if (b[0] === 'ㅅ') { a[2] = rest; b[0] = 'ㅆ'; continue }
      a[2] = rest || 'ㄴ'
      if (a[2] === 'ㄹ' && b[0] === 'ㄴ') b[0] = 'ㄹ'
      continue
    }
    if (b[0] === 'ㅎ') {
      const end = t === 'ㅈ' ? 'ㅈ' : FINAL[t] ?? t
      if (ASP[end]) { a[2] = ''; b[0] = ASP[end]; continue }
    }
    const end = FINAL[t] ?? t
    a[2] = end
    if (NASAL[end]) {
      if (b[0] === 'ㄹ') b[0] = 'ㄴ'
      if (b[0] === 'ㄴ' || b[0] === 'ㅁ') a[2] = NASAL[end]
      else if (TENSE[b[0]]) b[0] = TENSE[b[0]]
    } else if (end === 'ㄴ' && b[0] === 'ㄹ') a[2] = 'ㄹ'
    else if (end === 'ㄹ' && b[0] === 'ㄴ') b[0] = 'ㄹ'
    else if ((end === 'ㅁ' || end === 'ㅇ') && b[0] === 'ㄹ') b[0] = 'ㄴ'
  }
  return s.map(x => (typeof x === 'string' ? x : join(x))).join('').replace(/([가-힣])게요/g, (m, c) => (split(c)[2] === 'ㄹ' ? c + '께요' : m))
}
/** How a word or phrase is really said, written in Hangul. Word by word. */
export const pronounce = (text: string) => text.split(' ').map(w => {
  const m = w.match(/^([^가-힣]*)([\s\S]*?)([^가-힣]*)$/)!
  return m[1] + sayWord(m[2]) + m[3]
}).join(' ')

export const norm = (s: string) => s.normalize('NFC').replace(/[^\p{L}\p{N}]/gu, '').toLowerCase()
const jamo = (s: string) => [...norm(s)].flatMap(c => (isSyl(c) ? split(c).filter(Boolean) : [c]))
export function distance(a: string, b: string): number {
  const x = jamo(a), y = jamo(b)
  let row = y.map((_, i) => i + 1); row.unshift(0)
  for (let i = 1; i <= x.length; i++) {
    const next = [i]
    for (let j = 1; j <= y.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (x[i - 1] === y[j - 1] ? 0 : 1))
    row = next
  }
  return row[y.length]
}
export const similarity = (a: string, b: string) => 1 - distance(a, b) / Math.max(1, jamo(a).length, jamo(b).length)

const D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구']
/** 1..99,999,999 in Sino-Korean, as used for money. */
export function sino(n: number): string {
  if (n === 0) return '영'
  const four = (x: number) => ['천', '백', '십', ''].map((u, i) => {
    const d = Math.floor(x / 10 ** (3 - i)) % 10
    return d === 0 ? '' : (d === 1 && u ? '' : D[d]) + u
  }).join('')
  const man = Math.floor(n / 10000), low = n % 10000
  return [man ? (man === 1 ? '만' : four(man) + '만') : '', low ? four(low) : ''].filter(Boolean).join(' ')
}
const ONES = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'], TENS = ['', '열', '스물', '서른', '마흔', '쉰']
/** 1..59 in native Korean, in the form used before a counter. */
export const native = (n: number) => (n === 20 ? '스무' : TENS[Math.floor(n / 10)] + ONES[n % 10])
