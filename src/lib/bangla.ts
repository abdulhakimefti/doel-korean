import { isSyl, pronounce, split } from './korean'
import type { Word } from './parse'

/** Korean sounds in Bangla letters, one dash between syllables. It is a helper for the eye; the voice is the real guide. */
const HEAD: Record<string, string> = { ㄱ: 'গ', ㄲ: 'ক্ক', ㄴ: 'ন', ㄷ: 'দ', ㄸ: 'ত্ত', ㄹ: 'র', ㅁ: 'ম', ㅂ: 'ব', ㅃ: 'প্প', ㅅ: 'স', ㅆ: 'স্স', ㅇ: '', ㅈ: 'জ', ㅉ: 'চ্চ', ㅊ: 'ছ', ㅋ: 'খ', ㅌ: 'থ', ㅍ: 'ফ', ㅎ: 'হ' }
const TAIL: Record<string, string> = { ㄱ: 'ক', ㄴ: 'ন', ㄷ: 'ত', ㄹ: 'ল', ㅁ: 'ম', ㅂ: 'প', ㅇ: 'ং' }
/** For each vowel: how it is written alone, and after a consonant. ㅓ is the plain অ sound, so it needs no sign. */
const VOWEL: Record<string, [string, string]> = {
  ㅏ: ['আ', 'া'], ㅐ: ['এ', 'ে'], ㅑ: ['ইয়া', 'িয়া'], ㅒ: ['ইয়ে', 'িয়ে'], ㅓ: ['অ', ''], ㅔ: ['এ', 'ে'], ㅕ: ['ইয়', 'িয়'], ㅖ: ['ইয়ে', 'ে'], ㅗ: ['ও', 'ো'],
  ㅘ: ['ওয়া', 'োয়া'], ㅙ: ['ওয়ে', 'োয়ে'], ㅚ: ['ওয়ে', 'োয়ে'], ㅛ: ['ইয়ো', 'িয়ো'], ㅜ: ['উ', 'ু'], ㅝ: ['উয়', 'ুয়'], ㅞ: ['ওয়ে', 'োয়ে'], ㅟ: ['উই', 'ুই'], ㅠ: ['ইউ', 'িউ'], ㅡ: ['ঊ', 'ূ'], ㅢ: ['ঊই', 'ি'], ㅣ: ['ই', 'ি']
}
export function toBangla(said: string): string {
  let out = '', before = ''
  for (const c of said) {
    if (!isSyl(c)) { out += c; before = ''; continue }
    const [l, v, t] = split(c), soft = 'ㅣㅑㅕㅛㅠㅖㅒ'.includes(v)
    let head = HEAD[l]
    if (l === 'ㄹ' && before === 'ㄹ') head = 'ল'
    if (soft && l === 'ㅅ') head = 'শ'
    if (soft && l === 'ㅆ') head = 'শ্শ'
    // A doubled sign cannot stand at the start of a word, so tense sounds are written singly there.
    if (!before && !/[\u0980-\u09ff]$/.test(out)) head = ({ ㄲ: 'ক', ㄸ: 'ত', ㅃ: 'প', ㅆ: soft ? 'শ' : 'স', ㅉ: 'চ' } as Record<string, string>)[l] ?? head
    out += (/[\u0980-\u09ff]$/.test(out) ? '-' : '') + (head ? head + VOWEL[v][1] : VOWEL[v][0]) + (t ? TAIL[t] ?? '' : '')
    before = t || '-'
  }
  return out
}
/** How the word sounds, in Hangul. The particle 의 is said 에. */
export const said = (w: Word) => { const p = pronounce(w.core); return w.parts.at(-1)?.ko === '의' && w.core.length > 1 ? p.replace(/[의이희]$/, m => (m === '의' ? '에' : m)) : p }

const NAMES: Record<string, string> = {
  ㄱ: 'গ/ক', ㄲ: 'ক্ক (জোরে)', ㄴ: 'ন', ㄷ: 'দ/ত', ㄸ: 'ত্ত (জোরে)', ㄹ: 'র/ল', ㅁ: 'ম', ㅂ: 'ব/প', ㅃ: 'প্প (জোরে)', ㅅ: 'স', ㅆ: 'স্স (জোরে)', ㅇ: 'শুরুতে চুপ, শেষে ং', ㅈ: 'জ', ㅉ: 'চ্চ (জোরে)', ㅊ: 'ছ', ㅋ: 'খ', ㅌ: 'থ', ㅍ: 'ফ', ㅎ: 'হ',
  ㅏ: 'আ', ㅐ: 'এ', ㅑ: 'ইয়া', ㅒ: 'ইয়ে', ㅓ: 'অ', ㅔ: 'এ', ㅕ: 'ইয়অ', ㅖ: 'ইয়ে', ㅗ: 'ও', ㅘ: 'ওয়া', ㅙ: 'ওয়ে', ㅚ: 'ওয়ে', ㅛ: 'ইয়ো', ㅜ: 'উ', ㅝ: 'উয়অ', ㅞ: 'ওয়ে', ㅟ: 'উই', ㅠ: 'ইউ', ㅡ: 'উ (ঠোঁট ছড়িয়ে)', ㅢ: 'উই (ঠোঁট ছড়িয়ে)', ㅣ: 'ই'
}
/** Spelling: every syllable taken apart into its letters. */
export const spell = (core: string) => [...core].filter(isSyl).map(c => ({ c, letters: split(c).filter(Boolean).map(l => ({ l, name: NAMES[l] ?? [...pairOf(l)].map(x => NAMES[x]).join(' + ') })) }))
const pairOf = (l: string) => ({ ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ' } as Record<string, string>)[l] ?? l
