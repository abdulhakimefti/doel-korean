import { useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, Lock } from 'lucide-react'
import { byId, JOBS, MAIN, UNITS } from '../content'
import { play } from '../lib/audio'
import { lessonPlan, forSkill, testPlan } from '../lib/exercises'
import { isOpen, nextLesson, REVIEW_GATE, ABILITIES } from '../lib/progress'
import { box, dueItems } from '../lib/srs'
import { addXp, get, set, streak, useStore } from '../lib/store'
import type { Item, Lesson } from '../lib/types'
import { Bird, num, Page, tt } from '../ui/kit'
import { Player } from '../ui/Player'

const toneOf = (l: Lesson) => (l.kind === 'job' ? 'job' : UNITS.find(u => l.n >= u.from && l.n <= u.to)!.tone)

export function Learn({ go }: { go: (h: string) => void }) {
  const s = useStore(), next = nextLesson(s), due = dueItems(s).length, gate = due >= REVIEW_GATE
  const row = next ? (next.kind === 'main' ? MAIN : JOBS) : MAIN, i = next ? row.indexOf(next) : -1
  return (
    <div className="page">
      <section className={`sign tone-${next ? toneOf(next) : 'forest'}`}>
        <div className="sign-top">
          <div className="sign-no">{next ? next.kind === 'job' ? <BriefcaseBusiness size={34} /> : next.n : <Check size={38} />}</div>
          <div className="grow"><h1 lang="ko">{next ? next.ko : '도착!'}</h1><p className="bn">{next ? next.bn : 'সব স্টেশন শেষ!'}</p><p className="en small">{next ? next.en : 'Every station done'}</p></div>
          <div className="go">{gate ? <button className="btn wide" onClick={() => go('review')}>{tt('আগে ঝালাই করি', 'Review first')}</button> : next ? <button className="btn wide" onClick={() => go(`lesson/${next.id}`)}>{tt('লেসন শুরু', 'Start lesson')}</button> : <button className="btn wide" onClick={() => go('review')}>{tt('ঝালাই করি', 'Review')}</button>}</div>
        </div>
        <div className="sign-band"><span>{i > 0 && <><ArrowLeft /><span lang="ko">{row[i - 1].ko}</span></>}</span><span>{i >= 0 && row[i + 1] && <><span lang="ko">{row[i + 1].ko}</span><ArrowRight /></>}</span></div>
      </section>
      {gate && <p className="note" style={{ marginTop: 14 }}>{tt(`${num(due)}টা শব্দ ঝালাইয়ের অপেক্ষায়। ${num(REVIEW_GATE)}টার নিচে নামলে নতুন লেসন খুলবে, নাহলে পুরোনোটা ভুলে যাবে।`, `${due} words are waiting for review. New lessons open again below ${REVIEW_GATE}, so you don't forget the old ones.`)}</p>}
      {!Object.keys(s.done).length && <p style={{ marginTop: 14 }}><button className="link" onClick={() => go('placement')}>{tt('আগে থেকে কিছু পারো? টেস্ট দিয়ে এগিয়ে যাও', 'Know some already? Take the test and skip ahead')}</button></p>}
      {UNITS.map((u, ui) => (
        <section className={`unit tone-${u.tone}`} key={u.ko}>
          <div className="unit-head"><div><h2>{u.bn}</h2><p>{u.en}</p></div><p className="ko" lang="ko">{u.ko}</p></div>
          <div className="line-names"><span className="m">{tt('মূল লাইন', 'Main line')}</span><span className="j">{tt('কাজের লাইন', 'Job line')}</span></div>
          <div className="stops">
            {MAIN.slice(u.from - 1, u.to).map((m, k) => [<Stop key={m.id} l={m} tone={u.tone} first={k === 0} last={k === 9} go={go} now={next === m} />, <Stop key={JOBS[m.n - 1].id} l={JOBS[m.n - 1]} tone="job" first={ui === 0 && k === 0} go={go} now={next === JOBS[m.n - 1]} />])}
            {ui === 2 && JOBS.slice(30).map((j, k) => [<span key={k} />, <Stop key={j.id} l={j} tone="job" last={k === 4} go={go} now={next === j} />])}
          </div>
        </section>))}
    </div>
  )
}
function Stop({ l, tone, first, last, now, go }: { l: Lesson; tone: string; first?: boolean; last?: boolean; now: boolean; go: (h: string) => void }) {
  const s = useStore(), done = !!s.done[l.id], open = isOpen(l, s)
  return <button className={`stop tone-${tone}${l.kind === 'job' ? ' job' : ''}${first ? ' first' : ''}${last ? ' last' : ''}${done ? ' done gone' : ''}${now ? ' now' : ''}`} disabled={!open} onClick={() => go(`lesson/${l.id}`)}>
    <span className="dot">{done ? <Check size={24} strokeWidth={3} /> : !open ? <Lock size={18} /> : l.kind === 'job' ? <BriefcaseBusiness size={21} /> : l.n}</span>
    <span className="txt"><b>{tt(l.bn, l.en)}</b><span lang="ko">{l.ko}</span><br /><span>{tt(l.en, l.bn)}</span>{!open && <span className="sr"> {tt('তালাবদ্ধ', 'locked')}</span>}</span></button>
}

