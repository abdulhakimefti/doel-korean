import { describe, expect, it } from 'vitest'
import { LESSONS } from '../src/content'
import { said, spell, toBangla } from '../src/lib/bangla'
import { notes } from '../src/lib/grammar'
import { explain } from '../src/lib/parse'
import type { Tri } from '../src/lib/types'

const split = (ko: string, en = '') => explain({ ko, en, bn: '' })
const show = (ko: string, en = '') => split(ko, en).map(w => w.parts.map(p => p.ko).join('+') || '??').join(' ')
const gloss = (ko: string, en: string, n: number) => split(ko, en)[n].parts[0].en
describe('word by word', () => {
  it('knows almost every word of the course', () => {
    let all = 0; const miss: string[] = []
    for (const l of LESSONS) for (const t of [...l.items.flatMap(i => (i.ex ? [i.ex] : [])), ...(l.grammar?.examples ?? []), ...l.dialog] as Tri[]) for (const w of explain(t, l.id)) { all++; if (!w.ok) miss.push(w.core) }
    expect(all).toBeGreaterThan(30000); expect(miss.length, miss.join(' ')).toBeLessThan(15)
  })
  it('splits particles and endings', () => {
    expect(show('저는 학교에 갔어요.')).toBe('저+은/는 학교+에 가다+-았/었-+-아/어요')
    expect(show('추워서 문을 닫았어요')).toBe('춥다+-아/어서 문+을/를 닫다+-았/었-+-아/어요')
    expect(show('노래를 들으면서 걸어요', 'walking while listening')).toBe('노래+을/를 듣다+-(으)면서 걷다+-아/어요')
    expect(show('삼만오천 원입니다')).toBe('삼만오천 원+이다+-ㅂ/습니다')
  })
  it('uses the translation to choose between words that look the same', () => {
    expect(gloss('서울에 사는 친구', 'a friend who lives in Seoul', 1)).toBe('to live')
    expect(gloss('빵을 사는 친구', 'a friend who buys bread', 1)).toBe('to buy')
    expect(gloss('배를 타요', 'I take a ship', 0)).toContain('ship')
  })
  it('writes the sound in Bangla letters', () => {
    const b = (ko: string) => split(ko).map(w => toBangla(said(w))).join(' ')
    expect(b('감사합니다')).toBe('গাম-সা-হাম-নি-দা'); expect(b('한국에서')).toBe('হান-গু-গে-স'); expect(b('우리의')).toBe('উ-রি-এ')
  })
  it('spells and finds grammar', () => {
    expect(spell('값')[0].letters.map(x => x.l).join('')).toBe('ㄱㅏㅄ')
    expect(notes(split('한국에서 일하고 싶어요', 'I want to work in Korea'))[0].pat).toBe('-고 싶다')
  })
})
