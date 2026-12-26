import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, CalendarCheck, Check, Headphones, Pencil, Play, Plus, RotateCcw, SlidersHorizontal, Trash2 } from 'lucide-react'
import { MAIN, unitOf } from '../content'
import { play } from '../lib/audio'
import { isGraded, lessonPlan, wordPlan } from '../lib/exercises'
import { jobWords } from '../lib/jobwords'
import { nextLesson } from '../lib/progress'
import { endSitting, leftOf, linesOf, ownPlan, range, scope, sitting } from '../lib/revise'
import { dropRun, savedRun } from '../lib/session'
import { addXp, flipOpt, get, set, setWay, useStore } from '../lib/store'
import type { Item, Lesson, Skill } from '../lib/types'
import { CHOICES, OWN, styleOf, STYLES, WAY, type Own, type Style, type Way } from '../lib/way'
import { Bar, Bird, num, tt } from '../ui/kit'
import { Player } from '../ui/Player'

type Go = (h: string) => void
const SKILLS: [Skill, string, string][] = [['L', 'শোনা', 'Listening'], ['R', 'পড়া', 'Reading'], ['W', 'লেখা', 'Writing'], ['S', 'বলা', 'Speaking']]
const NAMES: Record<Style, [string, string, string, string]> = {
  light: ['হালকা', 'Light', 'ছোট লেসন, কম রিপিট', 'Short lessons, little repetition'],
  normal: ['স্বাভাবিক', 'Balanced', 'সব স্কিল সমান, ভালো রিপিট', 'All skills, good repetition'],
  deep: ['মুখস্থ', 'By heart', 'অনেক রিপিট, লম্বা লেসন', 'Lots of repetition, long lessons'],
  ear: ['কানে শুনে', 'By ear', 'বেশির ভাগ শুনে শুনে', 'Mostly by listening']
}

