import { MAIN } from '../content'
import type { Word } from './parse'

/** Grammar that spans two words, or an ending worth its own note. `a` looks at the last ending of a word, `b` at the base of the next word. */
export interface Note { pat: string; bn: string; en: string; lesson?: number }
type Rule = [a: RegExp, b: RegExp | undefined, pat: string, bn: string, en: string]
const R: Rule[] = [
  [/^-고$/, /^싶다/, '-고 싶다', 'কিছু করতে চাওয়া: "করতে চাই"।', 'To want to do something.'],
  [/^-고$/, /^(있다|계시다)$/, '-고 있다', 'এখন চলছে এমন কাজ: "করছি"।', 'An action going on now.'],
  [/^-고$/, /^나(다|서)/, '-고 나서', 'কাজটা শেষ করার পর।', 'After finishing something.'],
  [/^-아\/어$/, /^있다$/, '-아/어 있다', 'কাজ শেষ, কিন্তু অবস্থাটা রয়ে গেছে: "বসে আছে", "খোলা আছে"।', 'The action is over and the state remains.'],
  [/^-아\/어$/, /^(주다|드리다|주세요|주셨|줄)/, '-아/어 주다', 'কারও জন্য কিছু করে দেওয়া। 주세요 হলে অনুরোধ: "করে দিন"।', 'To do something for someone. With 주세요 it is a request.'],
  [/^-아\/어$/, /^보다$/, '-아/어 보다', 'করে দেখা, চেষ্টা করা।', 'To try doing something.'],
  [/^-아\/어$/, /^(놓다|두다)$/, '-아/어 놓다/두다', 'আগে থেকে করে রাখা।', 'To do something and leave it ready.'],
  [/^-아\/어$/, /^버리다$/, '-아/어 버리다', 'পুরোপুরি করে ফেলা।', 'To do something completely, often with regret or relief.'],
  [/^-아\/어$/, /^(보이다)$/, '-아/어 보이다', 'দেখে মনে হওয়া।', 'To look a certain way.'],
  [/^-아\/어$/, /^(가다|오다)$/, '-아/어 가다/오다', 'ধীরে ধীরে চলতে থাকা, অথবা করে নিয়ে যাওয়া বা আসা।', 'To go on doing over time, or do and go or come.'],
  [/^-아\/어야$/, /^(하다|되다)/, '-아/어야 하다/되다', 'করতেই হবে।', 'To have to do something.'],
  [/^-아\/어도$/, /^(되다|괜찮다)/, '-아/어도 되다', 'করলেও চলে, অনুমতি আছে।', 'It is okay to do it.'],
  [/^-\(으\)면$/, /^안$|^안되다/, '-(으)면 안 되다', 'করা যাবে না, নিষেধ।', 'You must not do it.'],
  [/^-\(으\)면$/, /^(좋다|좋겠|하다)/, '-(으)면 좋겠다', 'হলে ভালো হতো: ইচ্ছা বা আশা।', 'I wish, I hope.'],
  [/^-\(으\)ㄹ$/, /^수$/, '-(으)ㄹ 수 있다/없다', 'করতে পারা বা না পারা; সম্ভব বা অসম্ভব।', 'Can or cannot; possible or not.'],
  [/^-\(으\)ㄹ$/, /^(거|것|게)$/, '-(으)ㄹ 거예요/것이다', 'ভবিষ্যৎ পরিকল্পনা বা ধারণা: "করব", "হবে মনে হয়"।', 'A plan or a guess about the future.'],
  [/^-\(으\)ㄹ$/, /^때$/, '-(으)ㄹ 때', 'যখন।', 'When.'],
  [/^-\(으\)ㄹ$/, /^줄$/, '-(으)ㄹ 줄 알다/모르다', 'কীভাবে করতে হয় জানা বা না জানা।', 'To know or not know how to.'],
  [/^-\(으\)ㄹ$/, /^뿐/, '-(으)ㄹ 뿐(만 아니라)', 'শুধু এটুকুই; 만 아니라 থাকলে "শুধু তাই নয়, আরও"।', 'Only; with 만 아니라, not only but also.'],
  [/^-\(으\)ㄹ$/, /^만하다/, '-(으)ㄹ 만하다', 'করার মতো, যোগ্য।', 'To be worth doing.'],
  [/^-\(으\)ㄹ$/, /^필요/, '-(으)ㄹ 필요가 있다/없다', 'করার দরকার আছে বা নেই।', 'There is a need, or no need, to.'],
  [/^-\(으\)ㄹ$/, /^(텐데|테)/, '-(으)ㄹ 텐데', 'হওয়ার কথা, তবে...', 'It would be, but or so.'],
  [/^-\(으\)ㄹ까$/, /^(보다|봐)/, '-(으)ㄹ까 봐', 'এমন হবে ভেবে ভয় বা চিন্তা।', 'For fear that.'],
  [/^-\(으\)ㄹ까$/, /^하다/, '-(으)ㄹ까 하다', 'করব কি না ভাবছি।', 'To be thinking of doing.'],
  [/^-(\(으\)ㄴ|는)$/, /^적$/, '-(으)ㄴ 적이 있다/없다', 'জীবনে কখনো করার অভিজ্ঞতা আছে বা নেই।', 'To have, or not have, done it before.'],
  [/^-(\(으\)ㄴ|는)$/, /^(것|거|게|걸|건)$/, '-(으)ㄴ/는 것', 'ক্রিয়াকে বিশেষ্য করে: "করা", "যা করি"।', 'Turns a verb into a noun: doing, what one does.'],
  [/^-\(으\)ㄴ$/, /^(후|뒤|다음)$/, '-(으)ㄴ 후에', 'করার পরে।', 'After doing.'],
  [/^-\(으\)ㄴ$/, /^지$/, '-(으)ㄴ 지', 'করার পর কত সময় হলো।', 'Time passed since doing.'],
  [/^-는$/, /^동안/, '-는 동안', 'যতক্ষণ করছে, সেই সময়ে।', 'While doing.'],
  [/^-는$/, /^중/, '-는 중이다', 'ঠিক এখন করার মাঝখানে।', 'In the middle of doing.'],
  [/^-는$/, /^길/, '-는 길에', 'যাওয়ার বা আসার পথে।', 'On the way to or from.'],
  [/^-는$/, /^대로/, '-는 대로', 'যেমন করে; করার সাথে সাথে।', 'As one does; as soon as.'],
  [/^-(\(으\)ㄴ|는)$/, /^편/, '-(으)ㄴ/는 편이다', 'মোটামুটি এমনই।', 'To tend to be, to be on the ... side.'],
  [/^-(\(으\)ㄴ|는|\(으\)ㄹ)$/, /^(같다|것)$/, '-(으)ㄴ/는/(으)ㄹ 것 같다', 'মনে হয় যে।', 'It seems that.'],
  [/^-(\(으\)ㄴ|는)$/, /^반면/, '-(으)ㄴ/는 반면에', 'একদিকে এমন, কিন্তু অন্যদিকে।', 'On the other hand.'],
  [/^-(\(으\)ㄴ|는)$/, /^만큼/, '-(으)ㄴ/는 만큼', 'যতটা, ততটা; যেহেতু।', 'As much as; since.'],
  [/^-(\(으\)ㄴ|는)$/, /^데/, '-는 데', 'করার ব্যাপারে, করতে।', 'In doing, for doing.'],
  [/^-기$/, /^때문/, '-기 때문에', 'কারণে।', 'Because.'],
  [/^-기$/, /^전/, '-기 전에', 'করার আগে।', 'Before doing.'],
  [/^-기$/, /^시작/, '-기 시작하다', 'করতে শুরু করা।', 'To start doing.'],
  [/^-기$/, /^위하다|^위해/, '-기 위해서', 'করার জন্য, উদ্দেশ্যে।', 'In order to.'],
  [/^-기로$/, /^하다/, '-기로 하다', 'করার সিদ্ধান্ত নেওয়া।', 'To decide to do.'],
  [/^-지$/, /^(않다|못하다)/, '-지 않다/못하다', 'না করা; 못하다 হলে না পারা।', 'To not do; with 못하다, to be unable to.'],
  [/^-지$/, /^말다/, '-지 말다', 'করবেন না (নিষেধ)।', "Don't do it."],
  [/^-게$/, /^되다/, '-게 되다', 'পরিস্থিতির কারণে এমন হয়ে যাওয়া।', 'To end up doing, to come to do.'],
  [/^-게$/, /^하다/, '-게 하다', 'কাউকে দিয়ে করানো বা করতে দেওয়া।', 'To make or let someone do.'],
  [/^-\(으\)려고$/, /^하다/, '-(으)려고 하다', 'করার ইচ্ছা বা পরিকল্পনা।', 'To intend to.'],
  [/^-곤$/, /^하다/, '-곤 하다', 'মাঝে মাঝেই করা।', 'To do now and then.'],
  [/^-(다고|ㄴ\/는다고|\(으\)라고|자고|냐고)$/, /^(하다|말하다|듣다|생각하다|묻다)/, '-다고/라고/자고/냐고 하다', 'অন্যের কথা জানানো: "বলল যে"।', 'Reported speech: said that, told to, suggested, asked.'],
  [/^\(으\)로$/, /^인하다/, '(으)로 인해', 'কারণে।', 'Due to.'],
  [/^에$/, /^(대하다|대해)/, '에 대해(서)', 'সম্পর্কে, নিয়ে।', 'About.'],
  [/^에$/, /^따르다/, '에 따라(서)', 'অনুযায়ী।', 'According to, depending on.'],
  [/^을\/를$/, /^위하다/, '을/를 위해(서)', 'জন্য।', 'For the sake of.'],
  [/^을\/를$/, /^통하다/, '을/를 통해(서)', 'মাধ্যমে।', 'Through, by way of.'],
  [/./, /^때문/, '때문에', 'কারণে।', 'Because of.']
]
const SINGLE = new Map<string, Note>()
for (const l of MAIN) if (l.grammar) for (const p of l.grammar.pattern.split(' · ')) { const k = p.replace(/[?\s]/g, ''); if (!SINGLE.has(k)) SINGLE.set(k, { pat: l.grammar.pattern, bn: l.grammar.bn, en: l.grammar.en, lesson: l.n }) }
/** Names used in the word table, matched to the lesson that teaches them. */
const ALIAS: Record<string, string> = { '-아/어요': '-아요/-어요', '-았/었-': '-았어요/-었어요', '은/는': '은/는', '이/가': '이/가', '을/를': '을/를', '-ㅂ/습니다': '-요/-ㅂ니다', '-아/어서': '-아서/-어서', '-(으)시-': '-(으)시-', '-(이)에요': '이에요/예요', '-(이)예요': '이에요/예요', '(으)로': '(으)로', '보다': '-보다', '처럼': '-처럼/같이', '만큼': '-만큼', '밖에': '-밖에', '마다': '-마다', '-는데': '-(으)ㄴ데/-는데', '-(으)ㄴ데': '-(으)ㄴ데/-는데', '-ㄴ/는다': '-ㄴ/는다(글말)', '-(으)ㄹ게요': '-(으)ㄹ거예요/-(으)ㄹ게요' }
const BASIC = new Set(['은/는', '이/가', '을/를', '-아/어요', '-았/었-', '-(이)에요', '-(이)예요', '-ㅂ/습니다', '에', '도', '의', '들', '이다'])

/** Grammar notes for a sentence, the less obvious ones first. */
export function notes(ws: Word[], max = 4): Note[] {
  const out: Note[] = [], used = new Set<object>(), put = (n: Note) => { if (!out.some(o => o.pat === n.pat)) out.push(n) }
  ws.forEach((w, i) => {
    const end = w.parts.at(-1), next = ws[i + 1]?.parts[0]?.ko ?? ''
    if (end && end.kind !== 'word' && next) { const r = R.find(([a, b]) => a.test(end.ko) && (!b || b.test(next))); if (r) { used.add(end); put({ pat: r[2], bn: r[3], en: r[4] }) } }
  })
  const one = (basic: boolean) => ws.forEach(w => w.parts.forEach(p => {
    if (used.has(p) || p.kind === 'word' || BASIC.has(p.ko) !== basic) return
    const k = p.ko.replace(/[?\s]/g, ''), n = SINGLE.get(ALIAS[p.ko] ?? k) ?? SINGLE.get(k)
    put(n ?? { pat: p.ko, bn: p.bn, en: p.en })
  }))
  one(false); one(true)
  return out.slice(0, max)
}
