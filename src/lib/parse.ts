import partsRaw from '../content/parts.txt?raw'
import extraRaw from '../content/extra.txt?raw'
import jobFix from '../content/jobfix.txt?raw'
import { ITEMS } from '../content'
import { isSyl, sino, split } from './korean'
import type { Tri } from './types'

/** One piece of a Korean word: the word itself, a particle, or a verb ending. */
export interface Part { ko: string; bn: string; en: string; kind: 'word' | 'particle' | 'ending' }
export interface Word { text: string; core: string; stem: number; parts: Part[]; ok: boolean }
interface Sense { ko: string; bn: string; en: string; lesson: string; rank: number }
type Mode = 'C' | 'Cl' | 'Ck' | 'E' | 'V' | 'A'
interface Hit { cost: number; parts: Part[]; stem: number }
/** Meanings fixed for one text: a word, or a whole written form that must be read as a certain base word. */
export interface Fix { word?: Record<string, { bn: string; en: string }>; form?: Record<string, string> }

export const jamoOf = (s: string) => [...s].map(c => (isSyl(c) ? split(c).join('') : c)).join('')
const last = (s: string) => split(s[s.length - 1])
const closed = (s: string) => { const c = s[s.length - 1]; return isSyl(c) ? !!last(s)[2] : /[013678]$/.test(c) }
const rieul = (s: string) => { const c = s[s.length - 1]; return isSyl(c) ? last(s)[2] === 'ㄹ' : /[178]$/.test(c) }

interface End { form: string; j: string; pat: string; bn: string; en: string }
const P: End[] = [], ENDS: Record<'C' | 'E' | 'A', End[]> = { C: [], E: [], A: [] }
for (const l of partsRaw.split(/\r?\n/)) {
  if (!l) continue
  const [t, form, pat, bn, en] = l.split('|'), e = { form, j: jamoOf(form), pat, bn, en }
  if (t === 'P') P.push(e); else ENDS[t as 'C'].push(e)
}
P.sort((a, b) => b.form.length - a.form.length)
const byJ = (es: End[]) => { const m = new Map<string, End>(); es.forEach(e => m.set(e.j, e)); return m }
const END = { C: byJ(ENDS.C), E: byJ(ENDS.E), A: byJ(ENDS.A) }
const COPULA: Record<string, [string, string]> = {
  에요: ['হয় (ভদ্র)', 'is, am, are (polite)'], 예요: ['হয় (ভদ্র)', 'is, am, are (polite)'], 야: ['হয় (বন্ধুর ভাষা)', 'is (casual)'], 라서: ['হওয়ার কারণে', 'because it is'],
  라고: ['বলে (উদ্ধৃতি)', 'that it is, called'], 라면: ['যদি হয়', 'if it is'], 라는: ['নামের, বলে', 'called, that it is'], 라: ['না হয়ে; হওয়ায়', 'not ... but; being'], 라도: ['হলেও', 'even if it is'], 란: ['মানে', 'what is called'],
  라고요: ['বলছি যে হয়', 'I said it is'], 라니: ['হয়, এমন যে!', 'to think it is'], 라면서: ['হয় বলে', 'saying it is'], 래요: ['হয়, বলছে', 'they say it is'], 랍니다: ['হয় (জানাচ্ছি)', 'is, you see'], 로구나: ['ওহ, হয়!', 'oh, it is'], 라기보다: ['হওয়ার চেয়ে বরং', 'rather than being']
}

const senses = new Map<string, Sense[]>(), verbs = new Map<string, Sense[]>()
const isVerb = (ko: string, en: string) => ko.length > 1 && ko.endsWith('다') && en.startsWith('to ')
function add(s: Sense) {
  const m = isVerb(s.ko, s.en) ? verbs : senses, had = m.get(s.ko) ?? []
  if (!had.some(x => x.en === s.en)) m.set(s.ko, [...had, s])
}
const lines = (raw: string) => raw.split(/\r?\n/).filter(Boolean).map(l => l.split('|'))
const lessonNo = (id: string) => (id[0] === 'M' ? Number(id.slice(1)) : 60)
const FAM: [string, string, string][] = [['하다', 'করা', 'do'], ['되다', 'হওয়া', 'be done'], ['시키다', 'করানো', 'make someone do'], ['스럽다', '-এর মতো হওয়া', 'be like'], ['받다', 'পাওয়া', 'receive'], ['당하다', '-এর শিকার হওয়া', 'suffer']]
const famGloss = (s: Pick<Sense, 'bn' | 'en'>, end: string, adj = false) => { const f = FAM.find(x => x[0] === end)!; return adj ? { bn: `${s.bn}, সেরকম হওয়া`, en: `to be (${s.en})` } : { bn: `${s.bn} ${f[1]}`, en: `to ${f[2]} (${s.en})` } }

