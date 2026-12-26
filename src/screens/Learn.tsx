import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, CalendarCheck, Check, ChevronDown, Headphones, ListChecks, Lock, MessagesSquare, PenLine, Quote, RotateCcw, SlidersHorizontal } from 'lucide-react'
import { byId, JOBS, MAIN, unitOf, UNITS, type Unit } from '../content'
import { play } from '../lib/audio'
import { daysTo, joinPlan, today } from '../lib/check'
import { lessonPlan, forSkill, shuffle, testPlan, wordPlan, type Knows } from '../lib/exercises'
import { jobWords } from '../lib/jobwords'
import { countDone, isOpen, nextLesson, gated, ABILITIES } from '../lib/progress'
import { before, bridges, dueStop, findStop, oldFor, revisionPlan, stopDone, stopOpen, stopsFor, wordsOf, type Stop as Rest } from '../lib/revise'
import { dropRun, savedRun } from '../lib/session'
import { box, dueItems, findItem, skillsOf } from '../lib/srs'
import { addXp, get, set, streak, useStore } from '../lib/store'
import type { Item, Lesson } from '../lib/types'
import { Sounds } from '../ui/Break'
import { Bird, num, Page, tt } from '../ui/kit'
import { Player } from '../ui/Player'
import { CheckChip, whenText } from './Check'
import { Focus } from './Plan'

const toneOf = (l: Lesson) => (l.kind === 'job' ? 'job' : unitOf(l.n).tone)
const jobAt = new Map(JOBS.map(j => [j.at, j]))
/** A revision stop stands after the last of its lessons. */
const restsAt = (all: Rest[]) => { const m = new Map<number, Rest[]>(); for (const v of all) { const at = v.lessons[v.lessons.length - 1].at; m.set(at, [...(m.get(at) ?? []), v]) } return m }
const inUnit = (u: Unit) => MAIN.slice(u.from - 1, u.to).flatMap(m => { const j = jobAt.get(m.n); return j ? [m, j] : [m] })

