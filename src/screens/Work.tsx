import { Explain, Gloss } from '../ui/Break'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Check, CircleHelp, Lock, Mic, Minus, Plus, RotateCcw, Send } from 'lucide-react'
import { JOBS, JOB_TAGS } from '../content'
import { MISSIONS } from '../content/missions'
import { CHECKED, COURSES, JOB_RULES, PAPERS, SOURCES } from '../content/student'
import { canListen, hasKorean, hush, kitchenNoise, listen, play, speak } from '../lib/audio'
import { norm } from '../lib/korean'
import { ABILITIES, countDone, READY, readiness } from '../lib/progress'
import { makeDrill, makeOrder, MENU, sameTicket, type Ticket } from '../lib/shift'
import { addXp, dayKey, set, useStore, weekStart } from '../lib/store'
import type { Item } from '../lib/types'
import { Bar, Bird, Both, num, Page, Say, tt } from '../ui/kit'
import { Keyboard } from '../ui/Keyboard'

type Go = { go: (h: string) => void }
const passes = (days?: string[]) => new Set(days).size

export function Work({ go }: Go) {
  const s = useStore()
  return <Page title={tt('কাজের জন্য কতটা তৈরি?', 'How job-ready are you?')} lead={tt('লেসন শেষ করলে ৭০% পর্যন্ত ওঠে। বাকি ৩০% আসে কথা বলে পাস করলে, দুই আলাদা দিনে।', 'Lessons take you to 70%. The other 30% comes from passing real talks on two different days.')}>
    <div className="ready">{READY.slice(0, 2).map((r, i) => { const v = readiness(r, s); return <div key={r.id} className={i ? 'tone-cobalt' : 'tone-wine'}><p className="pct">{num(v)}%</p><h3>{tt(r.bn, r.en)}</h3><p lang="ko">{r.ko}</p><Bar v={v / 100} label={r.en} /><p className="small">{tt(`${num(countDone(s, r.needs))} / ${num(r.needs.length)} লেসন, ${num(r.missions.filter(m => passes(s.missions[m]) >= 2).length)} / ${num(r.missions.length)} কথোপকথন`, `${countDone(s, r.needs)} of ${r.needs.length} lessons, ${r.missions.filter(m => passes(s.missions[m]) >= 2).length} of ${r.missions.length} talks`)}</p></div> })}</div>
    <ul className="list jobs">{READY.slice(2).map(r => { const v = readiness(r, s); return <li key={r.id}><div className="grow"><p style={{ fontWeight: 600 }}>{tt(r.bn, r.en)} <span lang="ko" className="muted">{r.ko}</span></p><Bar v={v / 100} label={r.en} /></div><b>{num(v)}%</b></li> })}</ul>
    <p className="small muted" style={{ marginTop: 10 }}>{tt('এটা প্রস্তুতির হিসাব, চাকরির গ্যারান্টি না। সিদ্ধান্ত মালিকের।', 'This measures preparation. It is not a job guarantee; the employer decides.')}</p>
    {(['talk', 'job'] as const).map(g => <section className="sect" key={g}><h2>{g === 'talk' ? tt('এখন কী কী কথা বলতে পারি?', 'What can I talk about now?') : tt('কাজে কী কী সামলাতে পারি?', 'What can I handle at work?')}</h2>
      <ul className="list">{ABILITIES.filter(a => a.group === g).map(a => {
        const ready = a.needs.every(n => s.done[n]), left = a.needs.length - countDone(s, a.needs), p = a.mission ? passes(s.missions[a.mission]) : ready ? 2 : 0, full = ready && p >= 2
        return <li key={a.ko}><span className={`badge ${full ? 'full' : ready ? 'half' : ''}`}>{full ? <Check /> : ready ? <Mic /> : <Lock />}</span><div className="grow"><p style={{ fontWeight: 600 }}>{tt(a.bn, a.en)}</p><p className="small muted">{full ? tt('পারি', 'I can do this') : ready ? tt(`কথা বলে দেখাও: ${num(p)} / ২ দিন`, `Prove it by talking: ${p} of 2 days`) : tt(`আর ${num(left)}টা লেসন বাকি`, `${left} more ${left === 1 ? 'lesson' : 'lessons'}`)}</p></div>
          {a.mission && <button className={`btn ${ready && !full ? '' : 'plain'}`} onClick={() => go(`talk/${a.mission}`)}>{ready ? tt('কথা বলি', 'Talk') : tt('দেখে আসি', 'Try it')}</button>}</li> })}</ul></section>)}
    <section className="sect row"><button className="btn plain" onClick={() => go('shift')}>{tt('শিফট অনুশীলন', 'Practise a shift')}</button><button className="btn plain" onClick={() => go('phrases')}>{tt('পকেট বাক্য', 'Pocket phrases')}</button><button className="btn plain" onClick={() => go('student')}>{tt('ছাত্র ভিসার নিয়ম', 'Student visa rules')}</button></section></Page>
}