/** Teach the splitter a word that only a text uses. Words it already knows are left alone. */
export function learn(ko: string, bn: string, en: string) {
  if (senses.has(ko) || verbs.has(ko)) return
  build()
  if (senses.has(ko) || verbs.has(ko)) return
  const s = { ko, bn, en, lesson: '', rank: 0.3 }
  add(s)
  if (isVerb(ko, en)) for (const [b, mode] of bases(ko)) index!.set(b, [...(index!.get(b) ?? []), { v: s, mode }])
}
type Entry = { v: Sense; mode: Mode }
let index: Map<string, Entry[]> | undefined
const BR = 'ㅏㅗㅑ'
const REG = { ㅂ: '입잡뽑좁집씹업접꼽넓밟', ㄷ: '닫받믿뻗쏟얻굳곧뜯돋', ㅅ: '웃벗씻솟빼앗뺏빗' }
/** The shapes a verb takes before its endings. */
function bases(ko: string): [string, Mode][] {
  const s = ko.slice(0, -1), head = s.slice(0, -1), c = s[s.length - 1], [l, v, t] = split(c), j = jamoOf(s), h = jamoOf(head), out: [string, Mode][] = []
  const prev = head ? split(head[head.length - 1])[1] : 'ㅓ', bright = BR.includes(v)
  if (c === '하') return [[j, 'V'], [h + 'ㅎㅐ', 'A'], [h + 'ㅎㅏㅇㅕ', 'A']]
  if (ko.endsWith('이르다') || ko === '푸르다') out.push([j + 'ㄹㅓ', 'A'])
  if (!t) {
    out.push([j, 'V'])
    if (/^(계시|드시|주무시|잡수시)다$/.test(ko)) out.push([h, 'E'])
    if (c === '르' && !/(따|들|치|다다)르다$/.test(ko)) { const p = split(head[head.length - 1]); out.push([jamoOf(head.slice(0, -1)) + p[0] + p[1] + 'ㄹㄹ' + (BR.includes(p[1]) ? 'ㅏ' : 'ㅓ'), 'A']) }
    else if (v === 'ㅡ') out.push([h + l + (BR.includes(prev) ? 'ㅏ' : 'ㅓ'), 'A'])
    else if (v === 'ㅗ') out.push([h + l + 'ㅘ', 'A'], [j + 'ㅇㅏ', 'A'])
    else if (v === 'ㅜ') out.push([h + l + 'ㅝ', 'A'], [j + 'ㅇㅓ', 'A'])
    else if (v === 'ㅣ') out.push([h + l + 'ㅕ', 'A'], [j + 'ㅇㅓ', 'A'])
    else if (v === 'ㅚ') out.push([h + l + 'ㅙ', 'A'], [j + 'ㅇㅓ', 'A'])
    else if ('ㅏㅓㅕㅐㅔ'.includes(v)) out.push([j, 'A'], ...('ㅐㅔ'.includes(v) ? [[j + 'ㅇㅓ', 'A'] as [string, Mode]] : []))
    else out.push([j + 'ㅇㅓ', 'A'])
    return out
  }
  const open = h + l + v
  if (t === 'ㄹ') return [[j, 'Ck'], [open, 'Cl'], [j + (bright ? 'ㅇㅏ' : 'ㅇㅓ'), 'A']]
  out.push([j, 'C'])
  if (t === 'ㅂ' && !REG.ㅂ.includes(c)) { out.push([open + 'ㅇㅜ', 'E'], [open + (/[돕곱]다$/.test(ko) ? 'ㅇㅘ' : 'ㅇㅝ'), 'A']); return out }
  if (t === 'ㅎ' && /[렇갛얗맣랗떻]다$/.test(ko)) { out.push([open, 'E'], [h + l + (/[하]얗다$/.test(ko) ? 'ㅒ' : /[허]옇다$/.test(ko) ? 'ㅖ' : 'ㅐ'), 'A']); return out }
  if (t === 'ㄷ' && (!REG.ㄷ.includes(c) || ko === '깨닫다')) { out.push([open + 'ㄹㅇㅡ', 'E'], [open + 'ㄹ' + (bright ? 'ㅇㅏ' : 'ㅇㅓ'), 'A']); if (c !== '묻') return out }
  if (t === 'ㅅ' && !REG.ㅅ.includes(c)) { out.push([open + 'ㅇㅡ', 'E'], [open + (bright ? 'ㅇㅏ' : 'ㅇㅓ'), 'A']); return out }
  out.push([j + 'ㅇㅡ', 'E'], [j + (bright ? 'ㅇㅏ' : 'ㅇㅓ'), 'A'])
  return out
}
function build() {
  if (index) return index
  index = new Map()
  lines(extraRaw).forEach(([ko, bn, en]) => add({ ko, bn, en, lesson: '', rank: -1.2 }))
  for (const i of ITEMS) {
    if (i.ko.includes(' ')) continue
    const n = lessonNo(i.lesson)
    add({ ko: i.ko, bn: i.bn, en: i.en, lesson: i.lesson, rank: n / 370 })
    for (const f of i.fam ?? []) {
      const adj = f.includes('*'), ko = f.replace('*', ''), e = FAM.find(x => ko.endsWith(x[0]))
      if (e) add({ ko, ...famGloss(i, e[0], adj), lesson: i.lesson, rank: n / 370 })
      else if (!senses.has(ko)) add({ ko, bn: `${i.bn} (সেভাবে)`, en: `${i.en} (-ly)`, lesson: i.lesson, rank: n / 370 + 0.2 })
    }
  }
  for (const vs of verbs.values()) for (const v of vs) if (v.ko !== '이다') for (const [b, mode] of bases(v.ko)) { const a = index.get(b); if (a) a.push({ v, mode }); else index.set(b, [{ v, mode }]) }
  return index
}

