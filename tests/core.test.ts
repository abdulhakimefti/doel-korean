import { describe, expect, it } from 'vitest'
import { ITEMS, JOBS, LESSONS, MAIN, UNITS } from '../src/content'
import { addKey, backspace, distance, native, pronounce, similarity, sino } from '../src/lib/korean'
import { isGraded, lessonPlan, options, sameMeaning, variant } from '../src/lib/exercises'
import { box, dueSkill, nextCard, skillsOf } from '../src/lib/srs'
import { isOpen, ABILITIES, READY } from '../src/lib/progress'
import { fresh, streak, dayKey, pack, serialize, unpack } from '../src/lib/store'

const type = (keys: string) => [...keys].reduce(addKey, '')

describe('content', () => {
  it('has every lesson, complete', () => {
    expect(MAIN.length).toBeGreaterThanOrEqual(142); expect(JOBS.length).toBeGreaterThanOrEqual(35)
    MAIN.forEach((l, i) => expect(l.id).toBe(`M${i + 1}`))
    for (const l of MAIN.slice(0, 30)) { expect(l.items, l.id).toHaveLength(10); expect(l.grammar?.examples.length, l.id).toBeGreaterThan(1); expect(l.sound, l.id).toBeTruthy() }
    for (const l of MAIN.slice(30)) { expect(l.items.length, l.id).toBeGreaterThan(4); expect(l.items.length, l.id).toBeLessThan(23) }
    for (const l of JOBS) expect(l.items, l.id).toHaveLength(8)
    for (const l of LESSONS) { expect(l.dialog.length, l.id).toBeGreaterThan(3); expect(l.question.options, l.id).toHaveLength(3); expect(new Set(l.question.options.map(o => o.bn)).size).toBe(3) }
  })
  it('puts every lesson in exactly one unit', () => {
    for (const l of MAIN) expect(UNITS.filter(u => l.n >= u.from && l.n <= u.to), l.id).toHaveLength(1)
    expect(new Set(JOBS.map(j => j.at)).size).toBe(JOBS.length)
  })
  it('keeps each language in its own field', () => {
    const lines = LESSONS.flatMap(l => [...l.items, ...l.items.flatMap(i => i.ex ?? []), ...l.dialog, ...(l.grammar?.examples ?? [])])
    for (const t of lines) {
      expect(t.ko, JSON.stringify(t)).toMatch(/[가-힣]/); expect(t.ko, JSON.stringify(t)).not.toMatch(/[ঀ-৿a-zA-Z]/)
      expect(t.bn, JSON.stringify(t)).toMatch(/[ঀ-৿]/); expect(t.bn, JSON.stringify(t)).not.toMatch(/[가-힣]/)
      expect(t.en, JSON.stringify(t)).not.toMatch(/[ঀ-৿가-힣]/)
    }
  })
  it('gives every word of the main course a sentence with both meanings', () => {
    const bare = MAIN.flatMap(l => l.items).filter(i => !i.ex?.ko.trim() || !i.ex.bn.trim() || !i.ex.en.trim())
    expect(bare.map(i => `${i.id} ${i.ko}`)).toEqual([])
  })
  it('has unique ids and real lesson references', () => {
    expect(new Set(ITEMS.map(i => i.id)).size).toBe(ITEMS.length)
    const ids = new Set(LESSONS.map(l => l.id))
    for (const n of [...ABILITIES, ...READY].flatMap(a => a.needs)) expect(ids.has(n), n).toBe(true)
  })
  it('does not teach the same word twice (homonyms such as 열 are fine)', () => {
    const words = MAIN.flatMap(l => l.items.map(i => `${i.ko} ${i.en}`))
    expect(words.filter((w, i) => words.indexOf(w) !== i)).toEqual([])
  })
})

describe('korean', () => {
  it('types like a Korean keyboard', () => {
    expect(type('ㅇㅏㄴㄴㅕㅇ')).toBe('안녕'); expect(type('ㅂㅏㅂㅇㅡㄹ')).toBe('밥을'); expect(type('ㄱㅏㅂㅅㅣ')).toBe('갑시')
    expect(type('ㅇㅓㅂㅅㅇㅓㅇㅛ')).toBe('없어요'); expect(type('ㄷㅗㅏㅇㅛ')).toBe('돠요'); expect(type('ㅇㅣㅆㅇㅓㅇㅛ')).toBe('있어요')
    expect(backspace('없')).toBe('업'); expect(backspace('와')).toBe('오'); expect(backspace('가')).toBe('ㄱ'); expect(backspace('ㄱ')).toBe('')
  })
  it('knows how words are really said', () => {
    const cases: Record<string, string> = {
      감사합니다: '감사함니다', '병원에': '병워네', 같이: '가치', 없어요: '업써요', 좋아해요: '조아해요', 많아요: '마나요', 읽었어요: '일거써요',
      학생: '학쌩', 식당: '식땅', 못해요: '모태요', 할게요: '할께요', 근로: '글로', 십만: '심만', 지하철역: '지하철력', 앉으세요: '안즈세요', 끝나요: '끈나요', 괜찮아요: '괜차나요', 음식물: '음싱물', 맛있어요: '마시써요'
    }
    for (const [w, s] of Object.entries(cases)) expect(pronounce(w), w).toBe(s)
  })
  it('agrees with the sound notes written by hand', () => {
    const across = new Set(['못 가요', '할 수 있어요', '몇 명', '몇 시에', '늦지'])
    const off = MAIN.filter(l => l.sound && !across.has(l.sound.word)).filter(l => pronounce(l.sound!.word) !== l.sound!.said).map(l => `${l.id} ${l.sound!.word}: ${l.sound!.said} / ${pronounce(l.sound!.word)}`)
    expect(off).toEqual([])
  })
  it('counts', () => {
    expect(sino(32000)).toBe('삼만 이천'); expect(sino(10700)).toBe('만 칠백'); expect(sino(115000)).toBe('십일만 오천'); expect(sino(16)).toBe('십육')
    expect([1, 3, 20, 21, 12].map(native)).toEqual(['한', '세', '스무', '스물한', '열두'])
  })
  it('measures typing mistakes', () => {
    expect(distance('안녕하세요', '안녕하세요.')).toBe(0); expect(distance('식당', '식단')).toBe(1); expect(similarity('물 주세요', '문 닫아요')).toBeLessThan(0.7)
  })
})

