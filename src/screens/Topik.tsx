import { Gloss } from '../ui/Break'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Clock, Headphones, PenLine, Play, X } from 'lucide-react'
import { LISTENING, PAPERS_T, READING, TYPES, type QType, type TopikQ } from '../content/topik'
import { CHECK_CHART, CHECK_ESSAY, WRITING, type WritingSet } from '../content/topikWriting'
import { hasKorean, hush, play, speak } from '../lib/audio'
import { shuffle } from '../lib/exercises'
import { estimate, fits, letters, LEVEL_3, LEVEL_4, marks, MINUTES, needWriting, poolFor, type Answers } from '../lib/topik'
import { addXp, get, recordSkill, set, useStore, type Sitting, type State } from '../lib/store'
import { Keyboard } from '../ui/Keyboard'
import { Bar, Bird, num, Page, Say, tt } from '../ui/kit'

type Go = { go: (h: string) => void }
const patch = (f: (t: State['topik']) => Partial<State['topik']>) => set(s => ({ topik: { ...s.topik, ...f(s.topik) } }))
const clock = (n: number) => `${num(Math.floor(n / 60))}:${n % 60 < 10 ? num(0) : ''}${num(n % 60)}`
const paperName = (id: string) => tt(`মডেল টেস্ট ${num(+id.slice(1))}`, `Mock test ${id.slice(1)}`)

export function Topik({ arg, go }: Go & { arg: string }) {
  if (WRITING[arg.slice(2)] && arg.startsWith('w-')) return <Writing key={arg} id={arg.slice(2)} go={go} />
  if (PAPERS_T.some(p => p.id === arg)) return <PaperRun key={arg} id={arg} go={go} />
  if (arg in TYPES) return <Practice key={arg} type={arg as QType} go={go} />
  return <Home go={go} />
}

function Home({ go }: Go) {
  const s = useStore()
  const group = (types: QType[], title: string) => <section className="sect"><h2>{title}</h2><ul className="list">{types.map(t => { const [ok, all] = s.topik.types[t] ?? [0, 0]; return <li key={t}><div className="grow"><p style={{ fontWeight: 600 }}>{tt(TYPES[t].bn, TYPES[t].en)}</p><p className="small muted">{all ? tt(`${num(all)}টার মধ্যে ${num(ok)}টা ঠিক`, `${ok} right of ${all}`) : tt('এখনো করোনি', 'Not tried yet')}</p></div><button className="btn plain" onClick={() => go(`topik/${t}`)}>{tt('অনুশীলন', 'Practise')}</button></li> })}</ul></section>
  return <Page tone="cobalt" title={tt('TOPIK প্রস্তুতি', 'TOPIK practice')} lead={tt('লেভেল ৩ আর ৪-এর জন্য। সব প্রশ্ন আমাদের নিজের বানানো, আসল পরীক্ষার ধরনে।', 'For levels 3 and 4. All the questions are our own, in the style of the real exam.')}>
    <div className="papers">{PAPERS_T.map((p, i) => { const r = s.topik.papers[p.id], open = s.topik.now?.id === p.id; return <button key={p.id} className={`paper ${['tone-cobalt', 'tone-wine', 'tone-forest'][i]}`} onClick={() => go(`topik/${p.id}`)}><b>{num(i + 1)}</b><span><strong>{paperName(p.id)}</strong><small>{open ? tt('মাঝপথে আছে, চালিয়ে যাও', 'In progress, carry on') : r ? tt(`শোনা ${num(r.L)}/২৫, পড়া ${num(r.R)}/২৫`, `Listening ${r.L}/25, reading ${r.R}/25`) : tt('৫০টা প্রশ্ন, ৬৫ মিনিট', '50 questions, 65 minutes')}</small></span><ArrowRight /></button> })}</div>
    {!hasKorean() && <p className="note" style={{ marginTop: 16 }}>{tt('এই ডিভাইসে কোরিয়ান কণ্ঠ নেই। শোনার প্রশ্ন লেখা দেখাবে, তাই শোনার নম্বর আসল হবে না।', 'This device has no Korean voice. Listening questions will show as text, so the listening score will not be real.')}</p>}
    <section className="sect"><h2>{tt('লেখা (৫১ থেকে ৫৪)', 'Writing (questions 51 to 54)')}</h2><ul className="list">{Object.entries(WRITING).map(([k, w]) => <li key={k}><span className="badge half"><PenLine /></span><div className="grow"><p style={{ fontWeight: 600 }}>{tt(`লেখা ${num(+k.slice(1))}`, `Writing ${k.slice(1)}`)}</p><p className="small muted">{tt(w.essay.topic.bn, w.essay.topic.en)}</p></div><button className="btn plain" onClick={() => go(`topik/w-${k}`)}>{tt('লিখি', 'Write')}</button></li>)}</ul></section>
    {group(LISTENING, tt('শোনার প্রশ্ন, ধরন ধরে', 'Listening, by question type'))}{group(READING, tt('পড়ার প্রশ্ন, ধরন ধরে', 'Reading, by question type'))}
    <section className="sect"><h2>{tt('আসল পরীক্ষা কেমন', 'What the real exam looks like')}</h2><div className="note">
      <p>{tt('TOPIK II কাগজের পরীক্ষা: শোনা ৫০টা (৬০ মিনিট), লেখা ৪টা (৫০ মিনিট), পড়া ৫০টা (৭০ মিনিট)। প্রতি অংশে ১০০, মোট ৩০০।', 'TOPIK II on paper: listening 50 questions (60 minutes), writing 4 (50 minutes), reading 50 (70 minutes). Each part is worth 100, 300 in total.')}</p>
      <p style={{ marginTop: 8 }}>{tt('লেভেল ৩ লাগে ১২০, লেভেল ৪ লাগে ১৫০। কম্পিউটারে (IBT) প্রশ্ন কম আর সময় আলাদা, তাই রেজিস্ট্রেশনের সময় কোনটা দিচ্ছ দেখে নিও।', 'Level 3 needs 120 and level 4 needs 150. The computer test (IBT) has fewer questions and other times, so check which one you are booking.')}</p></div></section></Page>
}