const cache = new Map<string, Part[][]>()
const part = (e: End): Part => ({ ko: e.pat, bn: e.bn, en: e.en, kind: 'ending' })
const vowelStart = (j: string) => !!j[1] && 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.includes(j[1])
const JOINABLE = /^(-기|-\(으\)ㅁ|-는지|-\(으\)ㄴ지|-\(으\)ㄹ지|-아\/어서|-고|-지|-게|-\(으\)면|-다고|-ㄴ\/는다고|-\(으\)라고|-자고|-\(으\)면서|-도록|-다가|-\(으\)니까|-냐고|-더라도|-\(으\)려고|-ㄴ\/는다는|-다는|-\(으\)ㄴ가|-는가|-나|-느냐|-거나|-기에|-기로)$/
/** Reads what follows a verb base. */
function endings(rem: string, mode: Mode, depth = 0): Part[][] {
  const key = `${mode}${rem}`, had = cache.get(key)
  if (had) return had
  const out: Part[][] = []
  if (depth > 4) return out
  const take = (kind: 'C' | 'E' | 'A', r: string, ok: (j: string) => boolean = () => true) => {
    const e = END[kind].get(r)
    if (e && ok(e.j)) out.push([part(e)])
    // Endings that turn the verb into a noun or join it can carry a particle: 하기도, 가서는.
    for (const x of ENDS[kind]) if (x.j && r.length > x.j.length && r.startsWith(x.j) && JOINABLE.test(x.pat) && ok(x.j)) {
      const p = r.slice(x.j.length)
      for (const q of P) if (q.j === p && (/기$|ㅁ$/.test(x.pat) || (/지$|가$|까$/.test(x.pat) ? /^(은|는|도|만|요|까지|를|을|가|이|부터|에|의)$/ : /^(은|는|도|만|요|까지|부터)$/).test(q.form))) out.push([part(x), { ko: q.pat, bn: q.bn, en: q.en, kind: 'particle' }])
      if (/기$|ㅁ$/.test(x.pat)) for (const q of P) for (const z of P) if (q.j + z.j === p) out.push([part(x), ...[q, z].map(y => ({ ko: y.pat, bn: y.bn, en: y.en, kind: 'particle' as const }))])
      if (/ㅁ$|기$/.test(x.pat) && p.startsWith('ㅇㅣ')) copula(p, false).forEach(c => out.push([part(x), ...c]))
    }
  }
  const pre = (name: string, bn: string, en: string, more: Part[][]) => more.forEach(m => out.push([{ ko: name, bn, en, kind: 'ending' }, ...m]))
  const drops = (j: string) => 'ㄴㅂㅅ'.includes(j[0]) || (j[0] === 'ㄹ' && !vowelStart(j))
  if (mode === 'A') {
    take('A', rem)
    if (rem[0] === 'ㅆ') pre('-았/었-', 'অতীত', 'past', closedStem(rem.slice(1), depth + 1))
    if (rem.startsWith('ㅈㅣ') && rem.length > 2) pre('-아/어지다', 'হয়ে যাওয়া', 'to become, to get', endings(rem.slice(2), 'V', depth + 1))
    if (rem.startsWith('ㅎㅏ')) pre('-아/어하다', 'মনে মনে অনুভব করা', 'to feel (someone does)', endings(rem.slice(2), 'V', depth + 1))
    if (rem.startsWith('ㅎㅐ')) pre('-아/어하다', 'মনে মনে অনুভব করা', 'to feel (someone does)', endings(rem.slice(2), 'A', depth + 1))
    if (rem.startsWith('ㅈㅕ')) pre('-아/어지다', 'হয়ে যাওয়া', 'to become, to get', endings(rem.slice(2), 'A', depth + 1))
  } else {
    if (mode === 'C' || mode === 'V') take('C', rem)
    if (mode === 'V' || mode === 'E') take('E', rem)
    if (mode === 'Ck') { take('C', rem, j => !'ㄴㅅ'.includes(j[0])); take('E', rem, j => !drops(j)) }
    if (mode === 'Cl') { take('C', rem, j => 'ㄴㅅ'.includes(j[0]) && !j.startsWith('ㅅㅡㅂ')); take('E', rem, drops) }
    if (mode === 'C' || mode === 'V' || mode === 'Ck') if (rem.startsWith('ㄱㅔㅆ')) pre('-겠-', 'করব; মনে হয়', 'will; I guess', closedStem(rem.slice(3), depth + 1))
    if (mode === 'V' || mode === 'E' || mode === 'Cl') {
      if (rem.startsWith('ㅅㅣ') && rem.length > 2) pre('-(으)시-', 'সম্মান', 'respect', endings(rem.slice(2), 'V', depth + 1))
      if (rem.startsWith('ㅅㅕ')) pre('-(으)시-', 'সম্মান', 'respect', endings(rem.slice(2), 'A', depth + 1))
    }
  }
  if (depth === 0) cache.set(key, out)
  return out
}
/** After past ㅆ or 겠 the stem ends in a consonant. */
function closedStem(rem: string, depth: number): Part[][] {
  return [...endings(rem, 'C', depth), ...(rem.startsWith('ㅇㅡ') ? endings(rem.slice(2), 'E', depth) : []), ...(rem.startsWith('ㅇㅓ') ? endings(rem.slice(2), 'A', depth) : [])]
}
const BE: Part = { ko: '이다', bn: 'হওয়া (হয়)', en: 'to be', kind: 'word' }
/** 이다 after a noun. After a vowel the 이 can disappear: 친구였어요, 친구지만. */
function copula(rem: string, open: boolean): Part[][] {
  const out: Part[][] = [], push = (m: Part[][], extra = BE) => m.forEach(x => out.push([extra, ...x]))
  for (const [f, [bn, en]] of Object.entries(COPULA)) { const j = jamoOf(f); if (rem === 'ㅇㅣ' + j || (open && rem === j && f !== '에요')) out.push([BE, { ko: `-(이)${f}`, bn, en, kind: 'ending' }]) }
  if (rem.startsWith('ㅇㅣ')) { push(endings(rem.slice(2), 'V')); if (rem.startsWith('ㅇㅣㅇㅓ')) push(endings(rem.slice(4), 'A')) }
  if (rem.startsWith('ㅇㅕ')) push(endings(rem.slice(2), 'A'))
  if (open && !out.length) push(endings(rem, 'V').filter(x => !/^-(\(으\)ㅁ|기|게|\(으\)나|고|네|\(으\)러|나)$/.test(x[0].ko)))
  return out
}
const asPart = (q: End): Part => ({ ko: q.pat, bn: q.bn, en: q.en, kind: 'particle' })
/** Particles after a noun, possibly several, possibly followed by 이다. */
function tail(noun: string, rem: string, depth = 0): Part[][] {
  if (!rem) return [[]]
  const out: Part[][] = [], shut = closed(noun)
  if (depth > 3) return out
  for (const q of P) {
    if (q.form.length === 1 && !isSyl(q.form)) { if (!shut && jamoOf(rem).startsWith(q.j) && jamoOf(rem) === q.j) out.push([asPart(q)]); continue }
    if (!rem.startsWith(q.form)) continue
    if (/^(은|을|과|이|이나|이랑|이라도|이라는|이라고|이란|이나마|이야말로|이든|이든지|아)$/.test(q.form) && !shut) continue
    if (/^(는|를|와|가|나|랑|라도|라는|라고|란|나마|야말로|든|든지|야)$/.test(q.form) && shut) continue
    if (/^으로/.test(q.form) && (!shut || rieul(noun))) continue
    if (/^로/.test(q.form) && shut && !rieul(noun)) continue
    if (q.form === '요' && rem.length > 1) continue
    tail(q.form, rem.slice(q.form.length), depth + 1).forEach(t => out.push([asPart(q), ...t]))
  }
  copula(jamoOf(rem), !shut).forEach(c => out.push(c))
  return out
}