export function Learn({ go }: { go: (h: string) => void }) {
  const s = useStore(), next = nextLesson(s), due = dueItems(s).length, gate = gated(due, s), rests = useMemo(() => restsAt(stopsFor(s.way)), [s.way]), checks = today(s), rest = gate || checks.length ? undefined : dueStop(s)
  const row = next ? (next.kind === 'main' ? MAIN : JOBS) : MAIN, i = next ? row.indexOf(next) : -1
  const here = unitOf(next?.at ?? 1) ?? UNITS[0], [level, setLevel] = useState(here.level), [shown, setShown] = useState<number | undefined>(here.from)
  return (
    <div className="page">
      {checks.length > 0 && <section className="sign tone-forest">
        <div className="sign-top"><div className="sign-no"><CalendarCheck size={34} /></div>
          <div className="grow"><h1 className="bn-h">{tt('মুখস্থ টেস্ট', 'Memory test')}</h1><p className="bn">{checks.length > 1 ? tt(`আজ ${num(checks.length)}টা লেসন`, `${checks.length} lessons today`) : tt(checks[0].bn, checks[0].en)}</p><p className="small">{checks.length > 1 ? checks.map(l => tt(l.bn, l.en)).join(', ') : tt('দেখি কতটা মনে আছে', 'See how much has stayed')}</p></div>
          <div className="go"><button className="btn wide" onClick={() => go(checks.length > 1 ? 'check' : `check/${checks[0].id}`)}>{checks.length > 1 ? tt('টেস্টগুলো দেখি', 'See the tests') : s.mem[checks[0].id].weak.length ? tt('ভুল শব্দ ঠিক করি', 'Repeat missed words') : tt('টেস্ট দিই', 'Take the test')}</button></div></div>
        <div className="sign-band"><span>{s.way.hold ? tt('টেস্ট শেষ হলে নতুন লেসন', 'New lessons after the tests') : gate ? <button className="on-band" onClick={() => go('review')}>{tt('পরে করব, আগে ঝালাই', 'Later, review first')}<ArrowRight /></button> : next && <button className="on-band" onClick={() => go(`lesson/${next.id}`)}>{tt('পরে করব, আগে পরের লেসন', 'Later, next lesson first')}<ArrowRight /></button>}</span></div>
      </section>}
      {rest && <section className="sign tone-cobalt">
        <div className="sign-top"><div className="sign-no"><RotateCcw size={34} /></div>
          <div className="grow"><h1 className="bn-h">{tt(`রিভিশন ${num(rest.n)}`, `Revision ${rest.n}`)}</h1><p className="bn">{rest.lessons.length > 1 ? tt(`শেষ ${num(rest.lessons.length)}টা লেসন একসাথে`, `The last ${rest.lessons.length} lessons together`) : tt('শেষ লেসনটা আরেকবার', 'The last lesson once more')}</p><p className="small">{rest.lessons.map(l => tt(l.bn, l.en)).join(', ')}</p></div>
          <div className="go"><button className="btn wide" onClick={() => go(`revise/${rest.id}`)}>{tt('রিভিশন শুরু', 'Start revision')}</button></div></div>
        <div className="sign-band"><span>{next && <button className="on-band" onClick={() => go(`lesson/${next.id}`)}>{tt('পরে করব, আগে পরের লেসন', 'Later, next lesson first')}<ArrowRight /></button>}</span></div>
      </section>}
      {!rest && !checks.length && <section className={`sign tone-${next ? toneOf(next) : 'forest'}`}>
        <div className="sign-top">
          <div className="sign-no">{next ? next.kind === 'job' ? <BriefcaseBusiness size={34} /> : next.n : <Check size={38} />}</div>
          <div className="grow"><h1 lang="ko">{next ? next.ko : '도착!'}</h1><p className="bn">{next ? next.bn : 'সব স্টেশন শেষ!'}</p><p className="en small">{next ? next.en : 'Every station done'}</p></div>
          <div className="go">{gate ? <button className="btn wide" onClick={() => go('review')}>{tt('আগে ঝালাই করি', 'Review first')}</button> : next ? <button className="btn wide" onClick={() => go(`lesson/${next.id}`)}>{tt('লেসন শুরু', 'Start lesson')}</button> : <button className="btn wide" onClick={() => go('review')}>{tt('ঝালাই করি', 'Review')}</button>}</div>
        </div>
        <div className="sign-band"><span>{i > 0 && <><ArrowLeft /><span lang="ko">{row[i - 1].ko}</span></>}</span><span>{i >= 0 && row[i + 1] && <><span lang="ko">{row[i + 1].ko}</span><ArrowRight /></>}</span></div>
      </section>}
      {gate && <p className="note" style={{ marginTop: 14 }}>{tt(`${num(due)}টা শব্দ ঝালাইয়ের অপেক্ষায়। ${num(s.way.gate)}টার নিচে নামলে নতুন লেসন খুলবে, নাহলে পুরোনোটা ভুলে যাবে।`, `${due} words are waiting for review. New lessons open again below ${s.way.gate}, so you don't forget the old ones.`)}</p>}
      {!Object.keys(s.done).length && <p style={{ marginTop: 14 }}><button className="link" onClick={() => go('placement')}>{tt('আগে থেকে কিছু পারো? টেস্ট দিয়ে এগিয়ে যাও', 'Know some already? Take the test and skip ahead')}</button></p>}
      <div className="tools"><button onClick={() => go('way')}><SlidersHorizontal size={20} />{tt('পড়ার নিয়ম সাজাও', 'Study my way')}</button><button onClick={() => go('revise')}><ListChecks size={20} />{tt('নিজের রিভিশন বানাও', 'Build a revision')}</button></div>
      <div className="levels" role="tablist" aria-label={tt('লেভেল', 'Level')}>{[1, 2, 3, 4].map(n => { const ls = MAIN.filter(m => unitOf(m.n).level === n); return <button key={n} role="tab" aria-selected={level === n} className={level === n ? 'on' : ''} disabled={!ls.length} onClick={() => { setLevel(n); setShown(here.level === n ? here.from : undefined) }}><b>{tt(`লেভেল ${num(n)}`, `Level ${n}`)}</b><span>{num(countDone(s, ls.map(l => l.id)))} / {num(ls.length)}</span></button> })}</div>
      {UNITS.filter(u => u.level === level).map(u => {
        const ls = inUnit(u), on = shown === u.from, jobs = ls.some(l => l.kind === 'job')
        return <section className={`unit tone-${u.tone}${on ? ' open' : ''}`} key={u.from}>
          <button className="unit-head" aria-expanded={on} onClick={() => setShown(on ? undefined : u.from)}><div><h2>{tt(u.bn, u.en)}</h2><p>{tt(`লেসন ${num(u.from)} থেকে ${num(u.to)}`, `Lessons ${u.from} to ${u.to}`)}, {num(countDone(s, ls.map(l => l.id)))} / {num(ls.length)}</p></div><p className="ko" lang="ko">{u.ko}</p><ChevronDown /></button>
          {on && <><div className="line-names"><span className="m">{tt('মূল লাইন', 'Main line')}</span>{jobs && <span className="j">{tt('কাজের লাইন', 'Job line')}</span>}</div>
          <div className={`stops${jobs ? '' : ' solo'}`}>
            {MAIN.slice(u.from - 1, u.to).map((m, k) => { const j = jobAt.get(m.n); const vs = rests.get(m.n) ?? []; return [<Stop key={m.id} l={m} tone={u.tone} first={k === 0} last={m.n === u.to && !vs.length} go={go} now={!rest && !checks.length && next === m} />, j ? <Stop key={j.id} l={j} tone="job" first={j.n === 1} last={j.n === JOBS.length} go={go} now={!rest && !checks.length && next === j} /> : jobs && <span key={`${m.id}x`} />, ...vs.map(v => <RestStop key={v.id} v={v} tone={u.tone} now={rest === v} go={go} />)] })}
          </div></>}
        </section> })}
    </div>
  )
}
function Stop({ l, tone, first, last, now, go }: { l: Lesson; tone: string; first?: boolean; last?: boolean; now: boolean; go: (h: string) => void }) {
  const s = useStore(), done = !!s.done[l.id], open = isOpen(l, s)
  return <button className={`stop tone-${tone}${l.kind === 'job' ? ' job' : ''}${first ? ' first' : ''}${last ? ' last' : ''}${done ? ' done gone' : ''}${now ? ' now' : ''}`} disabled={!open} onClick={() => go(`lesson/${l.id}`)}>
    <span className="dot">{done ? <Check size={24} strokeWidth={3} /> : !open ? <Lock size={18} /> : l.kind === 'job' ? <BriefcaseBusiness size={21} /> : l.n}</span>
    <span className="txt"><b>{tt(l.bn, l.en)}</b><span lang="ko">{l.ko}</span><br /><span>{tt(l.en, l.bn)}</span>{!open && <span className="sr"> {tt('তালাবদ্ধ', 'locked')}</span>}</span></button>
}

