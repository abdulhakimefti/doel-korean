import { isSyl, split } from './korean'

/** Hangul drawn by hand: every letter as strokes in writing order, inside a box of 100 by 100. */
export type Pt = [x: number, y: number]
export type Stroke = Pt[]
type Box = [x0: number, y0: number, x1: number, y1: number]
const ring = (cx: number, cy: number, r: number): Stroke => Array.from({ length: 33 }, (_, i) => { const a = -Math.PI / 2 - (i / 32) * 2 * Math.PI; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] })

const CON: Record<string, Stroke[]> = {
  ㄱ: [[[12, 14], [86, 14], [80, 90]]], ㄴ: [[[16, 10], [16, 86], [90, 86]]], ㄷ: [[[14, 14], [88, 14]], [[14, 14], [14, 86], [90, 86]]],
  ㄹ: [[[12, 10], [86, 10], [86, 48]], [[12, 48], [86, 48]], [[12, 48], [12, 90], [90, 90]]],
  ㅁ: [[[15, 12], [15, 88]], [[15, 12], [85, 12], [85, 88]], [[15, 88], [85, 88]]], ㅂ: [[[15, 8], [15, 90]], [[85, 8], [85, 90]], [[15, 48], [85, 48]], [[15, 90], [85, 90]]],
  ㅅ: [[[52, 8], [40, 48], [8, 92]], [[46, 38], [92, 92]]], ㅇ: [ring(50, 50, 40)], ㅈ: [[[12, 12], [86, 12], [50, 56], [8, 92]], [[50, 52], [92, 92]]],
  ㅊ: [[[36, 2], [64, 2]], [[12, 24], [86, 24], [50, 62], [8, 95]], [[50, 58], [92, 95]]], ㅋ: [[[12, 14], [86, 14], [80, 90]], [[12, 50], [80, 50]]],
  ㅌ: [[[14, 12], [88, 12]], [[14, 49], [84, 49]], [[14, 12], [14, 88], [90, 88]]], ㅍ: [[[8, 12], [92, 12]], [[32, 12], [32, 88]], [[68, 12], [68, 88]], [[4, 88], [96, 88]]],
  ㅎ: [[[36, 2], [64, 2]], [[8, 24], [92, 24]], ring(50, 67, 27)]
}
const TWO: Record<string, string> = { ㄲ: 'ㄱㄱ', ㄸ: 'ㄷㄷ', ㅃ: 'ㅂㅂ', ㅆ: 'ㅅㅅ', ㅉ: 'ㅈㅈ', ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' }
const VOW: Record<string, Stroke[]> = {
  ㅏ: [[[36, 0], [36, 100]], [[36, 48], [96, 48]]], ㅑ: [[[36, 0], [36, 100]], [[36, 34], [96, 34]], [[36, 62], [96, 62]]],
  ㅓ: [[[4, 48], [64, 48]], [[64, 0], [64, 100]]], ㅕ: [[[4, 34], [64, 34]], [[4, 62], [64, 62]], [[64, 0], [64, 100]]], ㅣ: [[[50, 0], [50, 100]]],
  ㅐ: [[[18, 4], [18, 96]], [[18, 48], [74, 48]], [[74, 0], [74, 100]]], ㅒ: [[[18, 4], [18, 96]], [[18, 34], [74, 34]], [[18, 62], [74, 62]], [[74, 0], [74, 100]]],
  ㅔ: [[[0, 48], [42, 48]], [[42, 4], [42, 96]], [[82, 0], [82, 100]]], ㅖ: [[[0, 34], [42, 34]], [[0, 62], [42, 62]], [[42, 4], [42, 96]], [[82, 0], [82, 100]]],
  ㅗ: [[[50, 8], [50, 72]], [[0, 72], [100, 72]]], ㅛ: [[[32, 8], [32, 72]], [[68, 8], [68, 72]], [[0, 72], [100, 72]]],
  ㅜ: [[[0, 26], [100, 26]], [[50, 26], [50, 96]]], ㅠ: [[[0, 26], [100, 26]], [[32, 26], [32, 96]], [[68, 26], [68, 96]]], ㅡ: [[[0, 50], [100, 50]]]
}
/** Vowels made of a low part and a side part. */
const MIX: Record<string, string> = { ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' }
const put = (ss: Stroke[], [a, b, c, d]: Box): Stroke[] => ss.map(s => s.map(([x, y]) => [a + (x / 100) * (c - a), b + (y / 100) * (d - b)]))
function con(l: string, b: Box): Stroke[] {
  const t = TWO[l]
  if (!t) return put(CON[l], b)
  const m = (b[0] + b[2]) / 2
  return [...put(CON[t[0]], [b[0], b[1], m - 1, b[3]]), ...put(CON[t[1]], [m + 1, b[1], b[2], b[3]])]
}
const LOW = 'ㅗㅛㅜㅠㅡ'
/** The strokes of one syllable or one letter, in the order Koreans write them. */
export function strokesOf(c: string): Stroke[] {
  if (!isSyl(c)) return CON[c] || TWO[c] ? con(c, [22, 20, 78, 80]) : MIX[c] ? [...put(VOW[MIX[c][0]], [16, 40, 62, 76]), ...put(VOW[MIX[c][1]], [60, 12, 90, 90])] : VOW[c] ? put(VOW[c], LOW.includes(c) ? [14, 34, 86, 74] : [28, 12, 72, 88]) : []
  const [l, v, t] = split(c), m = MIX[v]
  const out = m ? [...con(l, t ? [12, 8, 52, 33] : [12, 10, 52, 46]), ...put(VOW[m[0]], t ? [5, 35, 60, 57] : [5, 50, 60, 84]), ...put(VOW[m[1]], t ? [62, 8, 94, 59] : [62, 9, 94, 91])]
    : LOW.includes(v) ? [...con(l, t ? [26, 7, 74, 35] : [23, 8, 77, 48]), ...put(VOW[v], t ? [6, 37, 94, 60] : [6, 53, 94, 92])]
      : [...con(l, t ? [9, 11, 50, 51] : [8, 17, 50, 80]), ...put(VOW[v], t ? [55, 8, 92, 57] : [55, 9, 92, 91])]
  return t ? [...out, ...con(t, [23, 67, 83, 93])] : out
}

const gapOf = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1])
export const lengthOf = (s: Stroke) => s.slice(1).reduce((n, p, i) => n + gapOf(s[i], p), 0)
/** The same line as evenly spaced points. */
export function even(s: Stroke, n = 24): Stroke {
  const step = lengthOf(s) / (n - 1), out: Stroke = [s[0]]
  let left = step, a = s[0]
  for (let i = 1; i < s.length;) {
    const d = gapOf(a, s[i])
    if (d >= left && d > 0) { a = [a[0] + ((s[i][0] - a[0]) * left) / d, a[1] + ((s[i][1] - a[1]) * left) / d]; out.push(a); left = step } else { left -= d; a = s[i]; i++ }
  }
  while (out.length < n) out.push(s[s.length - 1])
  return out.slice(0, n)
}
export type Judged = 'ok' | 'back' | 'short' | 'off'
/** Compares a drawn line with the stroke that should come next. It is generous, because fingers are thick. */
export function judge(drawn: Stroke, want: Stroke): Judged {
  if (drawn.length < 2 || lengthOf(drawn) < lengthOf(want) * 0.45) return 'short'
  const a = even(drawn), b = even(want), mean = (x: Stroke) => x.reduce((n, p, i) => n + gapOf(p, b[i]), 0) / b.length
  const round = gapOf(want[0], want[want.length - 1]) < 2, back = [...a].reverse()
  if (round) {
    // A circle may start anywhere and go either way.
    const c: Pt = [b.reduce((n, p) => n + p[0], 0) / b.length, b.reduce((n, p) => n + p[1], 0) / b.length], r = b.reduce((n, p) => n + gapOf(p, c), 0) / b.length
    const err = a.reduce((n, p) => n + Math.abs(gapOf(p, c) - r), 0) / a.length
    return err < Math.max(6, r * 0.45) && gapOf(a[0], a[a.length - 1]) < r * 1.3 ? 'ok' : 'off'
  }
  const near = (x: Stroke) => mean(x) < 12 && gapOf(x[0], b[0]) < 20 && gapOf(x[x.length - 1], b[b.length - 1]) < 22
  // Two short strokes can look alike in both directions, so the better one decides.
  if (near(a) && mean(a) <= mean(back)) return 'ok'
  return near(back) ? 'back' : near(a) ? 'ok' : 'off'
}
