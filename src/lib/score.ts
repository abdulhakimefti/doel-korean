import { norm, similarity } from './korean'

/** How well each word of a sentence was heard, 0 to 1. The recogniser may join or split words, so each word is looked for anywhere near its place. */
export function wordScores(target: string, heard: string): number[] {
  const h = norm(heard)
  let from = 0
  return target.split(' ').map(raw => {
    const w = norm(raw)
    if (!w) return 1
    let best = 0, end = from
    for (let i = Math.max(0, from - 2); i < h.length; i++) for (let n = Math.max(1, w.length - 1); n <= w.length + 1; n++) {
      const s = similarity(h.slice(i, i + n), w) - Math.abs(i - from) * 0.01
      if (s > best) { best = s; end = i + n }
    }
    if (best > 0.6) from = end
    return Math.max(0, Math.min(1, best))
  })
}