/** Underline what sits in [brackets] and show line breaks between the parts of an ordering question. */
const Passage = ({ q }: { q: TopikQ }) => <div className="passage" lang="ko">{q.type === 'order' ? q.text.split(/ (?=\([가나다라]\))/).map(l => <p key={l}>{l}</p>) : <p>{q.text.split(/(\[[^\]]+\])/).map((x, i) => x[0] === '[' ? <u key={i}>{x.slice(1, -1)}</u> : x)}</p>}</div>

/** Plays a talk sentence by sentence. Long texts are cut off by some browsers when read in one go. */
function Listen({ q, limit, script }: { q: TopikQ; limit?: number; script: boolean }) {
  const [who, setWho] = useState<'A' | 'B'>(), [used, setUsed] = useState(0), run = useRef(0), voice = hasKorean()
  const start = useCallback(async () => {
    const me = ++run.current; setUsed(n => n + 1)
    for (const l of q.talk) { setWho(l.who); for (const part of l.ko.match(/[^.?!]+[.?!]*/g) ?? [l.ko]) { if (run.current !== me) return; await speak(part.trim(), { who: l.who }) } }
    if (run.current === me) setWho(undefined)
  }, [q])
  useEffect(() => { const t = setTimeout(() => { if (voice) void start() }, 700); return () => { clearTimeout(t); run.current++; hush() } }, [start, voice])
  const over = limit !== undefined && used >= limit
  return <div className="listen">
    {voice && <button type="button" className={`say big ${who ? 'on' : ''}`} disabled={!!who || over} aria-label={tt('শোনো', 'Listen')} onClick={start}>{who ? <Headphones /> : <Play />}</button>}
    {voice && <p className="small muted" role="status">{who ? <span lang="ko">{who === 'A' ? '여자' : '남자'}</span> : limit === undefined ? tt('যতবার খুশি শোনো', 'Listen as often as you like') : over ? tt('আর শোনা যাবে না, উত্তর দাও', 'No plays left. Choose your answer') : tt(`আর ${num(limit - used)} বার শোনা যাবে`, `${limit - used} ${limit - used === 1 ? 'play' : 'plays'} left`)}</p>}
    {(script || !voice) && <div className="script">{q.talk.map((l, i) => <p key={i}><b lang="ko">{l.who === 'A' ? '여자' : '남자'}</b> <span lang="ko">{l.ko}</span></p>)}</div>}</div>
}