function RestStop({ v, tone, now, go }: { v: Rest; tone: string; now: boolean; go: (h: string) => void }) {
  const s = useStore(), open = stopOpen(v, s), done = stopDone(v, s)
  return <button className={`stop rest tone-${tone}${done ? ' done' : ''}${open ? ' gone' : ''}${now ? ' now' : ''}`} disabled={!open} onClick={() => go(`revise/${v.id}`)}>
    <span className="dot">{done ? <Check size={22} strokeWidth={3} /> : <RotateCcw size={20} />}</span><span className="txt"><b>{tt(`রিভিশন ${num(v.n)}`, `Revision ${v.n}`)}</b><span>{v.lessons.map(l => tt(l.bn, l.en)).join(', ')}</span></span></button>
}

/** A few finished lessons once more, before moving on. */
export function Revise({ id, go }: { id: string; go: (h: string) => void }) {
  const v = findStop(id), s = useStore(), key = `${id}:revise`, [on, setOn] = useState(false), [res, setRes] = useState<{ score: number; xp: number }>(), next = nextLesson(s)
  const plan = useMemo(() => (v && on ? revisionPlan(v) : []), [v, on]), kept = !!savedRun(key)
  if (!v || !stopOpen(v, s)) return <Page title={tt('এই রিভিশন এখনো বন্ধ', 'This revision is still closed')} lead={tt('এর সব লেসন শেষ করলে এটা খুলবে।', 'Finish its lessons to open it.')}><button className="btn" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></Page>
  if (res) return <div className="player tone-cobalt"><div className="p-body"><div className="card stage"><Bird mood="happy" /><h1>{tt('রিভিশন শেষ!', 'Revision done!')}</h1><p style={{ fontSize: 19 }}><b>{num(Math.round(res.score * 100))}%</b> {tt('ঠিক', 'right')}, <b>{num(res.xp)}</b> XP</p>
    <p>{res.score < 0.8 ? tt('কিছু শব্দ এখনো নড়বড়ে। আরেকবার করলে পাকা হবে।', 'Some words are still shaky. One more round will fix them.') : tt('এই লেসনগুলো এখন আরও পাকা।', 'These lessons are firmer now.')}</p>
    {next && <button className="btn" autoFocus onClick={() => go(`lesson/${next.id}`)}>{tt('পরের লেসন', 'Next lesson')}: {tt(next.bn, next.en)}</button>}<button className="link" onClick={() => { setRes(undefined); setOn(false) }}>{tt('আরেকবার করি', 'Do it once more')}</button><button className="link" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div></div></div>
  if (on) return <Player plan={plan} items={v.lessons.flatMap(wordsOf)} mode="review" save={key} onExit={() => go('')} onEnd={r => { const bonus = s.prac.rev[v.id] ? 5 : 15; set(x => ({ prac: { ...x.prac, rev: { ...x.prac.rev, [v.id]: Date.now() } } })); addXp(bonus); play('done'); setRes({ score: r.score, xp: r.xp + bonus }) }} />
  return <div className="page tone-cobalt"><button className="link" onClick={() => go('')}><ArrowLeft size={18} />{tt('ম্যাপ', 'Map')}</button><h1>{tt(`রিভিশন ${num(v.n)}`, `Revision ${v.n}`)}</h1>
    <p className="lead">{tt('এই লেসনগুলোর শব্দ আগে কানে শুনবে, তারপর উত্তর, শেষে বাক্য আর একটা কথোপকথন। দুর্বল শব্দ আগে আসবে।', 'First you hear the words of these lessons, then answer, then come sentences and a talk. Weak words come first.')}</p>
    <div className="row"><button className="btn" onClick={() => setOn(true)}>{kept ? tt('যেখানে থেমেছিলে সেখান থেকে', 'Carry on where you stopped') : tt('রিভিশন শুরু', 'Start revision')}</button>{kept && <button className="btn plain" onClick={() => { dropRun(); setOn(true) }}>{tt('শুরু থেকে', 'From the start')}</button>}<button className="btn plain" onClick={() => go(`practice/loop/${v.id}`)}><Headphones size={19} />{tt('শুধু শুনি', 'Just listen')}</button></div><Focus kept={kept} />
    {v.lessons.map(l => <section className="sect" key={l.id}><h2>{tt(l.bn, l.en)}</h2><ul className="list">{wordsOf(l).map(i => <li key={i.id}><span className={`b b-${box(s.items[i.id], skillsOf(i.id))}`} /><div className="grow"><p className="ko" lang="ko">{i.ko}</p><Sounds ko={i.ko} /></div><p className="small" style={{ textAlign: 'right', maxWidth: '45%' }}>{tt(i.bn, i.en)}</p></li>)}</ul></section>)}</div>
}