export function LessonScreen({ id, go }: { id: string; go: (h: string) => void }) {
  const l = byId.get(id), [mode, setMode] = useState<'intro' | 'lesson' | 'test'>('intro'), [end, setEnd] = useState<{ passed: boolean; score: number; xp: number }>()
  const plan = useMemo(() => (l && mode !== 'intro' ? (mode === 'test' ? testPlan(l.items, l.items.length) : lessonPlan(l, i => !!get().items[i]?.known)) : []), [l, mode])
  if (!l || !isOpen(l, get())) return <Page title={tt('এই স্টেশন এখনো বন্ধ', 'This station is still closed')} lead={tt('আগের লেসন শেষ করলে এটা খুলবে।', 'Finish the lesson before it to open this one.')}><button className="btn" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></Page>
  if (end) return <Finish l={l} r={end} go={go} retry={() => { setEnd(undefined); setMode('lesson') }} />
  if (mode === 'intro') return <Sort l={l} start={setMode} go={go} />
  return <Player plan={plan} items={l.items} mode={mode} onExit={() => go('')} onEnd={r => {
    const bonus = !r.passed ? 0 : get().done[l.id] ? 5 : 20
    if (r.passed) {
      set(s => ({ done: { ...s.done, [l.id]: { score: Math.max(r.score, s.done[l.id]?.score ?? 0), at: Date.now() } } }))
      // Every word of a passed lesson enters the review plan, even ones that were skipped as known.
      set(s => ({ items: { ...Object.fromEntries(l.items.map(i => [i.id, { sk: {}, miss: 0 }])), ...s.items } }))
      addXp(bonus); play('done')
    }
    setEnd({ ...r, xp: r.xp + bonus })
  }} />
}
/** Quick sort before a lesson: words marked as known are checked but not taught. */
function Sort({ l, start, go }: { l: Lesson; start: (m: 'lesson' | 'test') => void; go: (h: string) => void }) {
  const s = useStore()
  const flip = (i: Item) => set(x => ({ items: { ...x.items, [i.id]: { ...(x.items[i.id] ?? { sk: {}, miss: 0 }), known: !x.items[i.id]?.known } } }))
  return <div className={`page tone-${toneOf(l)}`}>
    <button className="link" onClick={() => go('')}><ArrowLeft size={18} />{tt('ম্যাপ', 'Map')}</button>
    <h1>{tt(l.bn, l.en)}</h1><p className="lead">{tt(l.en, l.bn)}. {tt('যেগুলো জানো সেগুলোতে চাপ দাও। সেগুলো আর শেখানো হবে না, শুধু যাচাই করা হবে।', 'Tap the ones you already know. They will be checked, not taught.')}</p>
    <ul className="list">{l.items.map(i => { const k = !!s.items[i.id]?.known; return <li key={i.id}><span className={`b b-${box(s.items[i.id])}`} /><div className="grow"><p className="ko" lang="ko">{i.ko}</p></div><button className={`chip ${k ? 'on' : ''}`} aria-pressed={k} onClick={() => flip(i)}>{k && <Check size={17} />}{tt('জানি', 'I know it')}</button></li> })}</ul>
    <div className="row" style={{ marginTop: 26 }}><button className="btn" onClick={() => start('lesson')}>{tt('লেসন শুরু', 'Start lesson')}</button><button className="btn plain" onClick={() => start('test')}>{tt('সব পারি, টেস্ট দিই', 'I know it all, test me')}</button></div></div>
}
function Finish({ l, r, go, retry }: { l: Lesson; r: { passed: boolean; score: number; xp: number }; go: (h: string) => void; retry: () => void }) {
  const s = useStore(), next = nextLesson(s)
  const opened = ABILITIES.filter(a => a.needs.includes(l.id) && a.needs.every(n => s.done[n]))
  if (!r.passed) return <div className="player tone-wine"><div className="p-body"><div className="card stage"><Bird mood="sad" /><h1>{tt('এখনো না', 'Not yet')}</h1><p>{tt('টেস্টে ৩টা ভুল হয়েছে। লেসনটা করলে সব ঠিক হয়ে যাবে।', 'Three mistakes in the test. Take the lesson and it will all make sense.')}</p><button className="btn" onClick={retry}>{tt('লেসন করি', 'Take the lesson')}</button><button className="link" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div></div></div>
  return <div className={`player tone-${toneOf(l)}`}><div className="p-body"><div className="card stage"><Bird mood="happy" /><h1>{tt('স্টেশন পার!', 'Station passed!')}</h1>
    <p style={{ fontSize: 19 }}><b>{num(Math.round(r.score * 100))}%</b> {tt('ঠিক', 'right')}, <b>{num(r.xp)}</b> XP, {tt('স্ট্রিক', 'streak')} <b>{num(streak(s))}</b> {tt('দিন', 'days')}</p>
    {opened.map(a => <p className="note" key={a.ko}>{tt('এখন তুমি পারবে', 'You can now')}: <b>{tt(a.bn, a.en)}</b></p>)}
    {next && <button className="btn" autoFocus onClick={() => go(`lesson/${next.id}`)}>{tt('পরের লেসন', 'Next lesson')}: {tt(next.bn, next.en)}</button>}<button className="link" onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div></div></div>
}