/** One choice out of a few, shown as a row of buttons. */
function One<T extends string | number>({ label, hint, all, v, on, show = x => (typeof x === 'number' ? num(x) : x) }: { label: string; hint?: string; all: readonly T[]; v: T; on: (x: T) => void; show?: (x: T) => ReactNode }) {
  return <div className="pick-row"><div><p className="lab">{label}</p>{hint && <p className="small muted">{hint}</p>}</div><div className="seg" role="group" aria-label={label}>{all.map(x => <button type="button" key={x} className={x === v ? 'on' : ''} aria-pressed={x === v} onClick={() => on(x)}>{show(x)}</button>)}</div></div>
}
export const Flip = ({ on, flip, children }: { on: boolean; flip: () => void; children: ReactNode }) => <button type="button" className={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={flip}>{on && <Check size={17} />}{children}</button>
const times = (n: number) => tt(`${num(n)} বার`, `${n}×`)

function StyleChips() {
  const s = useStore(), now = styleOf(s.way)
  return <div className="chips">{(Object.keys(STYLES) as Style[]).map(k => <Flip key={k} on={now === k} flip={() => setWay(STYLES[k])}>{tt(NAMES[k][0], NAMES[k][1])}</Flip>)}{!now && <span className="chip on"><Check size={17} />{tt('নিজের মতো', 'My own')}</span>}</div>
}
/** The short version, shown before a lesson. */
export function Focus({ kept }: { kept?: boolean }) {
  const s = useStore(), w = s.way
  return <div className="focus"><p className="small muted">{tt('কীভাবে পড়বে, তোমার ইচ্ছা', 'Study it your way')}</p><StyleChips />
    <p className="small">{tt(`প্রতিটা নতুন শব্দ অন্তত ${num(w.asks)} বার জিজ্ঞেস, শেখার সময় ${num(w.hear)} বার শোনা।`, `Each new word is asked at least ${w.asks} times and played ${w.hear} times when taught.`)} <a className="link" href="#/way"><SlidersHorizontal size={16} />{tt('সব নিজে সাজাই', 'Change everything')}</a></p>
    {kept && <p className="small muted">{tt('নিয়ম বদলালে "শুরু থেকে" চাপো। থেমে থাকাটা আগের নিয়মেই চলবে।', 'After a change, press "From the start". The one you stopped keeps its old rules.')}</p>}</div>
}

/** How long the next lesson would be. Old words are counted, not chosen, so this stays quick. */
function sizeOf(l: Lesson | undefined, w: Way): number {
  if (!l) return 0
  const words = jobWords(l)
  return [lessonPlan(l), ...(words.length ? [wordPlan(l)] : [])].reduce((n, p) => n + p.filter(isGraded).length, 0) + w.old
}
export function WayPage({ go, part }: { go: Go; part?: string }) {
  const s = useStore(), w = s.way, next = nextLesson(s) ?? MAIN[0], now = styleOf(w), size = useMemo(() => sizeOf(next, w), [next, w, s.opt])
  const row = <K extends keyof typeof CHOICES>(k: K, label: string, hint?: string, show?: (x: Way[K]) => ReactNode) => <One label={label} hint={hint} all={CHOICES[k] as unknown as readonly (Way[K] & (string | number))[]} v={w[k] as Way[K] & (string | number)} on={x => setWay({ [k]: x } as Partial<Way>)} show={show as never} />
  // After the app has moved the new page to its top.
  useEffect(() => { const t = setTimeout(() => part && document.getElementById(part)?.scrollIntoView({ block: 'start' }), 60); return () => clearTimeout(t) }, [part])
  const flip = (k: 'echo' | 'gram' | 'talk' | 'hold') => () => setWay({ [k]: !w[k] })
  return <div className="page tone-plum"><button className="link" onClick={() => (history.length > 1 ? history.back() : go(''))}><ArrowLeft size={18} />{tt('ফিরে যাই', 'Back')}</button><h1>{tt('পড়ার নিয়ম', 'My way')}</h1>
    <p className="lead">{tt('কতবার রিপিট, কোন স্কিলে জোর, কখন রিভিশন, সব তুমি ঠিক করবে। বদলালে সাথে সাথে সেভ হয়।', 'How much repetition, which skill, when to revise: you decide. Changes are saved at once.')}</p>
    <div className="styles">{(Object.keys(STYLES) as Style[]).map(k => <button type="button" key={k} className={now === k ? 'on' : ''} aria-pressed={now === k} onClick={() => setWay(STYLES[k])}><b>{tt(NAMES[k][0], NAMES[k][1])}</b><span>{tt(NAMES[k][2], NAMES[k][3])}</span></button>)}</div>
    <p className="note way-sum" role="status">{!now && <b>{tt('নিজের মতো সাজানো। ', 'Your own mix. ')}</b>}{tt(`এই নিয়মে "${next.bn}" লেসনে প্রায় ${num(size)}টা প্রশ্ন থাকবে।`, `This way, the lesson "${next.en}" has about ${size} questions.`)}</p>
    <section className="sect"><h2>{tt('রিপিট', 'Repetition')}</h2>
      {row('asks', tt('একটা নতুন শব্দ কতবার জিজ্ঞেস করবে', 'Times each new word is asked'), tt('এক লেসনের ভেতরে', 'Within one lesson'))}
      {row('hear', tt('শেখার সময় কতবার বাজবে', 'Times a new word is played'), tt('মাঝেরগুলো আস্তে', 'Every second time slowly'))}
      {row('after', tt('ঠিক উত্তরের পর কতবার বাজবে', 'Plays after a right answer'), tt('ভুল হলে একবার বেশি', 'Once more after a mistake'))}
      {row('group', tt('একসাথে কয়টা নতুন শব্দ', 'New words shown together'), tt('কম মানে সহজ', 'Fewer is easier'))}
    </section>
    <section className="sect"><h2>{tt('কোন স্কিলে জোর', 'Skill to focus on')}</h2>
      {row('focus', tt('কোন ধরনের প্রশ্ন বেশি আসবে', 'Which questions come most'), undefined, x => (x === 'all' ? tt('সব সমান', 'All equal') : (([, a, b]) => tt(a, b))(SKILLS.find(k => k[0] === x)!)))}</section>
    <section className="sect"><h2>{tt('লেসনে কী থাকবে', 'What lessons include')}</h2><div className="chips">
      <Flip on={w.echo} flip={flip('echo')}>{tt('শোনো আর বলো কার্ড', 'Listen-along cards')}</Flip><Flip on={w.gram} flip={flip('gram')}>{tt('গ্রামার', 'Grammar')}</Flip><Flip on={w.talk} flip={flip('talk')}>{tt('কথোপকথন', 'Dialogue')}</Flip>
      {([['write', 'টাইপ করে লেখা', 'Typing'], ['speak', 'মুখে বলা', 'Speaking'], ['trace', 'ডট ধরে হাতের লেখা', 'Tracing by hand']] as const).map(([k, a, b]) => <Flip key={k} on={s.opt[k]} flip={() => flipOpt(k)}>{tt(a, b)}</Flip>)}</div>
      {row('sents', tt('শেষে কয়টা বাক্য', 'Sentences at the end'))}
      {row('path', tt('কোন লাইনে এগোবে', 'Which lines to follow'), tt('কাজের লেসন পরে নিজেও খুলতে পারবে', 'You can still open job lessons yourself'), x => (x === 'both' ? tt('মূল + কাজ', 'Main + job') : tt('শুধু মূল', 'Main only')))}</section>
    <section className="sect"><h2>{tt('রিভিশন', 'Revision')}</h2>
      {row('every', tt('কয়টা লেসন পরপর রিভিশন', 'Revise after how many lessons'), undefined, x => (x ? num(x) : tt('বন্ধ', 'Off')))}
      {row('old', tt('নতুন লেসনে কয়টা পুরোনো শব্দ', 'Old words in each new lesson'))}
      {row('back', tt('সেগুলো কত লেসন পেছন থেকে আসবে', 'How many lessons back they come from'))}
      {row('batch', tt('এক ঝালাইয়ে কয়টা শব্দ', 'Words in one review'))}
      {row('gate', tt('কত শব্দ জমলে আগে ঝালাই', 'Review first when this many are due'), undefined, x => (x ? num(x) : tt('কখনো না', 'Never')))}
      <button className="btn plain" style={{ marginTop: 14 }} onClick={() => go('revise')}><RotateCcw size={19} />{tt('লেসন বেছে নিজের রিভিশন বানাও', 'Build a revision from chosen lessons')}</button></section>
    <section className="sect" id="tests"><h2>{tt('মুখস্থ টেস্ট', 'Memory tests')}</h2>
      {row('check', tt('কোন লেসনের টেস্ট আসবে', 'Which lessons are tested'), tt('শেষ করার পর, দিন গুনে', 'After you finish them, on set days'), x => (x === 'all' ? tt('সব নতুন লেসন', 'Every new lesson') : x === 'pick' ? tt('আমি বেছে দেব', 'Ones I choose') : tt('বন্ধ', 'Off')))}
      {w.check !== 'off' && <>{row('rounds', tt('প্রতি লেসনে কয়বার টেস্ট', 'Tests for each lesson'), tt(`${[1, 2, 7, 15, 30].slice(0, w.rounds).map(num).join(', ')} দিন পরপর`, `After gaps of ${[1, 2, 7, 15, 30].slice(0, w.rounds).join(', ')} days`))}
      {row('full', tt('কত পেলে পাস', 'Mark needed'), tt('কম পেলে ভুল শব্দ আবার, টেস্ট কাল আবার', 'Below it: repeat the missed words, same test tomorrow'), x => `${num(x)}%`)}
      {row('most', tt('দিনে সর্বোচ্চ কয়টা টেস্ট', 'Most tests in a day'), undefined, x => (x ? num(x) : tt('সব', 'All')))}
      <div className="pick-row"><div><p className="lab">{tt('নতুন লেসনের আগে', 'Before new lessons')}</p><p className="small muted">{tt('চালু করলে টেস্ট শেষ না করে মূল পাতা থেকে এগোনো যাবে না', 'When on, the home page waits until the tests are done')}</p></div><div className="chips"><Flip on={w.hold} flip={flip('hold')}>{tt('আগে টেস্ট, পরে নতুন লেসন', 'Tests first, then new lessons')}</Flip></div></div></>}
      <button className="btn plain" style={{ marginTop: 14 }} onClick={() => go('check')}><CalendarCheck size={19} />{tt('আমার টেস্ট দেখি', 'See my tests')}</button></section>
    <section className="sect"><h2>{tt('নিয়ম আর লক্ষ্য', 'Rules and goal')}</h2>
      {row('lives', tt('লেসনে কয়টা লাইফ', 'Lives in a lesson'), tt('ছাড়া দিলেও ভুলগুলো ফিরে আসবে', 'Without lives, mistakes still come back'), x => (x ? num(x) : tt('লাইফ ছাড়া', 'No lives')))}
      {row('pass', tt('পাস করতে কত লাগবে', 'Needed to pass'), undefined, x => `${num(x)}%`)}
      <One label={tt('দিনে কত XP', 'XP a day')} all={[50, 100, 200, 400, 800]} v={s.goal} on={goal => set({ goal })} /></section>
    <section className="sect"><h2>{tt('কণ্ঠ', 'Voice')}</h2>
      <One label={tt('কণ্ঠের গতি', 'Voice speed')} all={[0.6, 0.7, 0.8, 0.9, 1, 1.1, 1.2]} v={s.rate} on={rate => set({ rate })} show={x => `${num(x)}x`} />
      {row('loop', tt('"শুধু শুনি"-তে প্রতি শব্দ কতবার', 'Plays of each word in "Just listen"'))}
      {row('pause', tt('মাঝে কত সেকেন্ড চুপ', 'Seconds of silence between'), tt('এই ফাঁকে তুমি বলবে', 'Time for you to say it'))}</section>
    <div className="sect"><button className="link" onClick={() => { setWay(WAY); set({ goal: 100, rate: 0.9 }) }}>{tt('সব আগের মতো করে দাও', 'Put everything back to normal')}</button></div></div>
}

/* A revision of one's own */
export const titleOf = (l: Lesson) => (l.kind === 'main' ? `${num(l.n)}. ${tt(l.bn, l.en)}` : `${l.id}. ${tt(l.bn, l.en)}`)
const label = (o: Pick<Own, 'line' | 'from' | 'to'>) => { const ls = range(o), a = ls[0], b = ls.at(-1); return !a || !b ? '' : a === b ? titleOf(a) : tt(`${titleOf(a)} থেকে ${titleOf(b)}`, `${titleOf(a)} to ${titleOf(b)}`) }
const blank = (): Own => { const ls = linesOf('both'); return { id: `own${Date.now()}`, name: '', line: 'both', from: ls.at(-5)?.id ?? ls[0]?.id ?? '', to: ls.at(-1)?.id ?? '', off: [], which: 'all', order: 'weak', size: 20, times: 3, ask: ['L', 'R', 'W'], sents: 6, talk: true, gram: false, echo: true, seen: [], rounds: 0, at: 0 } }

export function Revisions({ go }: { go: Go }) {
  const s = useStore(), [form, setForm] = useState<Own>(), any = linesOf('both', s).length > 0
  if (form) return <Maker o={form} close={() => setForm(undefined)} go={go} />
  return <div className="page tone-cobalt"><button className="link" onClick={() => go('review')}><ArrowLeft size={18} />{tt('ঝালাই', 'Review')}</button><h1>{tt('নিজের রিভিশন', 'My revisions')}</h1>
    <p className="lead">{tt('যে লেসন থেকে যে লেসন পর্যন্ত চাও, বেছে নাও। বড় হলে কয়েক পর্বে ভাগ হবে, আর প্রতি পর্বের পর হিসাব থেকে যাবে।', 'Choose from any lesson to any other. A big one is split into sittings, and it remembers where you are.')}</p>
    {!any ? <><p className="note" style={{ marginBottom: 18 }}>{tt('আগে অন্তত একটা লেসন শেষ করো। তারপর এখানে রিভিশন বানাতে পারবে।', 'Finish at least one lesson first. Then you can build a revision here.')}</p><button className="btn" onClick={() => go('')}>{tt('লেসনে যাই', 'Go to lessons')}</button></>
      : <button className="btn" onClick={() => setForm(blank())}><Plus size={20} />{tt('নতুন রিভিশন বানাও', 'Build a new revision')}</button>}
    {s.own.length > 0 && <ul className="own-list">{s.own.map(o => <Card key={o.id} o={o} go={go} edit={() => setForm(o)} />)}</ul>}</div>
}
function Card({ o, go, edit }: { o: Own; go: Go; edit: () => void }) {
  const s = useStore(), left = useMemo(() => leftOf(o, s).length, [o, s.items, s.done]), [sure, setSure] = useState(false), all = left + o.seen.length, name = o.name || label(o)
  return <li><div className="grow"><h2>{name}</h2><p className="small muted">{o.name && <>{label(o)}. </>}{o.which === 'weak' ? tt('শুধু দুর্বল শব্দ', 'Weak words only') : o.which === 'due' ? tt('শুধু ঝালাই বাকি শব্দ', 'Due words only') : tt('সব শব্দ', 'All words')}{o.rounds > 0 && tt(`, ${num(o.rounds)} বার শেষ`, `, finished ${times(o.rounds)}`)}</p>
    <Bar v={all ? o.seen.length / all : 0} label={name} /><p className="small">{left ? tt(`${num(left)}টা শব্দ বাকি, ${num(Math.ceil(left / o.size))} পর্ব`, `${left} words left, ${Math.ceil(left / o.size)} ${left > o.size ? 'sittings' : 'sitting'}`) : tt('এখন করার মতো শব্দ নেই', 'No words to do now')}</p></div>
    <div className="row"><button className="btn" disabled={!left} onClick={() => go(`revise/${o.id}`)}><Play size={18} />{o.seen.length || savedRun(o.id) ? tt('চালিয়ে যাই', 'Carry on') : tt('শুরু', 'Start')}</button><button className="btn plain" disabled={!left} onClick={() => go(`practice/loop/${o.id}`)}><Headphones size={18} />{tt('শুধু শুনি', 'Just listen')}</button>
      {sure ? <><button className="btn bad" onClick={() => { if (savedRun(o.id)) dropRun(); set(x => ({ own: x.own.filter(y => y.id !== o.id) })) }}>{tt('মুছে ফেলো', 'Delete it')}</button><button className="link" onClick={() => setSure(false)}>{tt('না, থাক', 'Keep it')}</button></>
        : <><button className="icon" aria-label={tt(`${name}: বদলাও`, `Change ${name}`)} onClick={edit}><Pencil size={19} /></button><button className="icon" aria-label={tt(`${name}: মুছো`, `Delete ${name}`)} onClick={() => setSure(true)}><Trash2 size={19} /></button></>}</div></li>
}

/** The lessons of a line in groups, so that a list of hundreds can still be searched by eye. */
export function LessonSelect({ id, name, ls, v, on }: { id: string; name: string; ls: Lesson[]; v: string; on: (x: string) => void }) {
  const groups = useMemo(() => { const m = new Map<string, Lesson[]>(); for (const l of ls) { const u = unitOf(l.at), k = tt(`লেভেল ${num(u.level)}: ${u.bn}`, `Level ${u.level}: ${u.en}`); m.set(k, [...(m.get(k) ?? []), l]) } return [...m] }, [ls])
  return <div className="grow"><label className="lab" htmlFor={id}>{name}</label><select id={id} className="field" value={v} onChange={e => on(e.target.value)}>{groups.map(([k, list]) => <optgroup key={k} label={k}>{list.map(l => <option key={l.id} value={l.id}>{titleOf(l)}</option>)}</optgroup>)}</select></div>
}
function Maker({ o: first, close, go }: { o: Own; close: () => void; go: Go }) {
  const s = useStore(), [o, setO] = useState(first), up = (p: Partial<Own>) => setO(x => ({ ...x, ...p })), ls = linesOf(o.line, s), chosen = range(o, s), on = scope(o, s)
  const words = useMemo(() => leftOf({ ...o, seen: [] }, s).length, [o, s.items, s.done])
  const size = useMemo(() => ownPlan(o, sitting({ ...o, seen: [] })).filter(isGraded).length, [o]), old = s.own.some(x => x.id === o.id)
  const span = (list: Lesson[]) => list.length && up({ from: list[0].id, to: list.at(-1)!.id, off: [] })
  const line = (l: Own['line']) => { const list = linesOf(l, s); up({ line: l, from: list.at(-5)?.id ?? list[0]?.id ?? '', to: list.at(-1)?.id ?? '', off: [] }) }
  const newest = ls.at(-1), unit = newest && unitOf(newest.at), inUnit = ls.filter(l => unitOf(l.at) === unit), inLevel = ls.filter(l => unitOf(l.at).level === unit?.level)
  // Other lessons or other words make another revision, so its count starts again.
  const save = () => {
    const same = (['line', 'from', 'to', 'which'] as const).every(k => o[k] === first[k]) && o.off.join() === first.off.join(), kept = { ...o, name: o.name.trim(), ...(same ? {} : { seen: [], rounds: 0 }) }
    if (savedRun(o.id)) dropRun()
    set(x => ({ own: old ? x.own.map(y => (y.id === o.id ? kept : y)) : [kept, ...x.own] }))
  }
  const quick: [string, Lesson[]][] = [[tt('শেষ ৩টা', 'Last 3'), ls.slice(-3)], [tt('শেষ ৫টা', 'Last 5'), ls.slice(-5)], [tt('শেষ ১০টা', 'Last 10'), ls.slice(-10)], [tt('শেষ ২০টা', 'Last 20'), ls.slice(-20)], [tt('এই ধাপ', 'This unit'), inUnit], [tt('এই লেভেল', 'This level'), inLevel], [tt('শুরু থেকে সব', 'Everything'), ls]]
  return <div className="page tone-cobalt"><button className="link" onClick={close}><ArrowLeft size={18} />{tt('আমার রিভিশন', 'My revisions')}</button><h1>{old ? tt('রিভিশন বদলাও', 'Change this revision') : tt('রিভিশন বানাও', 'Build a revision')}</h1>
    <section className="sect" style={{ marginTop: 20 }}><h2>{tt('কোন লেসন', 'Which lessons')}</h2>
      <One label={tt('লাইন', 'Line')} all={OWN.line.filter(l => linesOf(l, s).length)} v={o.line} on={line} show={x => (x === 'both' ? tt('দুটোই', 'Both') : x === 'main' ? tt('মূল লেসন', 'Main lessons') : tt('কাজের লেসন', 'Job lessons'))} />
      <div className="chips quick">{quick.map(([t, list]) => { const hit = !o.off.length && chosen.length === list.length && chosen[0] === list[0]; return <button type="button" key={t} className={`chip ${hit ? 'on' : ''}`} aria-pressed={hit} onClick={() => span(list)}>{t}</button> })}</div>
      <div className="from-to"><LessonSelect id="rf" name={tt('এই লেসন থেকে', 'From this lesson')} ls={ls} v={o.from} on={from => up({ from, off: [] })} /><ArrowRight aria-hidden /><LessonSelect id="rt" name={tt('এই লেসন পর্যন্ত', 'To this lesson')} ls={ls} v={o.to} on={to => up({ to, off: [] })} /></div>
      {chosen.length > 1 && <details className="det"><summary>{tt(`মাঝের কিছু বাদ দাও (${num(on.length)} / ${num(chosen.length)} নেওয়া)`, `Leave some out (${on.length} of ${chosen.length} taken)`)}</summary><div className="chips pick-list">{chosen.map(l => { const yes = !o.off.includes(l.id); return <Flip key={l.id} on={yes} flip={() => up({ off: yes ? [...o.off, l.id] : o.off.filter(x => x !== l.id) })}>{titleOf(l)}</Flip> })}</div></details>}</section>
    <section className="sect"><h2>{tt('কোন শব্দ', 'Which words')}</h2>
      <One label={tt('শব্দ', 'Words')} all={OWN.which} v={o.which} on={which => up({ which })} show={x => (x === 'all' ? tt('সব', 'All') : x === 'weak' ? tt('শুধু দুর্বল', 'Weak only') : tt('ঝালাই বাকি', 'Due only'))} />
      <One label={tt('কোনটা আগে', 'What comes first')} all={OWN.order} v={o.order} on={order => up({ order })} show={x => (x === 'weak' ? tt('দুর্বল আগে', 'Weak first') : x === 'order' ? tt('লেসনের ক্রমে', 'Lesson order') : tt('এলোমেলো', 'Mixed'))} /></section>
    <section className="sect"><h2>{tt('কীভাবে', 'How')}</h2>
      <One label={tt('প্রতিটা শব্দ কতবার', 'Times each word is asked')} all={OWN.times} v={o.times} on={n => up({ times: n })} />
      <One label={tt('এক পর্বে কয়টা শব্দ', 'Words in one sitting')} all={OWN.size} v={o.size} on={n => up({ size: n })} />
      <div className="pick-row"><p className="lab">{tt('কোন স্কিলে', 'Skills')}</p><div className="chips">{SKILLS.map(([k, a, b]) => <Flip key={k} on={o.ask.includes(k)} flip={() => { const ask = SKILLS.map(x => x[0]).filter(x => (x === k ? !o.ask.includes(k) : o.ask.includes(x))); if (ask.length) up({ ask }) }}>{tt(a, b)}</Flip>)}</div></div>
      <One label={tt('প্রতি পর্বে কয়টা বাক্য', 'Sentences in each sitting')} all={OWN.sents} v={o.sents} on={n => up({ sents: n })} />
      <div className="pick-row"><p className="lab">{tt('আর কী থাকবে', 'Also include')}</p><div className="chips"><Flip on={o.echo} flip={() => up({ echo: !o.echo })}>{tt('শোনো আর বলো কার্ড', 'Listen-along cards')}</Flip><Flip on={o.talk} flip={() => up({ talk: !o.talk })}>{tt('কথোপকথন', 'Dialogue')}</Flip><Flip on={o.gram} flip={() => up({ gram: !o.gram })}>{tt('গ্রামার', 'Grammar')}</Flip></div></div>
      <div className="pick-row"><label className="lab" htmlFor="rn">{tt('নাম (না দিলেও চলে)', 'Name (optional)')}</label><input id="rn" className="field" maxLength={40} value={o.name} placeholder={label(o)} onChange={e => up({ name: e.target.value })} autoComplete="off" /></div></section>
    <div className="make-foot"><p role="status">{words ? tt(`${num(on.length)}টা লেসন, ${num(words)}টা শব্দ, ${num(Math.ceil(words / o.size))} পর্ব। এক পর্বে প্রায় ${num(size)}টা প্রশ্ন।`, `${on.length} ${on.length === 1 ? 'lesson' : 'lessons'}, ${words} words, ${Math.ceil(words / o.size)} ${words > o.size ? 'sittings' : 'sitting'}. About ${size} questions in a sitting.`) : on.length ? tt('এই লেসনগুলোতে এমন শব্দ এখন নেই।', 'These lessons have no such words now.') : tt('অন্তত একটা লেসন রাখো।', 'Keep at least one lesson.')}</p>
      <div className="row"><button className="btn" disabled={!words} onClick={() => { save(); go(`revise/${o.id}`) }}>{tt('সেভ করে শুরু', 'Save and start')}</button><button className="btn plain" disabled={!on.length} onClick={() => { save(); close() }}>{tt('শুধু সেভ', 'Only save')}</button></div></div></div>
}
/** One sitting of a revision the learner made. */
export function OwnRevise({ id, go }: { id: string; go: Go }) {
  const s = useStore(), o = s.own.find(x => x.id === id), [turn, setTurn] = useState(0), [res, setRes] = useState<{ score: number; xp: number; full: boolean }>()
  // A sitting that was left half done keeps its own words, even if the list would now be another one.
  const now = useMemo(() => { const x = get().own.find(y => y.id === id), run = savedRun(id), words: Item[] = run ? run.s.items : x ? sitting(x) : []; return { words, plan: x && !run ? ownPlan(x, words) : [] } }, [id, turn])
  const left = o ? leftOf(o, s).length : 0
  if (!o || (!now.words.length && !res)) return <div className="page tone-cobalt"><h1>{tt('এখানে করার মতো শব্দ নেই', 'No words to do here')}</h1><p className="lead">{tt('অন্য লেসন বেছে নাও, বা সব শব্দ দিয়ে রিভিশন বানাও।', 'Choose other lessons, or build it with all words.')}</p><button className="btn" onClick={() => go('revise')}>{tt('আমার রিভিশন', 'My revisions')}</button></div>
  if (res) return <div className="player tone-cobalt"><div className="p-body"><div className="card stage"><Bird mood="happy" /><h1>{res.full ? tt('পুরো রিভিশন শেষ!', 'The whole revision is done!') : tt('পর্ব শেষ!', 'Sitting done!')}</h1><p style={{ fontSize: 19 }}><b>{num(Math.round(res.score * 100))}%</b> {tt('ঠিক', 'right')}, <b>{num(res.xp)}</b> XP</p>
    {!res.full && <><Bar v={o.seen.length / (o.seen.length + left)} label={tt('অগ্রগতি', 'Progress')} /><p>{tt(`আর ${num(left)}টা শব্দ, ${num(Math.ceil(left / o.size))} পর্ব বাকি।`, `${left} words and ${Math.ceil(left / o.size)} ${left > o.size ? 'sittings' : 'sitting'} to go.`)}</p></>}
    {left > 0 && <button className={res.full ? 'link' : 'btn'} autoFocus={!res.full} onClick={() => { setRes(undefined); setTurn(turn + 1) }}>{res.full ? tt('আবার প্রথম থেকে', 'Once more from the start') : tt('পরের পর্ব', 'Next sitting')}</button>}<button className={res.full ? 'btn' : 'link'} onClick={() => go('revise')}>{tt('আমার রিভিশন', 'My revisions')}</button></div></div></div>
  return <Player key={turn} plan={now.plan} items={now.words} mode="review" save={id} onExit={() => go('revise')} onEnd={r => { const full = endSitting(id, now.words); addXp(full ? 15 : 5); play('done'); setRes({ score: r.score, xp: r.xp + (full ? 15 : 5), full }) }} />
}