/** How well a word is known already. Weak words are taught again. */
const knows = (id: string): Knows => { const i = get().items[id], b = box(i, skillsOf(id)); return i?.known ? 'once' : b === 'new' || b === 'red' || b === 'orange' ? 'new' : b === 'yellow' ? 'once' : 'solid' }
type Mode = 'intro' | 'words' | 'ready' | 'lesson' | 'test'
export function LessonScreen({ id, go }: { id: string; go: (h: string) => void }) {
  const l = byId.get(id), [mode, setMode] = useState<Mode>('intro'), [end, setEnd] = useState<{ passed: boolean; score: number; xp: number }>()
  const plan = useMemo(() => (l && mode !== 'intro' && mode !== 'ready' ? (mode === 'words' ? wordPlan(l, knows, oldFor(l, get(), Math.round(get().way.old * 0.8))) : mode === 'test' ? testPlan(l.items, l.items.length) : lessonPlan(l, i => !!get().items[i]?.known, oldFor(l, get(), get().way.old / (l.kind === 'job' ? 2 : 1)), bridges(l, get(), get().way.old ? 3 : 0))) : []), [l, mode])
  if (!l || !isOpen(l, get())) return <Page title={tt('এই স্টেশন এখনো বন্ধ', 'This station is still closed')} lead={tt('আগের লেসন শেষ করলে এটা খুলবে।', 'Finish the lesson before it to open this one.')}><button className="btn" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></Page>
  if (end) return <Finish l={l} r={end} go={go} retry={() => { setEnd(undefined); setMode('lesson') }} />
  // A job lesson teaches its words until each one is confirmed, and only then its sentences.
  const kept = (['lesson', 'words'] as const).find(m => savedRun(`${l.id}:${m}`))
  if (mode === 'intro') return <Sort l={l} kept={kept} resume={() => kept && setMode(kept)} start={m => { dropRun(); setMode(m === 'lesson' && jobWords(l).length && !get().prac.words[l.id] && wordPlan(l, knows).length ? 'words' : m) }} go={go} />
  if (mode === 'ready') return <div className="player tone-job"><div className="p-body"><div className="card stage"><Bird mood="happy" /><h1>{tt('সব শব্দ পাকা!', 'Every word confirmed!')}</h1><p>{tt('এই লেসনের সব শব্দ এখন তুমি চেনো। এবার সেগুলো দিয়ে কাজের বাক্য।', 'You know all the words of this lesson. Now use them in sentences for work.')}</p><button className="btn" autoFocus onClick={() => setMode('lesson')}>{tt('বাক্যে যাই', 'Go to the sentences')}</button><button className="link" onClick={() => go('')}>{tt('পরে করব', 'Later')}</button></div></div></div>
  if (mode === 'words') return <Player key="words" plan={plan} items={jobWords(l)} mode="lesson" save={`${l.id}:words`} onExit={() => go('')} onEnd={() => { set(s => ({ prac: { ...s.prac, words: { ...s.prac.words, [l.id]: Date.now() } } })); addXp(10); play('done'); setMode('ready') }} />
  return <Player plan={plan} items={l.items} mode={mode} save={mode === 'lesson' ? `${l.id}:lesson` : undefined} onExit={() => go('')} onEnd={r => {
    const bonus = !r.passed ? 0 : get().done[l.id] ? 5 : 20
    if (r.passed) {
      set(s => ({ done: { ...s.done, [l.id]: { score: Math.max(r.score, s.done[l.id]?.score ?? 0), at: Date.now() } } }))
      // Every word of a passed lesson enters the review plan, even ones that were skipped as known.
      set(s => ({ items: { ...Object.fromEntries(l.items.map(i => [i.id, { sk: {}, miss: 0 }])), ...s.items } }))
      joinPlan(l.id); addXp(bonus); play('done')
    }
    setEnd({ ...r, xp: r.xp + bonus })
  }} />
}
/** Quick sort before a lesson: words marked as known are checked but not taught. */
function Sort({ l, start, kept, resume, go }: { l: Lesson; start: (m: Mode) => void; kept?: Mode; resume: () => void; go: (h: string) => void }) {
  const s = useStore()
  const flip = (i: Item) => set(x => ({ items: { ...x.items, [i.id]: { ...(x.items[i.id] ?? { sk: {}, miss: 0 }), known: !x.items[i.id]?.known } } }))
  const words = jobWords(l), sure = !!s.prac.words[l.id], talk = l.dialog.some(d => d.who === 'B'), past = s.way.old ? before(l, s) : []
  const row = (i: Item) => { const k = !!s.items[i.id]?.known; return <li key={i.id}><span className={`b b-${box(s.items[i.id], skillsOf(i.id))}`} /><div className="grow"><p className="ko" lang="ko">{i.ko}</p><Sounds ko={i.ko} /></div><button className={`chip ${k ? 'on' : ''}`} aria-pressed={k} onClick={() => flip(i)}>{k && <Check size={17} />}{tt('জানি', 'I know it')}</button></li> }
  return <div className={`page tone-${toneOf(l)}`}>
    <button className="link" onClick={() => go('')}><ArrowLeft size={18} />{tt('ম্যাপ', 'Map')}</button>
    <h1>{tt(l.bn, l.en)}</h1><p className="lead">{tt(l.en, l.bn)}. {words.length ? tt('আগে শব্দ, সব পাকা হলে তারপর বাক্য। জানা জিনিসে চাপ দাও, সেগুলো আর শেখানো হবে না, শুধু যাচাই হবে।', 'Words first, and sentences once every word is confirmed. Tap what you already know. It will be checked, not taught.') : tt('যেগুলো জানো সেগুলোতে চাপ দাও। সেগুলো আর শেখানো হবে না, শুধু যাচাই করা হবে।', 'Tap the ones you already know. They will be checked, not taught.')}</p>
    {past.length > 0 && <p className="note past"><RotateCcw size={18} /><span>{tt('আগের লেসনের শব্দও এর মধ্যে ফিরে আসবে', 'Words from earlier lessons come back in this one')}: <b>{past.map(p => tt(p.bn, p.en)).join(', ')}</b></span></p>}
    <div className="row">{kept && <button className="btn" onClick={resume}>{tt('যেখানে থেমেছিলে সেখান থেকে', 'Carry on where you stopped')}</button>}<button className={`btn${kept ? ' plain' : ''}`} onClick={() => start('lesson')}>{kept ? tt('শুরু থেকে', 'From the start') : <>{words.length ? sure ? tt('বাক্য শুরু', 'Start the sentences') : tt('শব্দ শুরু', 'Start with the words') : tt('লেসন শুরু', 'Start lesson')}</>}</button>{words.length > 0 && sure && <button className="btn plain" onClick={() => start('words')}>{tt('শব্দ আবার', 'Words again')}</button>}<button className="btn plain" onClick={() => start('test')}>{tt('সব পারি, টেস্ট দিই', 'I know it all, test me')}</button></div>
    <Focus kept={!!kept} />
    {words.length > 0 && <section className="sect"><h2>{tt(`১. ${num(words.length)}টা শব্দ`, `1. ${words.length} words`)} {sure && <Check size={22} className="v-yes" aria-label={tt('পাকা', 'confirmed')} />}</h2><ul className="list">{words.map(row)}</ul></section>}
    <section className="sect">{words.length > 0 && <h2>{tt(`২. ${num(l.items.length)}টা বাক্য`, `2. ${l.items.length} sentences`)}</h2>}<ul className="list">{l.items.map(row)}</ul></section>
    <section className="sect"><h2>{tt('আলাদা করে অনুশীলন', 'Practise on its own')}</h2><div className="chips"><button className="chip" onClick={() => go(`practice/loop/${l.id}`)}><Headphones size={17} />{tt('শুধু শুনি, বারবার', 'Just listen, on repeat')}</button><button className="chip" onClick={() => go(`practice/sent/${l.id}`)}><Quote size={17} />{tt('বাক্য মুখস্থ', 'Memorise the sentences')}</button>{talk && <button className="chip" onClick={() => go(`practice/talk/${l.id}`)}><MessagesSquare size={17} />{tt('কথোপকথন', 'The talk')}</button>}<button className="chip" onClick={() => go(`practice/write/${l.id}`)}><PenLine size={17} />{tt('হাতে লেখা', 'Handwriting')}</button></div></section><CheckChip l={l} go={go} /></div>
}
function Finish({ l, r, go, retry }: { l: Lesson; r: { passed: boolean; score: number; xp: number }; go: (h: string) => void; retry: () => void }) {
  const s = useStore(), next = nextLesson(s), rest = dueStop(s), mem = s.way.check === 'off' ? undefined : s.mem[l.id]
  const opened = ABILITIES.filter(a => a.needs.includes(l.id) && a.needs.every(n => s.done[n]))
  if (!r.passed) return <div className="player tone-wine"><div className="p-body"><div className="card stage"><Bird mood="sad" /><h1>{tt('এখনো না', 'Not yet')}</h1><p>{tt('টেস্টে ৩টা ভুল হয়েছে। লেসনটা করলে সব ঠিক হয়ে যাবে।', 'Three mistakes in the test. Take the lesson and it will all make sense.')}</p><button className="btn" onClick={retry}>{tt('লেসন করি', 'Take the lesson')}</button><button className="link" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div></div></div>
  return <div className={`player tone-${toneOf(l)}`}><div className="p-body"><div className="card stage"><Bird mood="happy" /><h1>{tt('স্টেশন পার!', 'Station passed!')}</h1>
    <p style={{ fontSize: 19 }}><b>{num(Math.round(r.score * 100))}%</b> {tt('ঠিক', 'right')}, <b>{num(r.xp)}</b> XP, {tt('স্ট্রিক', 'streak')} <b>{num(streak(s))}</b> {tt('দিন', 'days')}</p>
    {opened.map(a => <p className="note" key={a.ko}>{tt('এখন তুমি পারবে', 'You can now')}: <b>{tt(a.bn, a.en)}</b></p>)}
    {mem && !mem.won && mem.due > Date.now() && <p className="small">{tt('এই লেসনের মুখস্থ টেস্ট', 'Memory test of this lesson')}: <b>{whenText(daysTo(mem))}</b></p>}
    {rest && <><p className="note">{rest.lessons.length > 1 ? tt(`${num(rest.lessons.length)}টা লেসন হলো। এবার সেগুলো একসাথে ঝালাই করলে মনে থেকে যাবে।`, `That makes ${rest.lessons.length} lessons. Go over them together and they will stay.`) : tt('এখনই একবার ঝালাই করলে মনে থেকে যাবে।', 'Go over it once now and it will stay.')}</p><button className="btn" autoFocus onClick={() => go(`revise/${rest.id}`)}>{tt(`রিভিশন ${num(rest.n)}`, `Revision ${rest.n}`)}</button></>}
    {next && <button className={rest ? 'link' : 'btn'} autoFocus={!rest} onClick={() => go(`lesson/${next.id}`)}>{tt('পরের লেসন', 'Next lesson')}: {tt(next.bn, next.en)}</button>}<button className="link" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div></div></div>
}