function Question({ q, n, picked, shown, limit, pick }: { q: TopikQ; n?: number; picked?: number; shown: boolean; limit?: number; pick: (i: number) => void }) {
  return <div className="card tq"><p className="tq-ask" lang="ko">{n !== undefined && <b>{n}.</b>} {q.ask}</p>
    {q.skill === 'L' ? <Listen key={q.id} q={q} limit={limit} script={shown} /> : <Passage q={q} />}
    <div className="tq-opts">{q.opts.map((o, i) => <button key={o} lang="ko" disabled={shown} aria-pressed={picked === i} className={`opt ${shown ? i === q.right ? 'yes' : i === picked ? 'no' : '' : picked === i ? 'sel' : ''}`} onClick={() => pick(i)}><span>{i + 1}</span>{o}</button>)}</div>
    {shown && <details className="det"><summary>{tt('প্রতিটা শব্দ ভেঙে দেখো', 'See every word explained')}</summary><div className="reader">{[...q.talk.map(t => t.ko), ...q.text.split('\n'), q.opts[q.right]].filter(x => /[가-힣]/.test(x)).map((ko, i) => <div key={i}><Gloss t={{ ko: ko.replace(/[[\]]/g, ''), bn: '', en: '' }} tran={false} all /></div>)}</div></details>}</div>
}
const Why = ({ q }: { q: TopikQ }) => <><p lang="bn">{q.why.bn}</p><p className="en small">{q.why.en}</p></>
const Top = ({ v, left, close }: { v: number; left?: number; close: () => void }) => <div className="p-top"><button className="icon" aria-label={tt('বন্ধ করো', 'Close')} onClick={close}><X /></button><Bar v={v} label={tt('অগ্রগতি', 'Progress')} />{left !== undefined && <span className={`timer ${left < 300 ? 'late' : ''}`}><Clock />{clock(left)}</span>}</div>

function Practice({ type, go }: Go & { type: QType }) {
  const [qs] = useState(() => shuffle(poolFor(type, get()))), [i, setI] = useState(0), [picked, setPicked] = useState<number>(), [ok, setOk] = useState(0), [tip, setTip] = useState(true), q = qs[i], T = TYPES[type]
  function pick(n: number) {
    if (picked !== undefined) return
    const good = n === q.right; setPicked(n); play(good ? 'right' : 'wrong'); hush()
    recordSkill(q.skill === 'L' && !hasKorean() ? 'R' : q.skill, good)
    patch(t => { const [a, b] = t.types[type] ?? [0, 0]; return { types: { ...t.types, [type]: [a + (good ? 1 : 0), b + 1] } } })
    if (good) { setOk(ok + 1); addXp(3) }
  }
  if (tip) return <div className="player tone-cobalt"><Top v={0} close={() => go('topik')} /><div className="p-body"><div className="card stage"><Bird /><h1>{tt(T.bn, T.en)}</h1><p>{tt(T.tip.bn, T.tip.en)}</p><p className="small muted">{tt(`${num(qs.length)}টা প্রশ্ন। মডেল টেস্ট দিলে সেগুলোর প্রশ্নও এখানে যোগ হয়।`, `${qs.length} questions. After you sit a mock test, its questions join this list.`)}</p><button className="btn" autoFocus onClick={() => setTip(false)}>{tt('শুরু', 'Start')}</button></div></div></div>
  if (!q) return <div className="player tone-cobalt"><Top v={1} close={() => go('topik')} /><div className="p-body"><div className="card stage"><Bird mood={ok * 2 >= qs.length ? 'happy' : ''} /><h1>{tt(`${num(qs.length)}টার মধ্যে ${num(ok)}টা ঠিক`, `${ok} right of ${qs.length}`)}</h1><p>{tt(T.tip.bn, T.tip.en)}</p><button className="btn" autoFocus onClick={() => go('topik')}>{tt('শেষ', 'Done')}</button></div></div></div>
  return <div className="player tone-cobalt"><Top v={i / qs.length} close={() => go('topik')} /><div className="p-body"><Question key={q.id} q={q} picked={picked} shown={picked !== undefined} pick={pick} /></div>
    {picked !== undefined && <div className={`p-foot ${picked === q.right ? 'ok' : 'no'}`} role="status"><div><div className="why"><h3>{picked === q.right ? tt('ঠিক', 'Right') : tt('ঠিক হয়নি', 'Not quite')}</h3><Why q={q} /></div><button className={`btn ${picked === q.right ? 'good' : 'bad'}`} autoFocus onClick={() => { setPicked(undefined); setI(i + 1) }}>{tt('এগিয়ে যাও', 'Continue')}</button></div></div>}</div>
}