const STOP = new Set('to be a an the of in on at for and or is are was with it that this one (a etc'.split(' '))
const IRR: Record<string, string> = { went: 'go', gone: 'go', came: 'come', ate: 'eat', drank: 'drink', bought: 'buy', saw: 'see', seen: 'see', did: 'do', done: 'do', gave: 'give', given: 'give', took: 'take', taken: 'take', met: 'meet', wrote: 'write', written: 'write', said: 'say', told: 'say', knew: 'know', known: 'know', felt: 'feel', got: 'get', had: 'have', has: 'have', slept: 'sleep', left: 'leave', found: 'find', lost: 'lose', made: 'make', sent: 'send', paid: 'pay', heard: 'hear', wore: 'wear', read: 'read', ran: 'run', stood: 'stand', sat: 'sit', broke: 'break', broken: 'break', grew: 'grow', rode: 'ride', thought: 'think', taught: 'teach', caught: 'catch', brought: 'bring', put: 'put', living: 'live', lives: 'live', lived: 'live', using: 'use', children: 'child', people: 'person', cooked: 'cook', worn: 'wear', chose: 'choose', forgot: 'forget', fell: 'fall', held: 'hold', kept: 'keep', built: 'build', sold: 'sell', spoke: 'speak', began: 'begin', better: 'good', best: 'good', well: 'good' }
const enWords = (t: string) => t.toLowerCase().replace(/\(.*?\)/g, '').split(/[^a-z']+/).map(w => IRR[w] ?? w).filter(w => w.length > 1 && !STOP.has(w))
const near = (a: string, b: string) => a === b || (a.length > 3 && b.length > 3 && a.slice(0, Math.max(4, Math.min(a.length, b.length) - 2)) === b.slice(0, Math.max(4, Math.min(a.length, b.length) - 2)))
  || (a.length < 5 && (b === a + 's' || b === a + 'ing' || b === a + 'ed' || b === a + 'd' || b === a + 'es'))
const bones = (t: string) => t.replace(/\(.*?\)/g, '').split(/[^\u0980-\u09ff]+/).map(w => w.replace(/[\u09be-\u09cd\u0981\u09d7]/g, '')).filter(w => w.length > 1)
interface Ctx { en: string[]; bn: string[]; lesson?: string; fix?: Fix; next?: string }
function fit(s: Pick<Sense, 'bn' | 'en' | 'lesson'>, c: Ctx) {
  let n = 0
  if (enWords(s.en).some(w => c.en.some(x => near(w, x)))) n += 1.6
  if (bones(s.bn).some(w => c.bn.some(x => x.startsWith(w) || (w.length > 2 && x.startsWith(w.slice(0, -1)))))) n += 1.2
  if (c.lesson && s.lesson === c.lesson) n += 1.5
  return n
}
const NUM = /^(?:[일이삼사오육칠팔구]?[천백십])*[일이삼사오육칠팔구]?(?:만|억)?(?:[일이삼사오육칠팔구]?[천백십])*[일이삼사오육칠팔구]?$/
const NATIVE = /^(열|스물|서른|마흔|쉰|예순|일흔|여든|아흔)(하나|한|둘|두|셋|세|넷|네|다섯|여섯|일곱|여덟|아홉)$/
const TEN = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'], ONE = [['x'], ['하나', '한'], ['둘', '두'], ['셋', '세'], ['넷', '네'], ['다섯'], ['여섯'], ['일곱'], ['여덟'], ['아홉']]
let sinoMap: Map<string, number> | undefined
function numeral(w: string): number | undefined {
  const m = NATIVE.exec(w)
  if (m) return TEN.indexOf(m[1]) * 10 + ONE.findIndex(o => o.includes(m[2]))
  if (/^[공영일이삼사오육칠팔구]$/.test(w) || !NUM.test(w)) return
  if (!sinoMap) { sinoMap = new Map(); for (let i = 1; i < 10000; i++) sinoMap.set(sino(i).replace(' ', ''), i); for (let i = 1; i < 100; i++) sinoMap.set(sino(i) + '억', i * 1e8); for (let i = 1; i < 10000; i++) sinoMap.set(sino(i * 10000).replace(' ', ''), i * 10000); for (let a = 1; a < 100; a++) for (let b = 1; b < 10; b++) sinoMap.set(sino(a * 10000 + b * 1000).replace(' ', ''), a * 10000 + b * 1000) }
  return sinoMap.get(w)
}
const word = (s: Pick<Sense, 'ko' | 'bn' | 'en'>): Part => ({ ko: s.ko, bn: s.bn, en: s.en, kind: 'word' })
const LONE = new Set(['나', '너', '저', '이', '그', '제', '내', '네', '것', '거', '게', '걸', '건', '데', '줄', '수', '적', '지', '번', '개', '명', '분', '시', '원', '년', '월', '일', '층', '잔', '집', '밥', '물', '돈', '책', '문', '방', '옷', '눈', '비', '손', '발', '몸', '말', '길', '차', '때', '날', '꿈', '빵', '술', '약', '산', '강', '봄', '형', '앞', '뒤', '옆', '위', '안', '밖', '밑', '속', '곳', '점', '꽃', '맛', '힘', '값', '땀', '표', '배', '글', '병', '컵', '불', '일'])

function analyse(w: string, c: Ctx): Hit | undefined {
  const idx = build(), hits: Hit[] = [], fixed = c.fix?.form?.[w]
  const push = (cost: number, parts: Part[], stem: number) => { if (!fixed || parts[0].ko === fixed) hits.push({ cost, parts, stem }) }
  const gloss = (s: Sense) => { const f = c.fix?.word?.[w] ?? c.fix?.word?.[s.ko]; return f ? { ...s, ...f, rank: Math.min(s.rank, 0) - 0.6 } : s }
  // Nouns, adverbs, pronouns
  for (let n = w.length; n > 0; n--) {
    const head = w.slice(0, n), rest = w.slice(n), known = senses.get(head)
    if (known) for (const raw of known) {
      const s = gloss(raw), lone = n === 1 && rest && !LONE.has(head) ? 1.2 : 0
      // 안 before a verb means "not"; with a particle or after a place it means "inside".
      if (head === '안' && (s.en === 'not') !== (!rest && !!c.next && !/[을를이가은는]$/.test(c.next))) continue
      const base = s.rank - fit(s, c) + lone + (/(요|니다)$/.test(head) && n > 2 ? 2 : 0) + (rest === '요' && n === 1 ? 1.5 : 0) - n * 0.25
      const bare = (t: Part[]) => (w === '해' && /^(주|보|드|놓|둔|두|봐|봤)/.test(c.next ?? '') ? 4 : 0) + (n === 1 && t.some(x => x.ko === '이다') && !/이|예|야|였/.test(rest) ? 2 : 0) + (/^[내제네]$/.test(head) && t.length && t[0].ko !== '이/가' && s.en !== 'four (before a counter)' ? 2.5 : 0) + (t.length > 1 && t.at(-1)!.ko === '에서' && !rest.endsWith('에서') ? 2 : 0)
      for (const t of tail(head, rest)) push(base + bare(t) + t.length + (t[0]?.ko === '하고' && verbs.has(head + '하다') ? 2 : 0) + (t.some(x => x.ko === '이다') ? 0.3 : 0), [word(s), ...t], n)
      if (rest) for (const [f] of FAM) if (!verbs.has(head + f)) for (const [b, mode] of bases(f)) { const r = jamoOf(rest); if (r.startsWith(b)) for (const e of endings(r.slice(b.length), mode)) push(base + 1.2 + e.length, [word({ ko: head + f, ...famGloss(s, f) }), ...e], n) }
    }
    // A number read out digit by digit: 공일공, 이삼사오.
    if (!known && /^[공영일이삼사오육칠팔구]+$/.test(head) && (n > 2 || head === '육')) {
      const d = [...head].map(x => (x === '공' || x === '영' ? 0 : '일이삼사오육칠팔구'.indexOf(x) + 1)), s = { ko: head, bn: d.map(x => '০১২৩৪৫৬৭৮৯'[x]).join(' '), en: d.join(' ') }
      for (const t of tail(head, rest)) push(0.6 + t.length - n * 0.25, [word(s), ...t], n)
    }
    if (!known && n > 1) {
      const v = numeral(head)
      if (v) for (const t of tail(head, rest)) push(0.4 + t.length - n * 0.25, [word({ ko: head, bn: v.toLocaleString('bn-BD'), en: v.toLocaleString('en-US') }), ...t], n)
      if (v && rest) for (let k = rest.length; k > 0; k--) for (const s of senses.get(rest.slice(0, k)) ?? []) for (const t of tail(rest.slice(0, k), rest.slice(k))) push(0.8 + t.length - (n + k) * 0.25 + s.rank * 0.3 - fit(s, c), [word({ ko: head, bn: v.toLocaleString('bn-BD'), en: v.toLocaleString('en-US') }), word(s), ...t], n + k)
    }
  }
  // Verbs and adjectives
  const j = jamoOf(w)
  for (let n = 2; n <= j.length; n++) for (const { v: raw, mode } of idx.get(j.slice(0, n)) ?? []) {
    const v = gloss(raw), stem = Math.min(w.length, v.ko.length - 1)
    if (/^(계시|드시|주무시|잡수시)다$/.test(v.ko) && mode === 'E' && !/^ㅅ[ㅔㅣ]/.test(j.slice(n))) continue
    const more = endings(j.slice(n), mode), odd = (e: Part[]) => (e[0].ko === '-(으)ㅁ' ? 1.5 : 0) + (e[0].ko === '-아/어' ? 0.4 : 0) + (e[0].ko === '-나' ? 1.5 : 0) + (/ㄴ들$/.test(e[0].ko) ? 3 : 0) + (v.ko === '날다' ? 1 : 0) - (/^(것|거|수|때|줄|뿐|만큼|텐데|겁니|때는|때마다)/.test(c.next ?? '') && e.at(-1)!.ko === '-(으)ㄹ' ? 2 : 0)
    for (const e of more) push(v.rank - fit(v, c) + e.length - n * 0.1 + (n === 2 ? 0.2 : 0) + odd(e), [word(v), ...e], stem)
    if (v.ko === '아니다') for (const [f, [bn, en]] of Object.entries(COPULA)) if (w === '아니' + f) push(-2, [word(v), { ko: `-${f}`, bn, en, kind: 'ending' }], 2)
  }
  // A number written in digits, then a counter
  const d = /^([\d,.]*\d%?)(.*)$/.exec(w)
  if (d) {
    const fig = word({ ko: d[1], bn: d[1].replace(/\d/g, x => '০১২৩৪৫৬৭৮৯'[Number(x)]), en: d[1] })
    if (!d[2]) push(0, [fig], w.length)
    for (const t of tail(d[1], d[2])) push(1 + t.length, [fig, ...t], d[1].length)
    for (let k = d[2].length; k > 0; k--) for (const s of senses.get(d[2].slice(0, k)) ?? []) for (const t of tail(d[2].slice(0, k), d[2].slice(k))) push(s.rank - fit(s, c) + t.length - k * 0.25, [fig, word(gloss(s)), ...t], d[1].length + k)
  }
  // Two words written together: 휴대폰가게
  if (!hits.length) for (let n = w.length - 1; n > 0; n--) {
    const a = senses.get(w.slice(0, n))
    if (!a) continue
    const r = w.slice(n)
    for (let k = r.length; k > 0; k--) for (const b of senses.get(r.slice(0, k)) ?? []) if (n + k > 2) for (const t of tail(r.slice(0, k), r.slice(k))) push(4 + (n === 1 ? 1 : 0) + (k === 1 ? 0.6 : 0) + t.length - fit(b, c) - fit(a[0], c), [word(a[0]), word(b), ...t], n + k)
  }
  return hits.sort((a, b) => a.cost - b.cost)[0]
}

/** Corrections for single job lessons, written like the ones in the long texts. */
const JOBFIX: Record<string, Fix> = {}
for (const b of jobFix.split(/^=/m).slice(1)) {
  const [id, ...ls] = b.trim().split(/\r?\n/), f: Fix = JOBFIX[id] = { word: {}, form: {} }
  for (const l of ls) { const [t, a, x, y] = l.split('|'); if (t === 'f') f.word![a] = { bn: x, en: y }; else f.form![a] = x }
}
const memo = new Map<string, Word[]>(), fixed = new WeakMap<Fix, Map<string, Word[]>>()
/** Split a sentence into words and explain each one. The translation helps to choose between words that look the same. */
export function explain(t: Tri, lesson?: string, fix: Fix | undefined = lesson ? JOBFIX[lesson] : undefined): Word[] {
  let store = memo
  if (fix) { store = fixed.get(fix) ?? new Map(); fixed.set(fix, store) }
  const key = `${lesson ?? ''}|${t.ko}|${t.en}`, had = store.get(key)
  if (had) return had
  const c: Ctx = { en: enWords(t.en), bn: bones(t.bn), lesson, fix }
  const one = (core: string, next?: string): Hit | undefined => {
    const will = /^겁(니다|니까)$/.exec(core)
    if (will) return { cost: 0, stem: 1, parts: [{ ko: '거', bn: '(করব) যে, হবে যে', en: '(will) thing', kind: 'word' }, BE, { ko: '-ㅂ/습니다', bn: 'হয়, করি (খুব ভদ্র)', en: 'very polite ending', kind: 'ending' }] }
    // Words quoted and then used in the sentence: "빨리"라고.
    const q = /^(.*?)([^가-힣\dA-Za-z]*["'][^가-힣]*)(.+)$/.exec(core)
    if (!q) return analyse(core, { ...c, next })
    const h = analyse(q[1], c), t = tail(q[1].at(-1)!, q[3]).sort((a, b) => a.length - b.length)[0] ?? tail('가', q[3])[0] ?? tail('각', q[3])[0]
    return h && t && { ...h, parts: [...h.parts, ...t] }
  }
  const out = t.ko.split(/\s+/).filter(Boolean).map((text, i, all): Word => {
    const core = text.replace(/^[^가-힣\dA-Za-z]+|[^가-힣\dA-Za-z%]+$/g, '')
    if (!core) return { text, core, stem: 0, parts: [], ok: true }
    if (/^[A-Za-z%\d.,:]+$/.test(core)) return { text, core, stem: core.length, parts: [{ ko: core, bn: core, en: core, kind: 'word' }], ok: true }
    const h = one(core, all[i + 1]?.replace(/[^가-힣]/g, ''))
    // The same shape in the middle of a sentence means something else: 걷다 보면, 가 보니.
    const end = h?.parts.at(-1), inner = i < all.length - 1 && !/[.?!]["']?$/.test(text)
    if (h && end?.ko === '-다' && inner) h.parts = [...h.parts.slice(0, -1), { ko: '-다(가)', bn: 'করতে করতে, মাঝপথে', en: 'while doing, then', kind: 'ending' }]
    if (h && end?.ko === '-니?' && !text.includes('?')) h.parts = [...h.parts.slice(0, -1), { ko: '-(으)니', bn: 'করে দেখি; কারণ', en: 'when I did; since', kind: 'ending' }]
    return h ? { text, core, stem: h.stem, parts: h.parts, ok: true } : { text, core, stem: core.length, parts: [], ok: false }
  })
  store.set(key, out)
  return out
}