export function Talk({ id, go }: Go & { id: string }) {
  const st = useStore(), m = MISSIONS.find(x => x.id === id), [i, setI] = useState(0), [mine, setMine] = useState<string[]>([]), [val, setVal] = useState(''), [hint, setHint] = useState(false), [helped, setHelped] = useState(false), [msg, setMsg] = useState(''), [on, setOn] = useState(false), [kb, setKb] = useState(false)
  const end = useRef<HTMLDivElement>(null), step = m?.steps[i], over = !!m && i >= m.steps.length
  useEffect(() => { if (step) void speak(step.say.ko, { who: 'B' }); return hush }, [i]) // eslint-disable-line
  useEffect(() => { end.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [mine, i, hint, msg])
  if (!m) return <Page title={tt('পাওয়া যায়নি', 'Not found')}><button className="btn" onClick={() => go('work')}>{tt('ফিরি', 'Back')}</button></Page>
  function say(text: string, alts: string[] = [text]) {
    if (!step || !norm(text) || mine.length > i) return
    const good = alts.find(a => step.ok.every(r => r.test(norm(a))))
    if (!good) { setMsg(tt(`"${text}" দিয়ে কাজটা হলো না। লক্ষ্যটা দেখে আবার বলো।`, `"${text}" didn't do it. Check the goal and try again.`)); play('wrong'); return }
    setMine(l => [...l, good]); setVal(''); setMsg(''); setHint(false); play('right')
    if (i + 1 === m!.steps.length) { play('done'); addXp(helped ? 10 : 30); if (!helped) set(s => ({ missions: { ...s.missions, [m!.id]: [...new Set([...(s.missions[m!.id] ?? []), dayKey()])] } })) }
    setTimeout(() => setI(i + 1), 500)
  }
  const log = m.steps.slice(0, i + 1).flatMap((x, k) => [{ me: false, ko: x.say.ko }, ...(mine[k] ? [{ me: true, ko: mine[k] }] : [])])
  async function mic() { setOn(true); setMsg(''); const h = await listen(); setOn(false); if ('texts' in h) say(h.texts[0], h.texts); else setMsg(h.error === 'denied' ? tt('মাইক্রোফোনের অনুমতি নেই। লিখে উত্তর দাও।', 'The microphone is blocked. Type your answer.') : tt('শোনা যায়নি। আবার বলো বা লেখো।', "I didn't hear that. Try again or type.")) }
  return <div className="page tone-cobalt"><button className="link" onClick={() => go('work')}><ArrowLeft size={18} />{tt('কাজ', 'Work')}</button><h1>{tt(m.bn, m.en)}</h1>
    <p className="lead">{tt(`কথা বলছ: ${m.who.bn}। এটা সাজানো অনুশীলন: তোমার উত্তরে দরকারি কথাগুলো আছে কি না দেখে।`, `You are talking to: ${m.who.en}. This is a scripted practice that checks whether your answer has the key words.`)}</p>
    <div style={{ maxWidth: 640 }}>{log.map((l, k) => <div className={`bubble ${l.me ? 'me' : ''}`} key={k}><div><p lang="ko">{l.ko}</p></div>{!l.me && <Say text={l.ko} who="B" />}</div>)}
      {over ? <div className="stage" style={{ marginTop: 28 }}><Bird mood="happy" /><h2>{helped ? tt('শেষ করেছ, তবে সাহায্য নিয়ে', 'Finished, with some help') : tt('সাহায্য ছাড়াই পারলে!', 'You did it without help!')}</h2><p>{helped ? tt('ব্যাজের জন্য সাহায্য ছাড়া আরেকবার করো।', 'For the badge, do it once more without help.') : passes(st.missions[m.id]) >= 2 ? tt('ব্যাজ পেয়ে গেলে।', 'The badge is yours.') : tt('আরেক দিন আবার পারলে ব্যাজ পাবে।', 'Do it again on another day to earn the badge.')}</p><div className="row"><button className="btn" onClick={() => { setMine([]); setHelped(false); setI(0) }}><RotateCcw />{tt('আবার', 'Again')}</button><button className="btn plain" onClick={() => go('work')}>{tt('শেষ', 'Done')}</button></div></div>
        : step && <><div className="note" style={{ margin: '18px 0' }}><b>{tt('তোমার কাজ', 'Your goal')}:</b> {tt(step.goal.bn, step.goal.en)}</div>
          {msg && <p role="status" style={{ color: 'var(--bad)', marginBottom: 12 }}>{msg}</p>}
          {hint && <div className="exm" style={{ margin: '0 0 16px' }}><Say text={step.sample.ko} /><div><p lang="ko">{step.sample.ko}</p><Both t={step.sample} /><Explain t={step.sample} /><p className="small" style={{ marginTop: 10 }}>{tt('সে বলেছে', 'They said')}: {step.say.bn} ({step.say.en})</p></div></div>}
          <form className="row" style={{ flexWrap: 'nowrap' }} onSubmit={e => { e.preventDefault(); say(val) }}>{canListen && <button type="button" className={`say ${on ? 'on' : ''}`} style={{ background: 'var(--t7)', color: '#fff', width: 54, height: 54 }} aria-label={tt('বলো', 'Speak')} disabled={on} onClick={mic}><Mic /></button>}<input className="field" lang="ko" value={val} onChange={e => setVal(e.target.value)} placeholder={tt('কোরিয়ানে লেখো', 'Type in Korean')} aria-label={tt('তোমার উত্তর', 'Your answer')} /><button className="icon" aria-label={tt('পাঠাও', 'Send')}><Send /></button></form>
          <div className="row"><button className="link" onClick={() => { setHint(true); setHelped(true) }}><CircleHelp size={18} />{tt('সাহায্য (ব্যাজ হবে না)', 'Help (no badge this time)')}</button><button className="link" onClick={() => setKb(!kb)}>{tt('কোরিয়ান কিবোর্ড', 'Korean keyboard')}</button></div>{kb && <Keyboard value={val} onChange={setVal} />}</>}
      <div ref={end} /></div></div>
}

const GUESTS = 6
export function Shift({ go }: Go) {
  const s = useStore(), [mode, setMode] = useState<'menu' | 'shift' | 'drill' | 'end'>('menu'), [score, setScore] = useState({ ok: 0, points: 0 })
  if (mode === 'shift') return <ShiftRun stop={() => setMode('menu')} end={(ok, points) => { setScore({ ok, points }); addXp(ok * 5); set(x => ({ sim: { best: Math.max(x.sim.best, points), served: x.sim.served + ok } })); play('done'); setMode('end') }} />
  if (mode === 'drill') return <Drill stop={() => setMode('menu')} />
  return <Page tone="job" title={tt('শিফট অনুশীলন', 'Practise a shift')} lead={tt('রেস্টুরেন্টে এক শিফট: কাস্টমার অর্ডার দেবে, তুমি শুনে ঠিক জিনিস তুলবে। প্রতিবার অর্ডার নতুন।', 'One shift at a restaurant: customers order, you listen and enter the right items. Every order is new.')}>
    {mode === 'end' && <div className="note" style={{ marginBottom: 22 }}><b>{tt(`শিফট শেষ! ${num(score.ok)} / ${num(GUESTS)} অর্ডার ঠিক, ${num(score.points)} পয়েন্ট।`, `Shift over! ${score.ok} of ${GUESTS} orders right, ${score.points} points.`)}</b> {score.ok < GUESTS ? tt('সংখ্যাগুলো কঠিন লাগলে সংখ্যা ড্রিল করো।', 'If the numbers were hard, try the number drill.') : tt('নিখুঁত শিফট!', 'A perfect shift!')}</div>}
    {!hasKorean() && <p className="note" style={{ marginBottom: 18 }}>{tt('এই ডিভাইসে কোরিয়ান কণ্ঠ নেই, তাই অর্ডার লেখা দেখাবে।', 'This device has no Korean voice, so orders will be shown as text.')}</p>}
    <div className="row"><button className="btn" onClick={() => setMode('shift')}>{tt('শিফট শুরু', 'Start the shift')}</button><button className="btn plain" onClick={() => setMode('drill')}>{tt('সংখ্যা ড্রিল', 'Number drill')}</button></div>
    <p style={{ marginTop: 20 }}>{tt('সেরা পয়েন্ট', 'Best score')}: <b>{num(s.sim.best)}</b>. {tt('মোট ঠিক অর্ডার', 'Orders served')}: <b>{num(s.sim.served)}</b>.</p>
    <section className="sect"><h2>{tt('মেনু চিনে নাও', 'Know the menu')}</h2><ul className="list">{MENU.map(d => <li key={d.id}><Say text={d.ko} /><div className="grow"><p className="ko" lang="ko">{d.ko}</p><p className="small">{d.bn}, {d.en}</p></div><b>₩{num(d.price)}</b></li>)}</ul></section><button className="link" onClick={() => go('work')}>{tt('কাজের পাতায় ফিরি', 'Back to work')}</button></Page>
}
function ShiftRun({ stop, end }: { stop: () => void; end: (ok: number, points: number) => void }) {
  const LIMIT = 45, voice = hasKorean()
  const [n, setN] = useState(0), [order, setOrder] = useState(() => makeOrder(0)), [pad, setPad] = useState<Ticket>({}), [left, setLeft] = useState(LIMIT), [text, setText] = useState(!voice), [asked, setAsked] = useState(0), [res, setRes] = useState<boolean>(), [tally, setTally] = useState({ ok: 0, points: 0 })
  useEffect(() => kitchenNoise(), [])
  useEffect(() => { play('bell'); const t = setTimeout(() => void speak(order.ko, { rate: 0.85 + n * 0.05 }), 550); return () => { clearTimeout(t); hush() } }, [order]) // eslint-disable-line
  useEffect(() => { if (res !== undefined) return; if (left <= 0) return serve(true); const t = setTimeout(() => setLeft(left - 1), 1000); return () => clearTimeout(t) }) // eslint-disable-line
  const change = (id: string, d: number) => setPad(p => ({ ...p, [id]: Math.max(0, (p[id] ?? 0) + d) }))
  function serve(late = false) { const ok = !late && sameTicket(pad, order.ticket); setRes(ok); play(ok ? 'right' : 'wrong'); if (ok) setTally(t => ({ ok: t.ok + 1, points: t.points + Math.max(10, 50 + left - asked * 15) })) }
  function next() { if (n + 1 >= GUESTS) return end(tally.ok, tally.points); setN(n + 1); setOrder(makeOrder(n + 1)); setPad({}); setLeft(LIMIT); setText(!voice); setAsked(0); setRes(undefined) }
  return <div className="player tone-job"><div className="p-top"><button className="link" onClick={stop}>{tt('শিফট ছাড়ি', 'Leave')}</button><Bar v={left / LIMIT} label={tt('বাকি সময়', 'Time left')} /><b style={{ whiteSpace: 'nowrap' }}>{num(n + 1)} / {num(GUESTS)}</b></div>
    <div className="p-body"><div style={{ maxWidth: 720, width: '100%', margin: '0 auto' }}><div className="orderline"><span className="t">{num(order.table)}<small>{tt('টেবিল', 'table')}</small></span><div style={{ flex: 1 }}>{text || res !== undefined ? <p lang="ko">{order.ko}</p> : <p style={{ fontFamily: 'inherit' }}>{tt('কাস্টমার বলছে... শোনো', 'The customer is ordering... listen')}</p>}</div>{voice && <Say text={order.ko} />}</div>
      {res === undefined && <div className="row" style={{ marginBottom: 14 }}>{voice && <button className="chip" onClick={() => { setAsked(asked + 1); void speak('네, 다시 한번 말씀해 주시겠어요?', { who: 'B' }).then(() => speak(order.ko, { rate: 0.7 })) }}>{tt('আবার বলতে বলি (আস্তে)', 'Ask them to repeat slowly')}</button>}{!text && <button className="chip" onClick={() => { setText(true); setAsked(asked + 2) }}>{tt('লেখা দেখি', 'Show the text')}</button>}</div>}
      <div className="dishes">{MENU.map(d => { const want = order.ticket[d.id] ?? 0, has = pad[d.id] ?? 0; return <div className={`dish ${has ? 'has' : ''}`} key={d.id}><div className="grow"><b lang="ko">{d.ko}</b>{res !== undefined && <span className="small">{d.bn}{want !== has && <b style={{ color: 'var(--bad)', fontSize: 15 }}>{tt(`চেয়েছিল ${num(want)}`, `wanted ${want}`)}</b>}</span>}</div><button className="icon" aria-label={`${d.ko} -1`} disabled={!has || res !== undefined} onClick={() => change(d.id, -1)}><Minus /></button><output>{num(has)}</output><button className="icon" aria-label={`${d.ko} +1`} disabled={res !== undefined} onClick={() => change(d.id, 1)}><Plus /></button></div> })}</div></div></div>
    <div className={`p-foot ${res === undefined ? '' : res ? 'ok' : 'no'}`}><div>{res === undefined ? <button className="btn" disabled={!Object.values(pad).some(Boolean)} onClick={() => serve()}>{tt('অর্ডার পাঠাও', 'Send the order')}</button> : <><div className="why"><h3>{res ? tt('ঠিক অর্ডার!', 'Order correct!') : left <= 0 ? tt('সময় শেষ', 'Out of time') : tt('অর্ডার মেলেনি', "The order doesn't match")}</h3><p className="small">{tt('বিল', 'Bill')}: ₩{num(order.total)}</p></div><button className={`btn ${res ? 'good' : 'bad'}`} autoFocus onClick={next}>{n + 1 >= GUESTS ? tt('ফলাফল', 'See the result') : tt('পরের কাস্টমার', 'Next customer')}</button></>}</div></div></div>
}
function Drill({ stop }: { stop: () => void }) {
  const [d, setD] = useState(makeDrill), [v, setV] = useState(''), [r, setR] = useState<boolean>(), [n, setN] = useState(0), [ok, setOk] = useState(0), voice = hasKorean()
  useEffect(() => { void speak(d.say) }, [d])
  const digits = v.replace(/[০-৯]/g, c => String(c.charCodeAt(0) - 0x9e6)).replace(/\D/g, '')
  const sub = () => { if (r !== undefined) { setD(makeDrill()); setV(''); setR(undefined); return } if (!digits) return; const good = Number(digits) === Number(d.answer); setR(good); setN(n + 1); if (good) { setOk(ok + 1); addXp(1) } play(good ? 'right' : 'wrong') }
  return <Page tone="job" title={tt('সংখ্যা ড্রিল', 'Number drill')} lead={tt('শুনে সংখ্যাটা লেখো। দাম, সময়, টেবিল আর পরিমাণ মিশিয়ে আসবে।', 'Listen and type the number. Prices, times, tables and amounts are mixed.')}>
    <form onSubmit={e => { e.preventDefault(); sub() }} style={{ maxWidth: 460 }}>{voice ? <Say text={d.say} big /> : <p className="big-ko" lang="ko">{d.say}</p>}<label className="lab" htmlFor="dr" style={{ marginTop: 18 }}>{tt(d.label.bn, d.label.en)}</label><input id="dr" className="field" style={{ fontSize: 26 }} inputMode="numeric" value={v} readOnly={r !== undefined} onChange={e => setV(e.target.value)} autoFocus autoComplete="off" />
      {r !== undefined && <p role="status" style={{ marginTop: 12, fontWeight: 600, color: r ? 'var(--good)' : 'var(--bad)' }}>{r ? tt('ঠিক!', 'Right!') : tt(`ঠিক উত্তর ${num(Number(d.answer))}`, `The answer is ${d.answer}`)} <span lang="ko">{d.say}</span></p>}
      <div className="row" style={{ marginTop: 18 }}><button className="btn">{r === undefined ? tt('চেক করো', 'Check') : tt('পরেরটা', 'Next')}</button><button type="button" className="btn plain" onClick={stop}>{tt('শেষ', 'Done')}</button><span>{num(ok)} / {num(n)}</span></div></form></Page>
}

export function Phrases() {
  const [tag, setTag] = useState('orders'), [big, setBig] = useState<Item>()
  const items = useMemo(() => JOBS.filter(l => l.tag === tag).flatMap(l => l.items), [tag])
  return <Page tone="job" title={tt('পকেট বাক্য', 'Pocket phrases')} lead={tt('কাজের সময় দ্রুত খুঁজে নাও। চাপ দিলে বড় করে দেখাবে, কাউকে দেখাতেও পারবে।', 'Find it fast during a shift. Tap one to show it large, so someone else can read it.')}>
    <div className="chips">{Object.entries(JOB_TAGS).map(([k, c]) => <button key={k} className={`chip ${tag === k ? 'on' : ''}`} aria-pressed={tag === k} onClick={() => setTag(k)}>{tt(c.bn, c.en)}</button>)}</div>
    <ul className="list">{items.map(i => <li key={i.id}><Say text={i.ko} /><button className="grow" onClick={() => setBig(i)}><p className="ko" lang="ko">{i.ko}</p><p lang="bn">{i.bn}</p><p className="en small">{i.en}</p></button><details className="det"><summary>{tt('ভেঙে দেখো', 'Word by word')}</summary><Gloss t={i} lesson={i.lesson} tran={false} all /></details></li>)}</ul>
    {big && <div className="overlay" role="dialog" aria-modal="true" onClick={() => setBig(undefined)} onKeyDown={e => e.key === 'Escape' && setBig(undefined)}><p className="big-ko" lang="ko">{big.ko}</p><div><p style={{ fontSize: 20 }}>{big.bn}</p><p style={{ opacity: .8 }}>{big.en}</p></div><Say text={big.ko} big /><button className="btn plain" autoFocus onClick={() => setBig(undefined)}>{tt('বন্ধ করো', 'Close')}</button></div>}</Page>
}

export function Student() {
  const s = useStore(), [date, setDate] = useState(dayKey()), [h, setH] = useState('')
  const from = weekStart(new Date(`${date}T12:00`).getTime()), to = dayKey(new Date(`${from}T12:00`).getTime() + 6 * 86_400_000)
  const week = s.shifts.filter(x => x.date >= from && x.date <= to), used = week.reduce((a, b) => a + b.hours, 0), left = s.limit - used
  const add = () => { const n = Number(h); if (!(n > 0 && n <= 16) || !date) return; set(x => ({ shifts: [...x.shifts, { id: `${Date.now()}`, date, hours: n }].sort((a, b) => a.date.localeCompare(b.date)) })); setH('') }
  const V = { yes: ['v-yes', tt('পারবে', 'Allowed')], no: ['v-no', tt('নিষেধ', 'Not allowed')], ask: ['v-ask', tt('আগে জিজ্ঞেস করো', 'Ask first')] } as const
  return <Page tone="forest" title={tt('ছাত্র ভিসায় কাজ', 'Working on a student visa')} lead={tt('কাজ শুরুর আগে অনুমতি (시간제취업 허가) লাগবেই, ট্রায়াল শিফটের জন্যও। অনুমতি ছাড়া কাজ করলে জরিমানা বা দেশে ফেরত পাঠাতে পারে।', 'You need a permit (시간제취업 허가) before you start, even for a trial shift. Working without one can mean a fine or deportation.')}>
    <section><h2>{tt('সপ্তাহের ঘণ্টা', 'Hours this week')}</h2><p className="small muted" style={{ margin: '4px 0 14px' }}>{from} / {to}</p>
      <Bar v={used / s.limit} label={tt('ব্যবহৃত ঘণ্টা', 'Hours used')} /><p role="status" style={{ margin: '10px 0 18px', fontWeight: 600, color: left < 0 ? 'var(--bad)' : undefined }}>{left < 0 ? tt(`সীমা ${num(-left)} ঘণ্টা পার হয়ে গেছে। এই সপ্তাহে আর কাজ নিও না।`, `You are ${-left} hours over the limit. Take no more shifts this week.`) : tt(`${num(used)} ঘণ্টা হয়েছে, আর ${num(left)} ঘণ্টা বাকি।`, `${used} hours used, ${left} left.`)}</p>
      <form className="row" onSubmit={e => { e.preventDefault(); add() }} style={{ alignItems: 'flex-end' }}><div><label className="lab" htmlFor="sd">{tt('তারিখ', 'Date')}</label><input id="sd" type="date" className="field" value={date} onChange={e => e.target.value && setDate(e.target.value)} /></div><div style={{ width: 120 }}><label className="lab" htmlFor="sh">{tt('ঘণ্টা', 'Hours')}</label><input id="sh" className="field" type="number" step="0.5" min="0.5" max="16" value={h} onChange={e => setH(e.target.value)} /></div><button className="btn">{tt('শিফট যোগ করো', 'Add shift')}</button><div style={{ width: 150 }}><label className="lab" htmlFor="sl">{tt('সপ্তাহের সীমা', 'Weekly limit')}</label><input id="sl" className="field" type="number" min="1" max="40" value={s.limit} onChange={e => { const n = Number(e.target.value); if (n >= 1 && n <= 40) set({ limit: n }) }} /></div></form>
      <ul className="list">{week.map(x => <li key={x.id}><span className="grow">{x.date}</span><b>{num(x.hours)} {tt('ঘণ্টা', 'h')}</b><button className="link" onClick={() => set(y => ({ shifts: y.shifts.filter(z => z.id !== x.id) }))}>{tt('মুছো', 'Remove')}</button></li>)}</ul></section>
    <section className="sect"><h2>{tt('আমার সীমা কত?', 'What is my limit?')}</h2><p className="small" style={{ marginBottom: 6 }}>{tt('ভাষার শর্ত পূরণ হলে সেমিস্টারে কর্মদিবসের সীমা বাড়ে, আর শনি-রবি ও ছুটিতে সীমা থাকে না, তাই তখন উপরে শুধু কর্মদিবসের ঘণ্টা লেখো। তোমার পারমিটে যা লেখা সেটাই আসল।', 'Meeting the language level raises the weekday limit during term, and weekends and vacations have no limit, so log only weekday hours above. What your permit says always wins.')}</p>
      <ul className="list">{COURSES.map(c => <li key={c.id}><div className="grow"><p>{tt(c.bn, c.en)}</p><p className="small muted">{tt(`${c.need} ছাড়া ${num(c.no)} ঘণ্টা, থাকলে ${num(c.yes)} ঘণ্টা`, `${c.no} hours without ${c.need}, ${c.yes} with it`)}</p></div><button className="chip" onClick={() => set({ limit: c.no })}>{num(c.no)}</button><button className="chip" onClick={() => set({ limit: c.yes })}>{num(c.yes)}</button></li>)}<li><div className="grow"><p>{tt('D-4: ভাষা শিক্ষার্থী', 'D-4: language student')}</p><p className="small muted">{tt('প্রথম ৬ মাস কাজ করা যায় না। তারপর ঘণ্টা কত, নিজের স্কুলকে জিজ্ঞেস করো।', 'No work in the first 6 months. After that, ask your school for the hours.')}</p></div></li></ul></section>
    <section className="sect"><h2>{tt('এই কাজটা কি করতে পারব?', 'Can I take this job?')}</h2><ul className="list">{JOB_RULES.map(j => <li key={j.ko}><div className="grow"><p style={{ fontWeight: 600 }}>{tt(j.bn, j.en)} <span lang="ko" className="muted" style={{ fontWeight: 400 }}>{j.ko}</span></p><p className="small">{tt(j.why.bn, j.why.en)}</p></div><span className={`verdict ${V[j.v][0]}`}>{V[j.v][1]}</span></li>)}</ul></section>
    <section className="sect"><h2>{tt('কাগজপত্রের তালিকা', 'Document checklist')}</h2>{PAPERS.map(p => <label className="check" key={p.id}><input type="checkbox" checked={!!s.checks[p.id]} onChange={() => set(x => ({ checks: { ...x.checks, [p.id]: !x.checks[p.id] } }))} /><span><b lang="ko">{p.ko}</b><br /><span className="small">{tt(p.bn, p.en)}</span></span></label>)}</section>
    <section className="sect note"><p>{tt(`নিয়ম শেষবার মিলিয়ে দেখা হয়েছে: ${CHECKED}। নিয়ম বদলায়, তাই কাজ নেওয়ার আগে ১৩৪৫ নম্বরে বা বিশ্ববিদ্যালয়ে জিজ্ঞেস করো।`, `Rules last checked: ${CHECKED}. They change, so ask 1345 or your university before you accept a job.`)}</p>{SOURCES.map(x => <p key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.name}</a></p>)}</section></Page>
}
