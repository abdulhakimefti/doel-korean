/** A robot learner for the dev server: import it from the browser console to play lessons through the real screen. */
import { ITEMS as TAUGHT, JOBS, LESSONS as EVERY, byId } from '../../src/content'
import { lessonSentences } from '../../src/lib/exercises'
import { jobWords } from '../../src/lib/jobwords'
import { findStop } from '../../src/lib/revise'

const ALL = [...TAUGHT, ...JOBS.flatMap(jobWords), ...JOBS.flatMap(lessonSentences)]

/** The lesson on screen comes first, because the same meaning can appear in several lessons. */
const here = () => byId.get(location.hash.split('/').pop() ?? '')
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))
const $ = <T extends Element = HTMLElement>(q: string, root: ParentNode = document) => root.querySelector<T>(q)
const type = (el: HTMLInputElement, v: string) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })) }
const text = (q: string, root: ParentNode = document) => $(q, root)?.textContent?.trim() ?? ''

/** Plays until `stop` matches something on screen, or the player closes. `miss` is the chance of a wrong answer. */
export async function play(stop = '', miss = 0, max = 600) {
  const seen: Record<string, number> = {}, say = (k: string) => { seen[k] = (seen[k] ?? 0) + 1 }
  let lowest = 5
  const l0 = here(), ITEMS = l0 ? [...jobWords(l0), ...l0.items, ...(l0.kind === 'job' ? lessonSentences(l0) : []), ...ALL] : ALL, LESSONS = l0 ? [l0, ...EVERY] : EVERY
  for (let n = 0; n < max; n++) {
    await wait(6)
    const p = $('.player')
    if (!p) return { ...seen, ended: 'closed', n, lowest }
    if (stop && $(stop)) return { ...seen, ended: stop, n, lowest }
    if ($('.stage .bird', p)) {
      const h = text('.stage h1', p); say(h)
      if ($('.stage .bird.happy', p)) return { ...seen, ended: h, n, lowest }
      $('.stage .btn', p)!.click(); continue
    }
    const foot = $('.p-foot .btn', p); if (foot) { foot.click(); continue }
    lowest = Math.min(lowest, '০১২৩৪৫'.indexOf(text('.lives', p)))
    const wrong = Math.random() < miss, card = $('.card', p)!, opts = [...card.querySelectorAll<HTMLButtonElement>('.opt')], check = () => [...card.querySelectorAll<HTMLButtonElement>('.btn')].at(-1)!
    if ($('.gap-opts', card)) {
      const bn = text('.mean', card), names = opts.map(o => text('b', o))
      const LINES = [...ITEMS.flatMap(i => [i.ex, i]), ...LESSONS.flatMap(l => [...l.dialog, ...(l.grammar?.examples ?? [])])].filter(x => x?.bn === bn).map(x => x!.ko)
      const right = names.findIndex(n => LINES.includes([...card.querySelectorAll('.word > span')].map(x => ($('.hole', x) ? x.textContent!.replace($('.hole', x)!.textContent!, n) : x.textContent!).trim()).join(' ')))
      if (right < 0) throw new Error(`no gap word for ${bn}`)
      say('gap'); opts[wrong ? (right + 1) % 4 : right].click(); await wait(10); check().click(); continue
    }
    if (opts.length) {
      const word = text('p.word', card), mean = text('.mean', card), names = opts.map(o => text('b', o))
      const it = ITEMS.find(i => (word ? i.ko === word : i.bn === mean) && names.some(x => x === i.ko || x === i.bn)), q = LESSONS.find(l => l.question && names.every(x => l.question!.options.some(o => o.bn === x)))
      const right = opts.findIndex((_, i) => (it ? names[i] === (word ? it.bn : it.ko) : names[i] === q?.question?.options[0].bn))
      if (right < 0) throw new Error(`no right option: ${word || mean} / ${names.join(' | ')}`)
      say(q && !it ? 'dialog' : word ? 'read' : 'recall'); opts[wrong ? (right + 1) % opts.length : right].click(); await wait(10); check().click(); continue
    }
    if ($('.loop', card)) { say('echo'); check().click(); continue }
    if ($('.old-tag', card)) say('old')
    if ($('.trace', card)) { say('trace'); $('.foot .link', card)!.click(); continue }
    const input = $<HTMLInputElement>('input.field', card)
    if (input) { const it = ITEMS.find(i => i.bn === text('.mean', card)); if (!it) throw new Error(`no word for ${text('.mean', card)}`); say('type'); type(input, wrong ? '가나다라' : it.ko); await wait(10); check().click(); continue }
    if ($('.tiles', card)) {
      const bn = text('.mean', card) || $('[data-bn]', card)!.getAttribute('data-bn')!, tiles = [...card.querySelectorAll('.tile')].map(x => x.textContent ?? ''), t = [...ITEMS.flatMap(i => [i, i.ex]), ...LESSONS.flatMap(l => [...(l.grammar?.examples ?? []), ...l.dialog])].find(x => x?.bn === bn && x.ko.split(' ').every(w => tiles.includes(w))); if (!t) throw new Error(`no sentence for ${bn}`)
      say('build'); const words = t.ko.split(' '); if (wrong) words.pop()
      const old = $('.slot .tile', card); if (old) { while ($('.slot .tile', card)) { $('.slot .tile', card)!.click(); await wait(5) } }
      for (const w of words) { [...card.querySelectorAll<HTMLButtonElement>('.tiles .tile:not(.used)')].find(b => b.textContent === w)!.click(); await wait(5) }
      check().click(); continue
    }
    if ($('.say.big', card) || $('.stage', card)) { say('speak'); [...card.querySelectorAll<HTMLButtonElement>('.link')].at(-1)!.click(); continue }
    say('teach'); check().click()
  }
  return { ...seen, ended: 'max', lowest }
}

