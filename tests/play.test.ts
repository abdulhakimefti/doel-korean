import { describe, expect, it } from 'vitest'
import { MISSIONS } from '../src/content/missions'
import { ABILITIES, READY } from '../src/lib/progress'
import { norm } from '../src/lib/korean'
import { makeDrill, makeOrder, MENU, sameTicket, count } from '../src/lib/shift'
import { cleanName, readRows, sign } from '../src/lib/board'

describe('talks', () => {
  it('accept their own sample answers and refuse unrelated ones', () => {
    for (const m of MISSIONS) for (const s of m.steps) {
      expect(s.ok.every(r => r.test(norm(s.sample.ko))), `${m.id}: ${s.sample.ko}`).toBe(true)
      expect(s.ok.every(r => r.test(norm('오징어'))), `${m.id}: ${s.goal.en}`).toBe(false)
    }
  })
  it('exist for every badge that needs one', () => {
    const ids = MISSIONS.map(m => m.id)
    for (const id of [...ABILITIES.flatMap(a => a.mission ?? []), ...READY.flatMap(r => r.missions)]) expect(ids).toContain(id)
  })
})
describe('shift', () => {
  it('uses the right number words with each counter', () => {
    const by = (id: string) => MENU.find(m => m.id === id)!
    expect(count(by('bulgogi'), 2)).toBe('이 인분'); expect(count(by('cola'), 3)).toBe('세 병'); expect(count(by('kimchi'), 1)).toBe('한 개')
  })
  it('says what is on the ticket', () => {
    for (let i = 0; i < 300; i++) {
      const o = makeOrder(i % 6), ids = Object.keys(o.ticket)
      for (const d of MENU) expect(o.ko.includes(d.ko)).toBe(ids.includes(d.id))
      for (const id of ids) expect(o.ko).toContain(count(MENU.find(m => m.id === id)!, o.ticket[id]))
      expect(sameTicket(o.ticket, { ...o.ticket })).toBe(true); expect(sameTicket(o.ticket, {})).toBe(false)
      expect(makeDrill().answer).toMatch(/^\d+$/)
    }
  })
})
describe('leaderboard', () => {
  const k1 = '11'.repeat(32), k2 = '22'.repeat(32), row = (name: string, xp: number) => JSON.stringify({ name, xp, avatar: 1 })
  it('keeps the newest true record per person and drops fakes', () => {
    const old = sign(k1, row('রানা', 50), 'w', 100), now = sign(k1, row('রানা', 80), 'w', 200), two = sign(k2, row('Hakim', 120), 'w', 150)
    const forged = { ...sign(k2, row('Hakim', 100), 'w', 300), content: row('Hakim', 9999) }, other = sign(k2, row('X', 5), 'other', 400)
    expect(readRows([old, now, two, forged, other], 'w', now.pubkey).map(r => [r.name, r.xp, r.me])).toEqual([['Hakim', 120, false], ['রানা', 80, true]])
  })
  it('refuses impossible scores and broken data', () => {
    expect(readRows([sign(k1, row('A', 1e9), 'w'), sign(k2, 'not json', 'w'), {} as never], 'w', '')).toEqual([])
  })
  it('cleans names', () => { expect(cleanName('  <b>হাকিম</b> https://x.y ')).toBe('bহাকিমb'); expect(cleanName('a'.repeat(40))).toHaveLength(16) })
})