function PaperRun({ id, go }: Go & { id: string }) {
  const s = useStore(), paper = PAPERS_T.find(p => p.id === id)!, now = s.topik.now?.id === id ? s.topik.now : undefined, [show, setShow] = useState(false)
  const done = s.topik.papers[id]
  const begin = () => { setShow(false); patch(() => ({ now: { id, part: 'L', i: 0, a: {}, left: MINUTES.L * 60 } })) }
  if (now) return <Sit key={now.part} paper={paper.qs} now={now} go={go} finished={() => setShow(true)} />
  if (done?.a && show) return <Result id={id} a={done.a} go={go} again={begin} />
  return <Page tone="cobalt" title={paperName(id)} lead={tt('প্রথমে শোনা, তারপর পড়া। মাঝে বন্ধ করলে যেখানে ছিলে সেখান থেকেই চলবে।', 'Listening first, then reading. If you close it, you carry on where you stopped.')}>
    <ul className="list"><li><Headphones /><div className="grow"><p style={{ fontWeight: 600 }}>{tt('শোনা', 'Listening')}</p><p className="small muted">{tt('২৫টা প্রশ্ন, ৩০ মিনিট, প্রতিটা সর্বোচ্চ ২ বার', '25 questions, 30 minutes, two plays each')}</p></div></li>
      <li><Clock /><div className="grow"><p style={{ fontWeight: 600 }}>{tt('পড়া', 'Reading')}</p><p className="small muted">{tt('২৫টা প্রশ্ন, ৩৫ মিনিট', '25 questions, 35 minutes')}</p></div></li>
      <li><PenLine /><div className="grow"><p style={{ fontWeight: 600 }}>{tt('লেখা', 'Writing')}</p><p className="small muted">{tt('৪টা কাজ, ৫০ মিনিট। আলাদা করে করো', '4 tasks, 50 minutes. Done separately')}</p></div><button className="btn plain" onClick={() => go(`topik/w-${id}`)}>{tt('লিখি', 'Write')}</button></li></ul>
    <div className="row" style={{ marginTop: 24 }}><button className="btn" onClick={begin}>{done ? tt('আবার দিই', 'Sit it again') : tt('টেস্ট শুরু', 'Start the test')}</button>{done?.a && <button className="btn plain" onClick={() => setShow(true)}>{tt('আগের ফল', 'Last result')}</button>}<button className="link" onClick={() => go('topik')}><ArrowLeft size={18} />TOPIK</button></div>
    {done && <p className="small muted" style={{ marginTop: 14 }}>{tt('দ্বিতীয়বার প্রশ্ন চেনা থাকে, তাই নম্বর বেশি আসে। প্রথমবারেরটাই বেশি সত্যি।', 'The second time you know the questions, so the score runs high. Trust the first one more.')}</p>}</Page>
}

