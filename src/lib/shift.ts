import { native, sino } from './korean'
export interface Dish { id: string; ko: string; bn: string; en: string; price: number; unit: '개' | '인분' | '병' | '잔' | '그릇' }
export const MENU: Dish[] = [
  { id: 'kimchi', ko: '김치찌개', bn: 'কিমচি স্ট্যু', en: 'Kimchi stew', price: 9000, unit: '개' },
  { id: 'doenjang', ko: '된장찌개', bn: 'সয়াবিন স্ট্যু', en: 'Soybean stew', price: 9000, unit: '개' },
  { id: 'bibimbap', ko: '비빔밥', bn: 'বিবিমবাপ', en: 'Bibimbap', price: 10000, unit: '그릇' },
  { id: 'bulgogi', ko: '불고기', bn: 'বুলগোগি', en: 'Bulgogi', price: 15000, unit: '인분' },
  { id: 'naengmyeon', ko: '냉면', bn: 'ঠান্ডা নুডলস', en: 'Cold noodles', price: 11000, unit: '그릇' },
  { id: 'rice', ko: '공깃밥', bn: 'ভাত', en: 'Rice', price: 1000, unit: '개' },
  { id: 'cola', ko: '콜라', bn: 'কোলা', en: 'Cola', price: 3000, unit: '병' },
  { id: 'cider', ko: '사이다', bn: 'সাইডার (লেমন সোডা)', en: 'Lemon soda', price: 3000, unit: '병' }
]
export type Ticket = Record<string, number>
export interface Order { table: number; ticket: Ticket; ko: string; total: number }
/** 인분 takes Sino-Korean numbers; the other counters take native ones. */
export const count = (d: Dish, n: number) => (d.unit === '인분' ? `${sino(n)} 인분` : `${native(n)} ${d.unit}`)
const hasFinal = (w: string) => (w.charCodeAt(w.length - 1) - 0xac00) % 28 !== 0

export function makeOrder(level: number, rnd = Math.random): Order {
  const pickN = Math.min(3, 1 + Math.floor(level / 2) + (rnd() < 0.4 ? 1 : 0)), pool = [...MENU], ticket: Ticket = {}, parts: string[] = []
  let total = 0
  for (let i = 0; i < pickN; i++) {
    const d = pool.splice(Math.floor(rnd() * pool.length), 1)[0], n = 1 + Math.floor(rnd() * Math.min(4, 2 + level))
    ticket[d.id] = n; total += d.price * n; parts.push(`${d.ko} ${count(d, n)}`)
  }
  const joined = parts.reduce((a, p, i) => (i === 0 ? p : `${a}${i === parts.length - 1 && !/인분$/.test(a) ? '하고' : ','} ${p}`))
  const start = ['', '여기요, ', '저기요, '][Math.floor(rnd() * 3)], end = [' 주세요.', '요.', ' 부탁합니다.'][Math.floor(rnd() * 3)]
  const last = joined.slice(-1)
  const tail = end === '요.' ? (hasFinal(last) ? '이요.' : '요.') : end
  return { table: 1 + Math.floor(rnd() * 8), ticket, ko: start + joined + tail, total }
}
export const sameTicket = (a: Ticket, b: Ticket) => MENU.every(d => (a[d.id] ?? 0) === (b[d.id] ?? 0))

export interface Drill { say: string; answer: string; label: { bn: string; en: string } }
export function makeDrill(rnd = Math.random): Drill {
  const r = Math.floor(rnd() * 4)
  if (r === 0) { const n = (1 + Math.floor(rnd() * 99)) * (rnd() < 0.5 ? 1000 : 500); return { say: `${sino(n)} 원`, answer: String(n), label: { bn: 'দাম কত? (ওন)', en: 'What price? (won)' } } }
  if (r === 1) { const h = 1 + Math.floor(rnd() * 12), m = Math.floor(rnd() * 12) * 5; return { say: `${native(h)} 시${m ? ` ${sino(m)} 분` : ''}`, answer: `${h}${String(m).padStart(2, '0')}`, label: { bn: 'কয়টা বাজে? (যেমন 730)', en: 'What time? (such as 730)' } } }
  if (r === 2) { const n = 1 + Math.floor(rnd() * 20); return { say: `${native(n)} 개`, answer: String(n), label: { bn: 'কয়টা?', en: 'How many?' } } }
  const n = 1 + Math.floor(rnd() * 30); return { say: `${sino(n)} 번 테이블`, answer: String(n), label: { bn: 'কত নম্বর টেবিল?', en: 'Which table number?' } }
}