export function Review({ go }: { go: (h: string) => void }) {
  const s = useStore(), due = dueItems(s), [on, setOn] = useState<{ item: Item; mix?: boolean }[]>(), [res, setRes] = useState<number>()
  const plan = useMemo(() => { if (!on) return []; const d = new Map(dueItems(get()).map(x => [x.item.id, x.skill])); return on.map(({ item }) => forSkill(item, d.get(item.id) ?? (['L', 'R', 'W'] as const)[Math.floor(Math.random() * 3)])) }, [on])
  if (on && res === undefined) return <Player plan={plan} items={on.map(o => o.item)} mode="review" onExit={() => setOn(undefined)} onEnd={r => { addXp(5); play('done'); setRes(r.right) }} />
  const weak = Object.entries(s.items).filter(([, v]) => ['red', 'orange'].includes(box(v))).map(([id]) => id)
  const mistakes = () => { const all = new Map(dueItems({ ...s, items: Object.fromEntries(weak.map(w => [w, { sk: {}, miss: 0 }])) }).map(x => [x.item.id, x.item])); return weak.flatMap(w => { const i = all.get(w); return i ? [{ item: i }] : [] }).slice(0, 15) }
  const wrongOnes = mistakes()
  return <Page title={tt('ঝালাই', 'Review')} lead={tt('ভুলে যাওয়ার ঠিক আগে শব্দগুলো ফিরে আসে। প্রতিটার যে স্কিল দুর্বল, সেটাই আসবে।', 'Words come back just before you forget them, in whichever skill is weakest.')}>
    {res !== undefined && <p className="note" style={{ marginBottom: 20 }}>{tt(`শেষ! ${num(res)}টা ঠিক হয়েছে।`, `Done! ${res} right answers.`)}</p>}
    {due.length ? <div className="stage" style={{ justifyItems: 'start', textAlign: 'left' }}><p className="big-ko">{num(due.length)} <span style={{ fontSize: 20, fontWeight: 400 }}>{tt('টা শব্দ অপেক্ষায়', 'words waiting')}</span></p><button className="btn" onClick={() => { setRes(undefined); setOn(due.slice(0, 20)) }}>{tt(`${num(Math.min(20, due.length))}টা ঝালাই করি`, `Review ${Math.min(20, due.length)}`)}</button></div>
      : <div><p>{Object.keys(s.done).length ? tt('এখন ঝালাইয়ের কিছু নেই। কাল আবার আসবে।', 'Nothing to review now. More will come tomorrow.') : tt('প্রথম লেসন শেষ করলে শব্দগুলো এখানে আসবে।', 'Finish your first lesson and its words will appear here.')}</p><button className="btn" style={{ marginTop: 16 }} onClick={() => go('')}>{tt('লেসনে যাই', 'Go to lessons')}</button></div>}
    <section className="sect"><h2>{tt('শুধু আমার ভুলগুলো', 'Only my mistakes')}</h2>{wrongOnes.length ? <><p style={{ marginBottom: 14 }}>{tt(`${num(weak.length)}টা শব্দ লাল বা কমলা ঘরে আছে।`, `${weak.length} words are in the red or orange box.`)}</p><button className="btn plain" onClick={() => { setRes(undefined); setOn(wrongOnes) }}>{tt('এগুলো অনুশীলন করি', 'Practise these')}</button></> : <p className="muted">{tt('লাল ঘর খালি। দারুণ!', 'The red box is empty. Nice!')}</p>}</section></Page>
}