function Sit({ paper, now, go, finished }: Go & { paper: TopikQ[]; now: Sitting; finished: () => void }) {
  const qs = useMemo(() => paper.filter(q => q.skill === now.part), [paper, now.part]), [left, setLeft] = useState(now.left), [ask, setAsk] = useState(false), L = now.part === 'L'
  const time = useRef(left), q = qs[now.i], missing = qs.filter(x => now.a[x.id] === undefined).length, part = now.part, told = useRef(finished)
  // Only the part on screen may save its clock, so listening time never leaks into reading.
  const save = useCallback((p: Partial<Sitting>) => { if (get().topik.now?.part === part) patch(t => ({ now: { ...t.now!, left: time.current, ...p } })) }, [part])
  const end = useCallback(() => {
    hush(); const t = get().topik.now; if (!t) return
    if (t.part === 'L') return save({ part: 'R', i: 0, left: MINUTES.R * 60 })
    const of = (k: 'L' | 'R') => marks(paper.filter(x => x.skill === k), t.a), l = of('L'), r = of('R')
    addXp((l + r) * 2); play('done'); patch(o => ({ now: undefined, papers: { ...o.papers, [t.id]: { L: l, R: r, at: Date.now(), a: t.a, text: !hasKorean() } } })); told.current()
  }, [paper, save])
  useEffect(() => { const t = setInterval(() => { time.current--; setLeft(time.current); if (time.current <= 0) end(); else if (time.current % 10 === 0) save({}) }, 1000); return () => { clearInterval(t); save({}) } }, [end, save])
  const row = useRef<HTMLDivElement>(null)
  useEffect(() => { row.current?.children[now.i]?.scrollIntoView({ block: 'nearest', inline: 'center' }) }, [now.i])
  const next = () => { if (now.i + 1 < qs.length) save({ i: now.i + 1 }); else setAsk(true) }
  return <div className="player tone-cobalt"><Top v={(now.i + 1) / qs.length} left={left} close={() => { save({}); go('topik') }} />
    <div className="p-body"><Question key={q.id} q={q} n={now.i + 1} picked={now.a[q.id]} shown={false} limit={2} pick={i => save({ a: { ...now.a, [q.id]: i } })} /></div>
    <div className="p-foot plain"><div>{L ? <p className="small muted grow">{tt('শোনার অংশে আগের প্রশ্নে ফেরা যায় না, আসল পরীক্ষার মতো।', 'In the listening part you cannot go back, as in the real exam.')}</p>
      : <div className="jump" ref={row} role="group" aria-label={tt('প্রশ্নগুলো', 'Questions')}>{qs.map((x, i) => <button key={x.id} className={`${i === now.i ? 'on' : ''} ${now.a[x.id] !== undefined ? 'set' : ''}`} aria-label={tt(`প্রশ্ন ${num(i + 1)}`, `Question ${i + 1}`)} onClick={() => save({ i })}>{i + 1}</button>)}</div>}
      <button className="btn" onClick={next}>{now.i + 1 < qs.length ? tt('পরের প্রশ্ন', 'Next') : tt('জমা দিই', 'Finish this part')}</button></div></div>
    {ask && <div className="overlay" role="dialog" aria-modal="true"><h2>{L ? tt('শোনা শেষ করবে?', 'Finish listening?') : tt('টেস্ট জমা দেবে?', 'Hand in the test?')}</h2><p>{missing ? tt(`${num(missing)}টা প্রশ্নের উত্তর দাওনি।`, `${missing} ${missing === 1 ? 'question has' : 'questions have'} no answer.`) : tt('সব প্রশ্নের উত্তর দিয়েছ।', 'You answered every question.')}</p><div className="row"><button className="btn" autoFocus onClick={() => { setAsk(false); end() }}>{L ? tt('পড়া শুরু করি', 'Start reading') : tt('জমা দিই', 'Hand it in')}</button><button className="btn plain" onClick={() => setAsk(false)}>{tt('আরেকটু দেখি', 'Keep checking')}</button></div></div>}</div>
}