describe('exercises', () => {
  it('always has one right option and no twins', () => {
    for (const i of ITEMS) { const o = options(i); expect(o).toHaveLength(4); expect(o.filter(x => x.id === i.id)).toHaveLength(1); expect(new Set(o.map(x => x.bn)).size).toBe(4) }
  })
  it('never offers a second right answer', () => {
    for (const i of ITEMS) for (const o of options(i)) if (o.id !== i.id) expect(sameMeaning(i, o), `${i.ko} / ${o.ko}`).toBe(false)
  })
  it('covers all four skills in every lesson', () => {
    for (const l of LESSONS) {
      const p = lessonPlan(l).filter(isGraded)
      expect([...new Set(p.map(e => e.skill))].sort(), l.id).toEqual(['L', 'R', 'S', 'W'])
      for (const e of p) if (e.k === 'build') for (const w of e.target.ko.split(' ')) expect(e.tiles).toContain(w)
    }
  })
  it('never repeats the kind that was missed', () => {
    for (const i of ITEMS.slice(0, 60)) for (let r = 0; r < 4; r++) {
      const first = variant(i, undefined, r), next = variant(i, first, r)
      expect(next.k === first.k && next.k !== 'pick' ).toBe(false)
      if (next.k === 'pick' && first.k === 'pick') expect(next.mode).not.toBe(first.mode)
    }
  })
})

describe('memory and progress', () => {
  const DAY = 86_400_000, t0 = 1_800_000_000_000
  it('spaces good answers out and brings misses back tomorrow', () => {
    const a = nextCard(undefined, 'good', t0), b = nextCard(a, 'good', a.due), c = nextCard(b, 'miss', b.due)
    expect(a.due - t0).toBeGreaterThanOrEqual(DAY); expect(b.due - a.due).toBeGreaterThan(a.due - t0); expect(c.due - b.due).toBe(DAY)
  })
  it('brings in writing and speaking on later days', () => {
    const c = nextCard(undefined, 'good', t0), st = { sk: { R: c, L: c }, miss: 0 }
    expect(dueSkill(st, t0 + 1000)).toBeUndefined(); expect(dueSkill(st, t0 + DAY)).toBe('W')
  })
  it('sorts items into boxes', () => {
    const good = nextCard(undefined, 'good', t0), bad = nextCard(undefined, 'miss', t0)
    expect(box(undefined)).toBe('new'); expect(box({ sk: { R: bad }, miss: 1, shaky: true })).toBe('red'); expect(box({ sk: { R: good }, miss: 0 })).toBe('yellow')
    const old = { ...good, s: 30 }; expect(box({ sk: { L: old, R: old, S: old, W: old }, miss: 0 })).toBe('blue')
  })
  it('stores cards small and gives them back', () => {
    const c = nextCard(undefined, 'good', t0), st = { a: { sk: { R: c, S: c }, miss: 2, shaky: true }, b: { sk: {}, miss: 0, known: true } }
    const back = unpack(JSON.parse(JSON.stringify(pack(st)))), DUE = Math.abs(back.a.sk.R!.due - c.due)
    expect(back.b).toEqual(st.b); expect(back.a.miss).toBe(2); expect(back.a.shaky).toBe(true); expect(back.a.sk.L).toBeUndefined(); expect(DUE).toBeLessThan(60_000); expect(back.a.sk.S!.s).toBeCloseTo(c.s, 1)
    expect(unpack(st)).toEqual(st)
    const full = Object.fromEntries(Array.from({ length: 6500 }, (_, i) => [`M${i}.10`, { sk: { L: c, R: c, S: c, W: c }, miss: 3 }]))
    expect(serialize({ ...fresh(), items: full }).length).toBeLessThan(2_000_000)
  })
  it('reviews level 3 and 4 words by reading and listening', () => { expect(skillsOf('M143.2')).toEqual(['R', 'L']); expect(skillsOf('M142.2')).toHaveLength(4); expect(skillsOf('J3.1')).toHaveLength(4) })
  it('opens lessons in order, job line after main line', () => {
    const s = fresh(); expect(isOpen(MAIN[0], s)).toBe(true); expect(isOpen(MAIN[1], s)).toBe(false); expect(isOpen(JOBS[0], s)).toBe(false)
    s.done.M1 = { score: 1, at: 0 }; expect(isOpen(MAIN[1], s)).toBe(true); expect(isOpen(JOBS[0], s)).toBe(true); expect(isOpen(JOBS[1], s)).toBe(false)
  })
  it('counts a streak through yesterday', () => {
    const s = fresh(); s.xp[dayKey(t0 - DAY)] = 5; s.xp[dayKey(t0 - 2 * DAY)] = 5; expect(streak(s, t0)).toBe(2); s.xp[dayKey(t0)] = 1; expect(streak(s, t0)).toBe(3)
  })
})