export function Review({ go }: { go: (h: string) => void }) {
  const s = useStore(), due = dueItems(s), [on, setOn] = useState<{ item: Item; mix?: boolean }[]>(), [res, setRes] = useState<number>()
  const plan = useMemo(() => { if (!on) return []; const d = new Map(dueItems(get()).map(x => [x.item.id, x.skill])); return on.map(({ item }) => forSkill(item, d.get(item.id) ?? (['L', 'R', 'W'] as const)[Math.floor(Math.random() * 3)])) }, [on])
  if (on && res === undefined) return <Player plan={plan} items={on.map(o => o.item)} mode="review" onExit={() => setOn(undefined)} onEnd={r => { addXp(5); play('done'); setRes(r.right) }} />
  const weak = Object.entries(s.items).filter(([, v]) => ['red', 'orange'].includes(box(v))).map(([id]) => id)
  const wrongOnes = weak.flatMap(w => { const item = findItem(w); return item ? [{ item }] : [] }).slice(0, 15)
  return <Page title={tt('ঝালাই', 'Review')} lead={tt('ভুলে যাওয়ার ঠিক আগে শব্দগুলো ফিরে আসে। প্রতিটার যে স্কিল দুর্বল, সেটাই আসবে।', 'Words come back just before you forget them, in whichever skill is weakest.')}>
    {res !== undefined && <p className="note" style={{ marginBottom: 20 }}>{tt(`শেষ! ${num(res)}টা ঠিক হয়েছে।`, `Done! ${res} right answers.`)}</p>}
    {due.length ? <div className="stage" style={{ justifyItems: 'start', textAlign: 'left' }}><p className="big-ko">{num(due.length)} <span style={{ fontSize: 20, fontWeight: 400 }}>{tt('টা শব্দ অপেক্ষায়', 'words waiting')}</span></p><button className="btn" onClick={() => { setRes(undefined); setOn(due.slice(0, s.way.batch)) }}>{tt(`${num(Math.min(s.way.batch, due.length))}টা ঝালাই করি`, `Review ${Math.min(s.way.batch, due.length)}`)}</button></div>
      : <div><p>{Object.keys(s.done).length ? tt('এখন ঝালাইয়ের কিছু নেই। কাল আবার আসবে।', 'Nothing to review now. More will come tomorrow.') : tt('প্রথম লেসন শেষ করলে শব্দগুলো এখানে আসবে।', 'Finish your first lesson and its words will appear here.')}</p><button className="btn" style={{ marginTop: 16 }} onClick={() => go('')}>{tt('লেসনে যাই', 'Go to lessons')}</button></div>}
    <section className="sect"><h2>{tt('মুখস্থ টেস্ট', 'Memory tests')}</h2><p style={{ marginBottom: 14 }}>{today(s).length ? tt(`আজ ${num(today(s).length)}টা লেসনের টেস্ট আছে।`, `${today(s).length} ${today(s).length === 1 ? 'lesson has a test' : 'lessons have tests'} today.`) : tt('শেষ করা লেসন ঠিক দিনে টেস্ট হয়ে ফিরে আসে।', 'Finished lessons come back as tests on the right days.')}</p><button className="btn plain" onClick={() => go('check')}><CalendarCheck size={20} />{tt('টেস্ট দেখি', 'See the tests')}</button></section>
    <section className="sect"><h2>{tt('নিজের রিভিশন', 'My own revision')}</h2><p style={{ marginBottom: 14 }}>{tt('কোন লেসন থেকে কোন লেসন, কতবার, কোন স্কিলে, সব নিজে বেছে নাও।', 'Choose from which lesson to which, how many times, and in which skills.')}</p><button className="btn plain" onClick={() => go('revise')}><ListChecks size={20} />{s.own.length ? tt(`আমার রিভিশন (${num(s.own.length)})`, `My revisions (${s.own.length})`) : tt('রিভিশন বানাও', 'Build a revision')}</button></section>
    <section className="sect"><h2>{tt('শুধু আমার ভুলগুলো', 'Only my mistakes')}</h2>{wrongOnes.length ? <><p style={{ marginBottom: 14 }}>{tt(`${num(weak.length)}টা শব্দ লাল বা কমলা ঘরে আছে।`, `${weak.length} words are in the red or orange box.`)}</p><button className="btn plain" onClick={() => { setRes(undefined); setOn(wrongOnes) }}>{tt('এগুলো অনুশীলন করি', 'Practise these')}</button></> : <p className="muted">{tt('লাল ঘর খালি। দারুণ!', 'The red box is empty. Nice!')}</p>}</section></Page>
}