function Result({ id, a, go, again }: Go & { id: string; a: Answers; again: () => void }) {
  const paper = PAPERS_T.find(p => p.id === id)!, L = paper.qs.filter(q => q.skill === 'L'), R = paper.qs.filter(q => q.skill === 'R'), l = marks(L, a), r = marks(R, a), sum = estimate(l, L.length) + estimate(r, R.length), n3 = needWriting(sum, LEVEL_3), n4 = needWriting(sum, LEVEL_4)
  const wrong = paper.qs.filter(q => a[q.id] !== q.right), [open, setOpen] = useState<string>()
  const need = (n?: number) => n === undefined ? tt('এই নম্বরে হবে না, শোনা আর পড়া বাড়াতে হবে', 'Out of reach for now: listening and reading must go up first') : n === 0 ? tt('লেখা ছাড়াই পৌঁছে যাও', 'You reach it even without writing') : tt(`লেখায় ১০০-তে ${num(n)} লাগবে`, `You need ${n} of 100 in writing`)
  return <Page tone="cobalt" title={paperName(id)} lead={tt('তোমার ফল', 'Your result')}>
    {get().topik.papers[id]?.text && <p className="note" style={{ marginBottom: 16 }}>{tt('এই ডিভাইসে কোরিয়ান কণ্ঠ ছিল না, তাই শোনার নম্বর আসলে পড়ার নম্বর।', 'This device had no Korean voice, so the listening score really shows reading.')}</p>}
    <div className="ready">{([['শোনা', 'Listening', l], ['পড়া', 'Reading', r]] as const).map(([bn, en, v], i) => <div key={en} className={i ? 'tone-wine' : 'tone-cobalt'}><p className="pct">{num(v)}/{num(25)}</p><h3>{tt(bn, en)}</h3><Bar v={v / 25} label={en} /></div>)}</div>
    <section className="sect"><h2>{tt('আসল পরীক্ষায় কী দাঁড়ায়', 'What this could mean in the real exam')}</h2><p>{tt(`শোনা আর পড়া মিলে আনুমানিক ২০০-তে ${num(sum)}।`, `Listening and reading together: about ${sum} of 200.`)}</p>
      <ul className="list" style={{ marginTop: 12 }}><li><span className={`badge ${n3 === 0 ? 'full' : n3 === undefined ? '' : 'half'}`}><b>{num(3)}</b></span><p className="grow">{tt('লেভেল ৩', 'Level 3')}: {need(n3)}</p></li><li><span className={`badge ${n4 === 0 ? 'full' : n4 === undefined ? '' : 'half'}`}><b>{num(4)}</b></span><p className="grow">{tt('লেভেল ৪', 'Level 4')}: {need(n4)}</p></li></ul>
      <p className="note small" style={{ marginTop: 14 }}>{tt('এটা আন্দাজ, সরকারি নম্বর না। আমাদের প্রশ্নগুলো আসল পরীক্ষার সহজ অর্ধেকের মতো। কঠিন অর্ধেকে (লেভেল ৫-৬) শুধু আন্দাজে চারটায় একটা ঠিক ধরে হিসাব করা।', 'This is an estimate, not an official score. Our questions are like the easier half of the real exam. For the harder half (levels 5 and 6) it counts only lucky guesses, one in four.')}</p></section>
    <section className="sect"><h2>{wrong.length ? tt(`ভুলগুলো দেখো (${num(wrong.length)})`, `Go over your mistakes (${wrong.length})`) : tt('একটাও ভুল নেই!', 'Not one mistake!')}</h2>
      {wrong.map(q => <div key={q.id} className="miss"><button aria-expanded={open === q.id} onClick={() => setOpen(open === q.id ? undefined : q.id)}><b>{tt(TYPES[q.type].bn, TYPES[q.type].en)}</b><span lang="ko">{q.opts[q.right]}</span></button>{open === q.id && <div><Question q={q} picked={a[q.id]} shown pick={() => {}} /><div className="note"><Why q={q} /></div></div>}</div>)}</section>
    <div className="row" style={{ marginTop: 28 }}><button className="btn" onClick={() => go(`topik/w-${id}`)}>{tt('এবার লেখা', 'Now the writing')}</button><button className="btn plain" onClick={again}>{tt('আবার দিই', 'Sit it again')}</button><button className="link" onClick={() => go('topik')}><ArrowLeft size={18} />TOPIK</button></div></Page>
}

