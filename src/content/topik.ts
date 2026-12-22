import type { Choice } from '../lib/types'
import t0 from './topik0.txt?raw'
import t1 from './topik1.txt?raw'
import t2 from './topik2.txt?raw'
import t3 from './topik3.txt?raw'

/** TOPIK II practice. Every question here is our own; none is copied from a real paper. */
export type QType = 'reply' | 'act' | 'heard' | 'idea' | 'ask' | 'gram' | 'mean' | 'what' | 'read' | 'order' | 'blank' | 'head' | 'topic'
export interface Said { who: 'A' | 'B'; ko: string }
export interface TopikQ { id: string; type: QType; skill: 'L' | 'R'; ask: string; talk: Said[]; text: string; same: boolean; opts: string[]; right: number; why: Choice }
export const LISTENING: QType[] = ['reply', 'act', 'heard', 'idea', 'ask']
export const READING: QType[] = ['gram', 'mean', 'what', 'read', 'order', 'blank', 'head', 'topic']
export const TYPES: Record<QType, Choice & { tip: Choice }> = {
  reply: { bn: 'পরের কথা', en: 'What comes next', tip: { bn: 'শেষ বাক্যটাই আসল। ওটা প্রশ্ন, নাকি খবর? সেটার উত্তর খোঁজো।', en: 'The last line decides it. Is it a question or news? Look for the answer to that.' } },
  act: { bn: 'এরপর কী করবে', en: 'What they do next', tip: { bn: 'প্রশ্নে নারী না পুরুষ, আগে দেখে নাও। তারপর তার "-(으)ㄹ게요" ধরো।', en: 'Check whether it asks about the woman or the man, then catch their "-(으)ㄹ게요".' } },
  heard: { bn: 'যা শুনলে তার সাথে মিল', en: 'Matches what you heard', tip: { bn: 'শোনার আগে চারটা উত্তর পড়ে নাও। সংখ্যা, সময় আর কে করল, সেখানেই ফাঁদ।', en: 'Read the four choices first. The traps are numbers, times and who did it.' } },
  idea: { bn: 'মূল ভাবনা', en: 'Main opinion', tip: { bn: 'সে যেটা দুবার বলে, বা "그래도", "-아/어야 해요" দিয়ে বলে, সেটাই মত।', en: 'What they say twice, or with "그래도" and "-아/어야 해요", is the opinion.' } },
  ask: { bn: 'কে, কেন, কোথায়', en: 'Who, why, where', tip: { bn: 'প্রশ্নটা আগে পড়ো, তাহলে কী শুনতে হবে জানবে।', en: 'Read the question first so you know what to listen for.' } },
  gram: { bn: 'ব্যাকরণের ফাঁকা ঘর', en: 'Grammar gap', tip: { bn: 'দুই অংশের সম্পর্ক খোঁজো: কারণ, উদ্দেশ্য, নাকি উল্টো কথা?', en: 'Find the link between the two halves: reason, purpose or contrast?' } },
  mean: { bn: 'একই অর্থ', en: 'Same meaning', tip: { bn: 'ফাঁকা ঘরে বসিয়ে পুরো বাক্যটা পড়ে দেখো।', en: 'Put each choice in and read the whole sentence.' } },
  what: { bn: 'কীসের লেখা', en: 'What it is about', tip: { bn: 'দু-একটা মূল শব্দই যথেষ্ট, সব বোঝার দরকার নেই।', en: 'One or two key words are enough; you needn\'t understand it all.' } },
  read: { bn: 'লেখার সাথে মিল', en: 'Matches the text', tip: { bn: 'প্রতিটা উত্তর লেখায় খুঁজে মেলাও। আন্দাজ না, প্রমাণ।', en: 'Find each choice in the text. Look for proof, not a feeling.' } },
  order: { bn: 'সাজানো', en: 'Put in order', tip: { bn: '그래서, 하지만, 이것 দিয়ে শুরু বাক্য প্রথমে আসে না।', en: 'A sentence starting with 그래서, 하지만 or 이것 is never first.' } },
  blank: { bn: 'লেখার ফাঁকা ঘর', en: 'Gap in a text', tip: { bn: 'ফাঁকা ঘরের আগের আর পরের বাক্যেই উত্তর লুকানো।', en: 'The clue is in the sentence before or after the gap.' } },
  head: { bn: 'খবরের শিরোনাম', en: 'News headlines', tip: { bn: 'উদ্ধৃতির ভেতরের শব্দটা ভালো না খারাপ, সেটা আগে ধরো।', en: 'First decide whether the quoted word is good news or bad.' } },
  topic: { bn: 'লেখার মূল কথা', en: 'Main point of a text', tip: { bn: 'প্রথম বা শেষ বাক্য দেখো। 하지만, 그러나-র পরের কথাই বেশি জরুরি।', en: 'Check the first and last sentences. What follows 하지만 or 그러나 matters most.' } }
}
const ASK: Record<QType, string> = {
  reply: '다음을 듣고 이어질 수 있는 말로 가장 알맞은 것을 고르십시오.', act: '', heard: '들은 내용과 같은 것을 고르십시오.', idea: '', ask: '',
  gram: '(        )에 들어갈 가장 알맞은 것을 고르십시오.', mean: '밑줄 친 부분과 의미가 비슷한 것을 고르십시오.', what: '다음은 무엇에 대한 글인지 고르십시오.', read: '글의 내용과 같은 것을 고르십시오.',
  order: '다음을 순서대로 맞게 배열한 것을 고르십시오.', blank: '(        )에 들어갈 내용으로 가장 알맞은 것을 고르십시오.', head: '다음 신문 기사의 제목을 가장 잘 설명한 것을 고르십시오.', topic: '다음 글의 주제로 가장 알맞은 것을 고르십시오.'
}
/** Where the right answer sits: fixed for each question, spread evenly over the four places. */
const PLACES = [2, 0, 3, 1, 1, 3, 0, 2, 3, 1, 2, 0, 0, 2, 1, 3]
export function parseTopik(raw: string, key: string): TopikQ[] {
  let prev: TopikQ | undefined
  return raw.split(/\r?\n(?=#)/).filter(x => x.trim()).map((block, i) => {
    const [head, ...lines] = block.trim().split(/\r?\n/), [type, who] = head.slice(1).trim().split(' ') as [QType, string?]
    if (!TYPES[type]) throw new Error(`${key} ${i + 1}: type ${head}`)
    const by = who === 'w' ? '여자' : '남자', of = (k: string) => lines.filter(l => l.startsWith(`${k}|`)).map(l => l.slice(2))
    const same = lines.includes('&'), [right] = of('+'), wrong = of('-'), [bn, en] = (of('!')[0] ?? '').split('|')
    const talk = same ? prev!.talk : lines.filter(l => /^[wm]\|/.test(l)).map(l => ({ who: l[0] === 'w' ? 'A' as const : 'B' as const, ko: l.slice(2) }))
    const opts = [...wrong], place = PLACES[i % PLACES.length]
    opts.splice(place, 0, right)
    const q: TopikQ = { id: `${key}-${i + 1}`, type, skill: LISTENING.includes(type) ? 'L' : 'R', talk, text: of('t')[0] ?? '', same, opts, right: place, why: { bn, en },
      ask: of('?')[0] ?? (type === 'act' ? `${by}가 이어서 할 행동으로 가장 알맞은 것을 고르십시오.` : type === 'idea' ? `${by}의 중심 생각으로 가장 알맞은 것을 고르십시오.` : ASK[type]) }
    return prev = q
  })
}
export interface Paper { id: string; qs: TopikQ[] }
export const PAPERS_T: Paper[] = [t1, t2, t3].map((t, i) => ({ id: `p${i + 1}`, qs: parseTopik(t, `p${i + 1}`) }))
export const PRACTICE: TopikQ[] = parseTopik(t0, 'x')