/** Ten-lesson steps after the first course; the search doubles while answers are right, then narrows down. */
const STEPS = [5, 10, 15, 20, 25, 30, ...UNITS.filter(u => u.to > 30).map(u => u.to)].filter(n => n <= MAIN.length)
export function Placement({ go }: { go: (h: string) => void }) {
  // Everything below `lo` is known, everything from `hi` on is not. `g` is the step being tested.
  const [{ lo, hi, g }, setAt] = useState({ lo: 0, hi: STEPS.length, g: 0 }), [ended, setEnded] = useState<number>()
  const plan = useMemo(() => testPlan(shuffle(MAIN.slice(g ? STEPS[g - 1] : 0, STEPS[g]).flatMap(l => l.items)).slice(0, 24), 8), [g])
  const stop = (n: number) => {
    const ids = MAIN.slice(0, n).map(l => l.id)
    set(s => ({ done: { ...Object.fromEntries(ids.map(i => [i, { score: 0.8, at: Date.now() }])), ...s.done }, items: { ...Object.fromEntries(MAIN.slice(0, n).flatMap(l => l.items).map(i => [i.id, { sk: {}, miss: 0, known: true }])), ...s.items } })); setEnded(n)
  }
  const mark = (passed: boolean) => {
    const a = passed ? g + 1 : lo, b = passed ? hi : g
    if (a >= b) return stop(a ? STEPS[a - 1] : 0)
    setAt({ lo: a, hi: b, g: b === STEPS.length ? Math.min(b - 1, g * 2 + 1) : Math.floor((a + b) / 2) })
  }
  if (ended !== undefined) return <Page title={ended ? tt('ভালো শুরু!', 'A good start!') : tt('শুরু থেকেই ভালো', 'The start is the best place')} lead={ended ? tt(`${num(ended)}টা মূল লেসন পার হয়ে গেলে। কাজের লেসনগুলো খোলা আছে, সেগুলো বাদ দিও না।`, `You skipped ${ended} main lessons. The job lessons are open. Don't skip those.`) : tt('প্রথম লেসন থেকে শুরু করো, দ্রুতই এগোবে।', 'Begin with lesson one. You will move fast.')}><button className="btn" onClick={() => go('')}>{tt('ম্যাপে যাই', 'Go to the map')}</button></Page>
  return <Player key={g} plan={plan} items={[]} mode="test" onExit={() => stop(lo ? STEPS[lo - 1] : 0)} onEnd={r => mark(r.passed)} />
}