function Writing({ id, go }: Go & { id: string }) {
  const w = WRITING[id], [left, setLeft] = useState<number>()
  useEffect(() => { if (left === undefined || left <= 0) return; const t = setTimeout(() => { if (left === 1) play('bell'); setLeft(left - 1) }, 1000); return () => clearTimeout(t) }, [left])
  return <Page tone="wine" title={tt(`লেখা ${num(+id.slice(1))}`, `Writing ${id.slice(1)}`)} lead={tt('লেখা অ্যাপ নিজে নম্বর দিতে পারে না। নিজে লেখো, তারপর নমুনা আর তালিকা দিয়ে মেলাও।', 'The app cannot mark writing. Write first, then compare with the model and the checklist.')}>
    <div className="row"><button className="link" onClick={() => go('topik')}><ArrowLeft size={18} />TOPIK</button>{left === undefined ? <button className="btn plain" onClick={() => setLeft(MINUTES.W * 60)}><Clock />{tt('৫০ মিনিটের ঘড়ি চালাই', 'Start the 50 minute clock')}</button> : <span className={`timer ${left < 300 ? 'late' : ''}`} role="timer"><Clock />{left ? clock(left) : tt('সময় শেষ', "Time's up")}</span>}</div>
    {w.blanks.map(b => <BlankTask key={b.no} b={b} id={`${id}-${b.no}`} />)}
    <Long id={`${id}-53`} no={53} points={30} min={200} max={300} ask="다음을 참고하여 200~300자로 글을 쓰시오. 단, 글의 제목을 쓰지 마시오." plan={w.chartPlan} model={w.chartModel} checks={CHECK_CHART}><Figure chart={w.chart} /></Long>
    <Long id={`${id}-54`} no={54} points={50} min={600} max={700} ask="다음을 주제로 하여 자신의 생각을 600~700자로 글을 쓰시오." plan={w.essayPlan} model={w.essayModel} checks={CHECK_ESSAY}><div className="passage" lang="ko"><p>{w.essay.text}</p><ul>{w.essay.asks.map(a => <li key={a}>{a}</li>)}</ul></div></Long></Page>
}
const Head = ({ no, points }: { no: number; points: number }) => <h2>{num(no)} <small className="muted">{tt(`${num(points)} নম্বর`, `${points} points`)}</small></h2>
const draft = (id: string, v: string) => patch(t => ({ drafts: { ...t.drafts, [id]: v } }))
function BlankTask({ b, id }: { b: WritingSet['blanks'][number]; id: string }) {
  const s = useStore(), [shown, setShown] = useState(false), [kb, setKb] = useState<string>()
  const line = (mark: string, answers: string[]) => { const key = `${id}${mark}`, v = s.topik.drafts[key] ?? '', ok = fits(v, answers); return <div style={{ marginTop: 14 }}><label className="lab" htmlFor={key}>{mark}</label><input id={key} className="field" lang="ko" autoComplete="off" value={v} onFocus={() => kb && setKb(key)} onChange={e => draft(key, e.target.value)} />{shown && <p className="small" style={{ marginTop: 6, color: ok ? 'var(--good)' : undefined }}>{ok ? tt('নমুনার সাথে হুবহু মিলেছে।', 'Exactly like a model answer.') : tt('নমুনা উত্তর (অন্যভাবেও ঠিক হতে পারে):', 'Model answers (yours may also be right):')} <b lang="ko">{answers.join(' / ')}</b></p>}</div> }
  return <section className="sect"><Head no={b.no} points={10} /><p lang="ko" className="tq-ask">다음 글의 ㉠과 ㉡에 알맞은 말을 각각 쓰시오.</p><div className="passage" lang="ko">{b.text.split('\n').map(l => <p key={l}>{l}</p>)}</div>
    {line('㉠', b.a)}{line('㉡', b.b)}{shown && <div className="note" style={{ marginTop: 14 }}><p lang="bn">{b.tip.bn}</p><p className="small">{b.tip.en}</p></div>}
    <div className="row" style={{ marginTop: 14 }}><button className="btn" onClick={() => setShown(!shown)}>{shown ? tt('নমুনা লুকাই', 'Hide the model') : tt('মিলিয়ে দেখি', 'Compare')}</button><button className="link" onClick={() => setKb(kb ? undefined : `${id}㉠`)}>{tt('কোরিয়ান কিবোর্ড', 'Korean keyboard')}</button></div>
    {kb && <><p className="small muted">{tt('লিখছ', 'Typing in')}: {kb.slice(-1)}</p><Keyboard value={s.topik.drafts[kb] ?? ''} onChange={v => draft(kb, v)} /></>}</section>
}
const Figure = ({ chart }: { chart: WritingSet['chart'] }) => <figure className="figure" lang="ko"><figcaption><b>{chart.title}</b><span>조사 대상: {chart.who}</span></figcaption>{chart.bars.map(([l, v]) => <div key={l}><span>{l}</span><i style={{ width: `${v * 1.3}%` }} /><b>{v}{chart.unit}</b></div>)}<ul>{chart.facts.map(f => <li key={f}>{f}</li>)}</ul></figure>
function Long({ id, no, points, min, max, ask, plan, model, checks, children }: { id: string; no: number; points: number; min: number; max: number; ask: string; plan: { bn: string; en: string }; model: string; checks: { bn: string; en: string }[]; children: ReactNode }) {
  const s = useStore(), v = s.topik.drafts[id] ?? '', n = letters(v), [shown, setShown] = useState(false), [hint, setHint] = useState(false), [kb, setKb] = useState(false), [ticks, setTicks] = useState<number[]>([])
  return <section className="sect"><Head no={no} points={points} /><p lang="ko" className="tq-ask">{ask}</p>{children}
    <button className="link" aria-expanded={hint} onClick={() => setHint(!hint)}>{tt('কীভাবে সাজাব?', 'How do I plan it?')}</button>{hint && <div className="note" style={{ marginBottom: 14 }}><p lang="bn">{plan.bn}</p><p className="small">{plan.en}</p></div>}
    <textarea className="field area" lang="ko" rows={no === 54 ? 14 : 8} value={v} onChange={e => draft(id, e.target.value)} aria-label={tt(`${num(no)} নম্বরের উত্তর`, `Answer to question ${no}`)} />
    <p className="small" style={{ color: n > max ? 'var(--bad)' : n >= min ? 'var(--good)' : 'var(--ink-3)' }}>{tt(`${num(n)} অক্ষর (লাগবে ${num(min)} থেকে ${num(max)})`, `${n} characters (aim for ${min} to ${max})`)}</p>
    <div className="row"><button className="btn" onClick={() => setShown(!shown)}>{shown ? tt('নমুনা লুকাই', 'Hide the model') : tt('নমুনা দেখি', 'Show the model')}</button><button className="link" onClick={() => setKb(!kb)}>{tt('কোরিয়ান কিবোর্ড', 'Korean keyboard')}</button></div>{kb && <Keyboard value={v} onChange={x => draft(id, x)} />}
    {shown && <><div className="passage" lang="ko" style={{ marginTop: 16 }}>{model.split('\n').map(p => <p key={p}>{p}</p>)}<Say text={model.split('\n')[0]} /></div><h3 style={{ margin: '18px 0 8px' }}>{tt('নিজেই যাচাই করো', 'Check your own work')}</h3>
      <ul className="ticks">{checks.map((c, i) => <li key={c.en}><button role="checkbox" aria-checked={ticks.includes(i)} onClick={() => setTicks(ticks.includes(i) ? ticks.filter(x => x !== i) : [...ticks, i])}><i>{ticks.includes(i) && <Check />}</i><span>{tt(c.bn, c.en)}</span></button></li>)}</ul></>}</section>
}