/** Four questions per group of five lessons; stops at the first group that is not known. */
export function Placement({ go }: { go: (h: string) => void }) {
  const [g, setG] = useState(0), [ended, setEnded] = useState<number>()
  const plan = useMemo(() => testPlan(MAIN.slice(g * 5, g * 5 + 5).flatMap(l => l.items.slice(0, 6)), 8), [g])
  const stop = (n: number) => {
    const ids = MAIN.slice(0, n).map(l => l.id)
    set(s => ({ done: { ...Object.fromEntries(ids.map(i => [i, { score: 0.8, at: Date.now() }])), ...s.done }, items: { ...Object.fromEntries(MAIN.slice(0, n).flatMap(l => l.items).map(i => [i.id, { sk: {}, miss: 0, known: true }])), ...s.items } })); setEnded(n)
  }
  if (ended !== undefined) return <Page title={ended ? tt('ভালো শুরু!', 'A good start!') : tt('শুরু থেকেই ভালো', 'The start is the best place')} lead={ended ? tt(`${num(ended)}টা মূল লেসন পার হয়ে গেলে। কাজের লেসনগুলো খোলা আছে, সেগুলো বাদ দিও না।`, `You skipped ${ended} main lessons. The job lessons are open. Don't skip those.`) : tt('প্রথম লেসন থেকে শুরু করো, দ্রুতই এগোবে।', 'Begin with lesson one. You will move fast.')}><button className="btn" onClick={() => go('')}>{tt('ম্যাপে যাই', 'Go to the map')}</button></Page>
  return <Player key={g} plan={plan} items={[]} mode="test" onExit={() => stop(g * 5)} onEnd={r => { if (r.passed && g < 5) setG(g + 1); else stop((r.passed ? g + 1 : g) * 5) }} />
}