/** Plays the given lessons in order and reports anything that did not end with a pass. */
export async function course(ids: string[], miss = 0.15) {
  const bad: unknown[] = [], totals: Record<string, number> = {}; let repairs = 0, words = 0
  for (const id of ids) {
    location.hash = `/lesson/${id}`; await wait(80)
    const b = [...document.querySelectorAll<HTMLButtonElement>('.page .btn')][0]
    if (!$('.list') || !b) { bad.push([id, 'closed']); continue }
    b.click(); await wait(40)
    try {
      let r = await play('', miss, 3000) as Record<string, string | number>
      if (r.ended === 'সব শব্দ পাকা!') { words++; $('.stage .btn')!.click(); await wait(40); r = await play('', miss, 3000) as Record<string, string | number> }
      for (const [k, v] of Object.entries(r)) if (typeof v === 'number' && k !== 'n' && k !== 'lowest') totals[k] = (totals[k] ?? 0) + v
      if (r.lowest === 0) repairs++
      if (r.ended !== 'স্টেশন পার!') bad.push([id, r])
    } catch (e) { bad.push([id, String(e)]) }
  }
  return { played: ids.length, words, bad, repairs, totals }
}

/** Plays revision stops the same way. */
export async function revise(ids: string[], miss = 0.15) {
  const out: unknown[] = []
  for (const id of ids) {
    if (!findStop(id) && !id.startsWith('own')) { out.push([id, 'none']); continue }
    location.hash = `/revise/${id}`; await wait(80)
    try { document.querySelector<HTMLButtonElement>('.page .btn')!.click(); await wait(40); out.push([id, await play('', miss, 3000)]) } catch (e) { out.push([id, String(e)]) }
  }
  return out
}

/** Types the sample answer for every step of every talk. */
export async function talks(ids: string[], samples: Record<string, string[]>) {
  const res: Record<string, string> = {}
  location.hash = '/'; await wait(150)
  for (const id of ids) {
    location.hash = `/talk/${id}`; await wait(150)
    for (const s of samples[id]) { const f = $<HTMLFormElement>('.page form'); if (!f) break; type($<HTMLInputElement>('input', f)!, s); await wait(20); f.requestSubmit(); await wait(620) }
    res[id] = $('.page .bird.happy') ? text('.stage h2') : `stuck: ${text('[role=status]')}`
  }
  return res
}
/** Sits a whole mock test. Every fifth answer is wrong, one is left empty, and the app is closed once in each part. */
export async function mock(id: string) {
  const { PAPERS_T } = await import('../../src/content/topik'), qs = PAPERS_T.find(p => p.id === id)!.qs, log: string[] = []
  const all = (q: string) => [...document.querySelectorAll<HTMLButtonElement>(q)]
  location.hash = `/topik/${id}`; await wait(200); all('.page .btn').find(b => !b.classList.contains('plain'))!.click(); await wait(100)
  for (let n = 0; n < 50; n++) {
    const q = qs[n]
    if (!text('.tq-ask').includes(q.ask) || all('.tq-opts .opt').length !== 4) log.push(`wrong question at ${n + 1}`)
    if (n !== 30) { all('.tq-opts .opt')[n % 5 === 4 ? (q.right + 1) % 4 : q.right].click(); await wait(15) }
    if (n === 10 || n === 40) { $('.p-top .icon')!.click(); await wait(100); location.hash = `/topik/${id}`; await wait(100); log.push(`back at ${text('.tq-ask b')}, clock ${text('.timer')}`) }
    $('.p-foot .btn')!.click(); await wait(15)
    if (n === 24 || n === 49) { log.push(text('.overlay p')); $('.overlay .btn')!.click(); await wait(120); if (n === 24) log.push(`reading clock ${text('.timer')}`) }
  }
  await wait(200)
  return { log, result: $('.page')!.innerText.slice(0, 700), misses: all('.miss').length }
}
/** Works a whole shift by reading the order aloud text and tapping the menu. `miss` spoils that many orders. */
export async function shift(miss = 0) {
  location.hash = '/shift'; await wait(150); $('.page .btn')!.click(); await wait(100)
  const nums = ['', '한', '두', '세', '네', '다섯', '여섯'], sino = ['', '일', '이', '삼', '사', '오', '육'], log: string[] = []
  for (let i = 0; i < 6; i++) {
    const order = text('.orderline p')
    for (const d of document.querySelectorAll('.dish')) {
      const m = order.match(new RegExp(`${text('b', d)} (\\S+)`)); if (!m) continue
      const n = Math.max(nums.indexOf(m[1]), sino.indexOf(m[1])), plus = [...d.querySelectorAll<HTMLButtonElement>('.icon')].at(-1)!
      for (let k = 0; k < n + (i < miss ? 1 : 0); k++) { plus.click(); await wait(5) }
    }
    $('.p-foot .btn')!.click(); await wait(30); log.push(`${order} => ${text('.p-foot h3')}`); $('.p-foot .btn')!.click(); await wait(30)
  }
  return { log, end: text('.note') }
}
