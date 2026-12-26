import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, Headphones, Play, Square } from 'lucide-react'
import { byId, JOBS, LESSONS, MAIN, UNITS } from '../content'
import pairsRaw from '../content/pairs.txt?raw'
import { ASK, HEAR, READ, TALKS, textById, type Text } from '../content/texts'
import { hasKorean, hush, play, speak } from '../lib/audio'
import { shuffle } from '../lib/exercises'
import { jobWords } from '../lib/jobwords'
import { norm } from '../lib/korean'
import { dueSents, remember, sentByKey, sentsOf, type Sent } from '../lib/memo'
import type { Fix } from '../lib/parse'
import { nextLesson } from '../lib/progress'
import { findStop, loopOf, sitting } from '../lib/revise'
import { earn, get, recordSkill, useStore, type State } from '../lib/store'
import type { Item, Lesson, Line, Question, Skill, Tri } from '../lib/types'
import { Explain, Gloss, Helps, Sounds } from '../ui/Break'
import { Keyboard } from '../ui/Keyboard'
import { Loop } from '../ui/Loop'
import { Bird, Both, num, Page, Say, tt } from '../ui/kit'
import { SayBack, Record } from '../ui/SayBack'
import { Trace, traceable, type TraceMode } from '../ui/Trace'

type Go = (h: string) => void
const PARTS = [
  ['read', '읽기', 'পড়া', 'Reading', 'ছোট থেকে বড় লেখা, প্রতিটা শব্দ ভেঙে', 'Short to long texts, every word explained', 'cobalt'],
  ['listen', '듣기', 'শোনা', 'Listening', 'আগে কানে শোনো, পরে লেখা দেখো', 'Hear it first, then see the text', 'wine'],
  ['speak', '말하기', 'বলা', 'Speaking', 'শুনে বলো, প্রশ্নের উত্তর দাও', 'Repeat, answer questions, tell sounds apart', 'job'],
  ['write', '쓰기', 'লেখা', 'Writing', 'ডট ধরে হাতে লেখা শেখো', 'Learn handwriting over dotted lines', 'plum'],
  ['sent', '문장', 'বাক্য', 'Sentences', 'লেসন ধরে বাক্য মুখস্থ', 'Memorise sentences lesson by lesson', 'forest'],
  ['talk', '대화', 'কথোপকথন', 'Dialogues', 'আসল পরিস্থিতির কথা, এক চরিত্রে তুমি', 'Real talks, with you in one role', 'wine']
] as const
const doneMain = (s: State) => MAIN.reduce((n, l) => (s.done[l.id] ? l.n : n), 0)
const Back = ({ to, go, children }: { to: string; go: Go; children: ReactNode }) => <button className="link" onClick={() => go(to)}><ArrowLeft size={18} />{children}</button>

export function Practice({ arg, go }: { arg: string; go: Go }) {
  const [part, id = ''] = arg.split('/')
  useEffect(() => () => hush(), [arg])
  if (part === 'read') { const t = textById.get(id); return t ? <Reading key={id} t={t} go={go} /> : <Texts kind="read" list={READ} go={go} /> }
  if (part === 'listen') { const t = textById.get(id); return t ? <Hearing key={id} t={t} go={go} /> : <Texts kind="listen" list={HEAR} go={go} /> }
  if (part === 'talk') { const t = textById.get(id), l = byId.get(id); return t || l ? <Talking key={id} src={t ?? l!} go={go} /> : <Talks go={go} /> }
  if (part === 'speak') { const t = textById.get(id), l = byId.get(id); return t ? <Asking key={id} t={t} go={go} /> : l ? <Shadow key={id} l={l} go={go} /> : <Speaking go={go} /> }
  if (part === 'write') return id ? <Writing key={id} id={id} go={go} /> : <Writes go={go} />
  if (part === 'sent') { const l = byId.get(id); return id === 'due' ? <Drill key="due" back="practice/sent" go={go} list={dueSents().flatMap(k => sentByKey(k) ?? []).slice(0, 20)} /> : l ? <Sentences key={id} l={l} go={go} /> : <Sents go={go} /> }
  if (part === 'loop') { const o = get().own.find(x => x.id === id), l = byId.get(id), ls = findStop(id)?.lessons ?? (l && [l]); return o ? <Looping key={id} title={o.name || tt('নিজের রিভিশন', 'My revision')} list={() => sitting(o)} back="revise" go={go} /> : ls ? <Looping key={id} title={ls.map(x => tt(x.bn, x.en)).join(' + ')} list={() => loopOf(ls)} back="practice/loop" go={go} /> : <Loops go={go} /> }
  return <Hub go={go} />
}
function Hub({ go }: { go: Go }) {
  const s = useStore(), due = dueSents(s).length, count = (l: { id: string }[]) => l.filter(t => s.prac.got[t.id]).length, memo = Object.keys(s.prac.memo).length
  const state: Record<string, string> = { read: `${num(count(READ))} / ${num(READ.length)}`, listen: `${num(count(HEAR))} / ${num(HEAR.length)}`, talk: `${num(count(TALKS))} / ${num(TALKS.length)}`, speak: `${num(count(ASK))} / ${num(ASK.length)}`, sent: tt(`${num(memo)}টা মুখস্থের খাতায়`, `${memo} being memorised`), write: '' }
  return <Page title={tt('অনুশীলন', 'Practice')} lead={tt('যে স্কিলে জোর দিতে চাও সেটা বেছে নাও। লেসনের সাথে মিলিয়ে, নিজের মতো করে।', 'Pick the skill you want to work on. It follows the lessons, at your own pace.')}>
    {due > 0 && <button className="note due" onClick={() => go('practice/sent/due')}><b>{tt(`${num(due)}টা বাক্য আজ আবার বলার দিন`, `${due} sentences to say again today`)}</b><ArrowRight size={20} /></button>}
    <button className="note due" onClick={() => go('practice/loop')}><b>{tt('শুনে শুনে মুখস্থ: লেসনের শব্দ আর বাক্য বারবার বাজবে', 'Learn by ear: the words and sentences of a lesson on repeat')}</b><Headphones size={20} /></button>
    <div className="hub">{PARTS.map(([id, ko, bn, en, a, b, tone]) => <button key={id} className={`tone-${tone}`} onClick={() => go(`practice/${id}`)}><span className="hub-ko" lang="ko">{ko}</span><span><strong>{tt(bn, en)}</strong><span>{tt(a, b)}</span></span>{state[id] && <small>{state[id]}</small>}</button>)}</div>
  </Page>
}

const Levels = ({ level, pick, jobs }: { level: number; pick: (n: number) => void; jobs?: boolean }) => <div className={`levels slim${jobs ? ' five' : ''}`} role="tablist">{[1, 2, 3, 4, ...(jobs ? [5] : [])].map(n => <button key={n} role="tab" aria-selected={level === n} className={level === n ? 'on' : ''} onClick={() => pick(n)}><b>{n === 5 ? tt('কাজ', 'Job') : tt(`লেভেল ${num(n)}`, `Level ${n}`)}</b></button>)}</div>
const levelNow = (s: State) => UNITS.find(u => u.to >= Math.max(1, doneMain(s)))?.level ?? 1
function Rows({ list, to, go }: { list: Text[]; to: string; go: Go }) {
  const s = useStore(), at = doneMain(s)
  return <ul className="list texts">{list.map(t => <li key={t.id}><button onClick={() => go(`practice/${to}/${t.id}`)}><span className="grow"><b className="ko" lang="ko">{t.ko}</b><span>{tt(t.bn, t.en)}</span></span><span className="small muted">{tt(`${num(t.words)} শব্দ`, `${t.words} words`)}<br />{at >= t.at ? tt('তোমার জন্য ঠিক', 'Right for you') : tt(`লেসন ${num(t.at)}-এর পর সহজ`, `Easier after lesson ${t.at}`)}</span>{s.prac.got[t.id] ? <Check className="v-yes" aria-label={tt('শেষ', 'done')} /> : <ArrowRight size={19} />}</button></li>)}</ul>
}
function Texts({ kind, list, go }: { kind: 'read' | 'listen'; list: Text[]; go: Go }) {
  const s = useStore(), [level, setLevel] = useState(() => levelNow(s))
  return <div className={`page tone-${kind === 'read' ? 'cobalt' : 'wine'}`}><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{kind === 'read' ? tt('পড়া', 'Reading') : tt('শোনা', 'Listening')}</h1>
    <p className="lead">{kind === 'read' ? tt('ছোট লেখা দিয়ে শুরু, শেষে ১৩০ শব্দের বেশি। প্রতিটা শব্দের নিচে উচ্চারণ আর অর্থ, চাপ দিলে পার্টিকেল আর বানান।', 'Start with a few lines and end with more than 130 words. Sound and meaning stand under each word. Tap a word for its particle and spelling.') : tt('আগে লেখা ছাড়া শোনো, প্রশ্নের উত্তর দাও, তারপর লেখা মিলিয়ে দেখো।', 'Listen without the text, answer the questions, then check it against the text.')}</p>
    <Levels level={level} pick={setLevel} /><Rows list={list.filter(t => t.level === level)} to={kind} go={go} /></div>
}
/** Lessons by level and unit, for practice that follows the course. */
function Lessons({ to, go, has = () => true }: { to: string; go: Go; has?: (l: Lesson) => boolean }) {
  const s = useStore(), now = nextLesson(s), [level, setLevel] = useState(() => levelNow(s))
  const row = (l: Lesson) => <li key={l.id}><button onClick={() => go(`practice/${to}/${l.id}`)}><span className="no">{l.kind === 'job' ? l.id : num(l.n)}</span><span className="grow"><b>{tt(l.bn, l.en)}</b><span lang="ko">{l.ko}</span></span>{s.done[l.id] ? <Check className="v-yes" aria-label={tt('লেসন শেষ', 'lesson done')} /> : <ArrowRight size={19} />}</button></li>
  return <><Levels level={level} pick={setLevel} jobs />{level === 5 ? <ul className="list texts">{JOBS.filter(has).map(row)}</ul> : UNITS.filter(u => u.level === level).map(u => { const ls = MAIN.slice(u.from - 1, u.to).filter(has); return ls.length ? <details className="det unit-list" key={u.from} open={!!now && now.at >= u.from && now.at <= u.to}><summary>{tt(u.bn, u.en)} <span className="small muted">{tt(`লেসন ${num(u.from)} থেকে ${num(u.to)}`, `Lessons ${u.from} to ${u.to}`)}</span></summary><ul className="list texts">{ls.map(row)}</ul></details> : null })}</>
}

/** Questions under a text. Each answer is marked at once; a wrong one can be tried again. */
function Quiz({ list, skill, onDone }: { list: Question[]; skill: Skill; onDone: () => void }) {
  const mix = useMemo(() => list.map(q => shuffle(q.options.map((_, i) => i))), [list]), [got, setGot] = useState<Record<number, number[]>>({})
  const right = (n: number, a = got) => a[n]?.includes(0)
  const choose = (n: number, i: number) => {
    if (right(n) || got[n]?.includes(i)) return
    if (!got[n]) recordSkill(skill, i === 0)
    const a = { ...got, [n]: [...(got[n] ?? []), i] }; setGot(a); play(i ? 'wrong' : 'right')
    if (list.every((_, k) => right(k, a))) onDone()
  }
  return <section className="sect"><h2>{tt('বুঝেছ কি?', 'Did you get it?')}</h2>{list.map((q, n) => <div key={n} className="quiz"><p><b lang="bn">{q.bn}</b> <span className="en small">{q.en}</span></p><div className="opts">{mix[n].map(i => <button key={i} className={`opt${got[n]?.includes(i) ? (i ? ' no' : ' yes') : ''}`} disabled={right(n) || got[n]?.includes(i)} onClick={() => choose(n, i)}><b lang="bn">{q.options[i].bn}</b><span className="en small">{q.options[i].en}</span></button>)}</div></div>)}</section>
}
const Won = ({ xp, go, next, to }: { xp: number; go: Go; next?: { id: string; ko: string }; to: string }) => <div className="note won" role="status"><Bird mood="happy" /><div><b>{tt('দারুণ, পুরোটা শেষ!', 'Well done, all of it!')}</b> {xp > 0 && <span>+{num(xp)} XP</span>}{next && <p><button className="link" onClick={() => go(`${to}/${next.id}`)}>{tt('পরেরটা', 'Next')}: <span lang="ko">{next.ko}</span></button></p>}</div></div>
const after = (list: Text[], t: Text) => list[list.indexOf(t) + 1]
/** Plays lines one after another and tells which one is being read. */
function usePlay(lines: readonly (Tri & { who?: 'A' | 'B' })[]) {
  const [at, setAt] = useState(-1), run = useRef(0)
  useEffect(() => () => { run.current = -1 }, [])
  const stop = () => { run.current++; hush(); setAt(-1) }
  async function all(rate?: number) {
    const me = ++run.current
    for (let i = 0; i < lines.length; i++) { if (run.current !== me) return; setAt(i); await speak(lines[i].ko, { who: lines[i].who, rate }) }
    if (run.current === me) setAt(-1)
  }
  return { at, all, stop }
}
const NoVoice = () => (hasKorean() ? null : <p className="note small" style={{ marginBottom: 14 }}>{tt('এই ডিভাইসে কোরিয়ান কণ্ঠ নেই। ফোনের সেটিংসে Text-to-speech থেকে কোরিয়ান নামাও, অথবা Chrome ব্যবহার করো।', 'This device has no Korean voice. Add Korean in your text-to-speech settings, or use Chrome.')}</p>)

function Reading({ t, go }: { t: Text; go: Go }) {
  const p = usePlay(t.lines), [xp, setXp] = useState<number>()
  return <div className="page tone-cobalt"><Back to="practice/read" go={go}>{tt('সব লেখা', 'All texts')}</Back><h1 lang="ko" className="ko-h">{t.ko}</h1><p className="lead">{tt(t.bn, t.en)}. {tt(`${num(t.words)} শব্দ`, `${t.words} words`)}</p>
    <NoVoice /><Helps />
    <div className="row" style={{ marginBottom: 18 }}>{p.at < 0 ? <button className="btn" onClick={() => p.all()}><Play />{tt('পুরোটা শোনো', 'Hear all of it')}</button> : <button className="btn" onClick={p.stop}><Square />{tt('থামাও', 'Stop')}</button>}<button className="btn plain" onClick={() => p.all(0.6)}>{tt('আস্তে', 'Slowly')}</button></div>
    <div className="reader">{t.lines.map((l, i) => <div key={i} className={p.at === i ? 'on' : ''}><Gloss t={l} fix={t.fix} who={t.solo ? undefined : l.who} /></div>)}</div>
    <Quiz list={t.questions} skill="R" onDone={() => setXp(earn(t.id, 15))} />{xp !== undefined && <Won xp={xp} go={go} to="practice/read" next={after(READ, t)} />}
    <section className="sect"><h2>{tt('এবার জোরে পড়ো', 'Now read it aloud')}</h2><p className="muted" style={{ marginBottom: 12 }}>{tt('রেকর্ড করে ওপরের কণ্ঠের সাথে মিলিয়ে শোনো।', 'Record yourself and compare with the voice above.')}</p><div className="row"><Record /></div></section></div>
}
/** A few words are taken out of the text, to be caught by ear. */
function gaps(t: Text) {
  const words = t.lines.flatMap(l => l.ko.split(' ').map(w => w.replace(/[^가-힣]/g, ''))).filter(w => w.length > 1)
  return shuffle(t.lines.map((l, line) => ({ l, line }))).filter(x => x.l.ko.split(' ').length > 2).slice(0, 3).map(({ l, line }) => {
    const ws = l.ko.split(' '), hole = shuffle(ws.map((_, i) => i).filter(i => ws[i].replace(/[^가-힣]/g, '').length > 1))[0] ?? 0, right = ws[hole].replace(/[^가-힣]/g, '')
    return { l, line, hole, right, opts: shuffle([right, ...shuffle([...new Set(words)].filter(w => w !== right)).slice(0, 2)]) }
  })
}
function Hearing({ t, go }: { t: Text; go: Go }) {
  const p = usePlay(t.lines), [show, setShow] = useState(!hasKorean()), [xp, setXp] = useState<number>(), [rate, setRate] = useState(0.85), holes = useMemo(() => gaps(t), [t]), [a, setA] = useState<Record<number, string>>({})
  return <div className="page tone-wine"><Back to="practice/listen" go={go}>{tt('সব শোনার লেখা', 'All listening')}</Back><h1 lang="ko" className="ko-h">{t.ko}</h1><p className="lead">{tt(t.bn, t.en)}</p><NoVoice />
    <div className="listen">{p.at < 0 ? <button className="say big" aria-label={tt('শোনো', 'Listen')} onClick={() => p.all(rate)}><Headphones /></button> : <button className="say big on" aria-label={tt('থামাও', 'Stop')} onClick={p.stop}><Square /></button>}
      <div className="chips" role="group" aria-label={tt('গতি', 'Speed')}>{([[0.6, 'আস্তে', 'Slow'], [0.85, 'মাঝারি', 'Medium'], [1.05, 'আসল গতি', 'Natural']] as const).map(([r, x, y]) => <button key={r} className={`chip ${rate === r ? 'on' : ''}`} aria-pressed={rate === r} onClick={() => setRate(r)}>{tt(x, y)}</button>)}</div></div>
    <Quiz list={t.questions} skill="L" onDone={() => { setXp(earn(t.id, 15)); setShow(true) }} />{xp !== undefined && <Won xp={xp} go={go} to="practice/listen" next={after(HEAR, t)} />}
    <section className="sect"><h2>{tt('কোন শব্দটা শুনলে?', 'Which word did you hear?')}</h2>{holes.map((h, i) => <div className="quiz" key={i}><div className="row" style={{ flexWrap: 'nowrap' }}><Say text={h.l.ko} rate={rate} who={h.l.who} /><p className="ko" lang="ko">{h.l.ko.split(' ').map((w, k) => (k === h.hole ? (a[i] === h.right ? <b key={k} className="v-yes">{w} </b> : <span key={k}><span className="hole">{'\u2003\u2003'}</span> </span>) : `${w} `))}</p></div><div className="chips" style={{ margin: '10px 0 0' }}>{h.opts.map(o => <button key={o} lang="ko" className={`chip ${a[i] === o ? (o === h.right ? 'yes' : 'no') : ''}`} disabled={a[i] === h.right} onClick={() => { setA({ ...a, [i]: o }); play(o === h.right ? 'right' : 'wrong') }}>{o}</button>)}</div></div>)}</section>
    <section className="sect"><h2>{tt('পুরো লেখা', 'The full text')}</h2>{show ? <><Helps /><div className="reader">{t.lines.map((l, i) => <div key={i} className={p.at === i ? 'on' : ''}><Gloss t={l} fix={t.fix} who={t.solo ? undefined : l.who} /></div>)}</div></> : <><p className="muted" style={{ marginBottom: 12 }}>{tt('আগে কানে ধরার চেষ্টা করো। সব উত্তর ঠিক হলে লেখা নিজেই খুলবে।', 'Try to catch it by ear first. The text opens once your answers are right.')}</p><button className="btn plain" onClick={() => setShow(true)}>{tt('এখনই দেখাও', 'Show it now')}</button></>}</section></div>
}

function Talks({ go }: { go: Go }) {
  const s = useStore(), [own, setOwn] = useState(false), [level, setLevel] = useState(() => levelNow(s))
  return <div className="page tone-wine"><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{tt('কথোপকথন', 'Dialogues')}</h1><p className="lead">{tt('শোনো, ভেঙে বোঝো, তারপর এক চরিত্র হয়ে নিজে কথা বলো।', 'Listen, take it apart, then play one of the people yourself.')}</p>
    <div className="chips"><button className={`chip ${own ? '' : 'on'}`} aria-pressed={!own} onClick={() => setOwn(false)}>{tt('বড় কথোপকথন', 'Long talks')}</button><button className={`chip ${own ? 'on' : ''}`} aria-pressed={own} onClick={() => setOwn(true)}>{tt('লেসনের কথোপকথন', 'Talks from lessons')}</button></div>
    {own ? <Lessons to="talk" go={go} has={l => l.dialog.some(d => d.who === 'B')} /> : <><Levels level={level} pick={setLevel} /><Rows list={TALKS.filter(t => t.level === level)} to="talk" go={go} /></>}</div>
}
function Talking({ src, go }: { src: Text | Lesson; go: Go }) {
  const lesson = 'dialog' in src ? src : undefined, lines: Line[] = lesson ? lesson.dialog : (src as Text).lines, fix: Fix | undefined = lesson ? undefined : (src as Text).fix, qs = useMemo(() => (lesson ? [lesson.question] : (src as Text).questions), [src])
  const p = usePlay(lines), [role, setRole] = useState<'A' | 'B'>(), [xp, setXp] = useState<number>()
  if (role) return <Role lines={lines} lesson={lesson?.id} me={role} end={() => setRole(undefined)} />
  return <div className="page tone-wine"><Back to="practice/talk" go={go}>{tt('সব কথোপকথন', 'All dialogues')}</Back><h1 lang="ko" className="ko-h">{src.ko}</h1><p className="lead">{tt(src.bn, src.en)}</p><NoVoice /><Helps />
    <div className="row" style={{ marginBottom: 18 }}>{p.at < 0 ? <button className="btn" onClick={() => p.all()}><Play />{tt('পুরোটা শোনো', 'Hear all of it')}</button> : <button className="btn" onClick={p.stop}><Square />{tt('থামাও', 'Stop')}</button>}</div>
    <div className="talk">{lines.map((l, i) => <div key={i} className={`bubble ${l.who === 'B' ? 'me' : ''}${p.at === i ? ' on' : ''}`}><div><Gloss t={l} lesson={lesson?.id} fix={fix} who={l.who} /></div></div>)}</div>
    <section className="sect"><h2>{tt('এবার তুমি বলো', 'Now you talk')}</h2><p className="muted" style={{ marginBottom: 12 }}>{tt('একজনের কথা অ্যাপ বলবে, আরেকজনেরটা তুমি।', 'The app speaks for one person and you speak for the other.')}</p><div className="row"><button className="btn" onClick={() => setRole('A')}>{tt('আমি প্রথম জন', 'I am the first person')}</button>{lines.some(l => l.who === 'B') && <button className="btn plain" onClick={() => setRole('B')}>{tt('আমি দ্বিতীয় জন', 'I am the second person')}</button>}</div></section>
    <Quiz list={qs} skill="R" onDone={() => setXp(earn(src.id, 15))} />{xp !== undefined && <Won xp={xp} go={go} to="practice/talk" next={lesson ? undefined : after(TALKS, src as Text)} />}</div>
}
function Role({ lines, lesson, me, end }: { lines: Line[]; lesson?: string; me: 'A' | 'B'; end: () => void }) {
  const [at, setAt] = useState(0), [blind, setBlind] = useState(false), l = lines[at], mine = l?.who === me, foot = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    foot.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
    if (l && !mine) void speak(l.ko, { who: l.who }).then(async ok => { if (!ok) await new Promise(r => setTimeout(r, 900 + l.ko.length * 90)); if (live) setAt(at + 1) })
    if (!l) { earn(`role:${lesson ?? lines[0].ko}:${me}`, 10); play('done') }
    return () => { live = false; hush() }
  }, [at]) // eslint-disable-line
  return <div className="page tone-wine"><button className="link" onClick={end}><ArrowLeft size={18} />{tt('কথোপকথনে ফিরি', 'Back to the talk')}</button><h1>{tt('এবার তুমি বলো', 'Now you talk')}</h1>
    <div className="chips"><button className={`chip ${blind ? 'on' : ''}`} aria-pressed={blind} onClick={() => setBlind(!blind)}>{tt('আমার কথা লুকিয়ে রাখো (কঠিন)', 'Hide my lines (harder)')}</button></div>
    <div className="talk">{lines.slice(0, at + 1).map((x, i) => <div key={i} className={`bubble ${x.who === me ? 'me' : ''}${i === at ? ' on' : ''}`}><div>{i === at && x.who === me ? <><Both t={x} /><SayBack key={`${i}${blind}`} t={x} who={x.who} hidden={blind} /><button className="btn good" style={{ marginTop: 12 }} onClick={() => setAt(at + 1)}>{tt('বলেছি, এগিয়ে যাও', 'Said it, go on')}</button></> : <><p lang="ko">{x.ko}</p><Both t={x} /><Explain t={x} lesson={lesson} /></>}</div></div>)}</div>
    {!l && <div className="note won" role="status"><Bird mood="happy" /><div><b>{tt('পুরো কথাটা চালিয়ে গেলে!', 'You kept the whole talk going!')}</b><div className="row" style={{ marginTop: 10 }}><button className="btn" onClick={() => setAt(0)}>{tt('আবার', 'Again')}</button><button className="btn plain" onClick={end}>{tt('শেষ', 'Done')}</button></div></div></div>}<div ref={foot} /></div>
}

function Speaking({ go }: { go: Go }) {
  const s = useStore(), [tab, setTab] = useState<'ask' | 'shadow' | 'pairs'>('ask'), at = doneMain(s)
  return <div className="page tone-job"><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{tt('বলা', 'Speaking')}</h1><p className="lead">{tt('জোরে বলো, রেকর্ড করো, মিলিয়ে শোনো। মুখের অভ্যাসই আসল।', 'Say it aloud, record it, compare. Speaking is a habit of the mouth.')}</p>
    <div className="chips">{([['ask', 'প্রশ্নের উত্তর', 'Answer questions'], ['shadow', 'শুনে শুনে বলা', 'Listen and repeat'], ['pairs', 'কাছাকাছি শব্দ', 'Close sounds']] as const).map(([k, a, b]) => <button key={k} className={`chip ${tab === k ? 'on' : ''}`} aria-pressed={tab === k} onClick={() => setTab(k)}>{tt(a, b)}</button>)}</div>
    {tab === 'ask' ? <ul className="list texts">{ASK.map(t => <li key={t.id}><button onClick={() => go(`practice/speak/${t.id}`)}><span className="grow"><b lang="ko" className="ko">{t.ko}</b><span>{tt(t.bn, t.en)}</span></span>{at < t.at && <span className="small muted">{tt(`লেসন ${num(t.at)}-এর পর সহজ`, `Easier after lesson ${t.at}`)}</span>}{s.prac.got[t.id] ? <Check className="v-yes" aria-label={tt('শেষ', 'done')} /> : <ArrowRight size={19} />}</button></li>)}</ul> : tab === 'shadow' ? <Lessons to="speak" go={go} /> : <Pairs />}</div>
}
function Asking({ t, go }: { t: Text; go: Go }) {
  const [show, setShow] = useState(false), [xp, setXp] = useState<number>()
  return <div className="page tone-job"><Back to="practice/speak" go={go}>{tt('সব প্রশ্ন', 'All questions')}</Back><div style={{ margin: '14px 0 22px' }}><Gloss t={{ ko: t.ko, bn: t.bn, en: t.en }} fix={t.fix} all /></div>
    <section><h2>{tt('আগে নিজে বলো', 'Answer it yourself first')}</h2><p className="muted" style={{ margin: '6px 0 12px' }}>{tt('ভুল হলেও সমস্যা নেই। দুই-তিনটা বাক্য বলো আর রেকর্ড করো।', 'Mistakes are fine. Say two or three sentences and record them.')}</p><div className="row"><Record />{!show && <button className="btn" onClick={() => setShow(true)}>{tt('নমুনা উত্তর দেখি', 'Show a model answer')}</button>}</div></section>
    {show && <section className="sect"><h2>{tt('নমুনা উত্তর', 'Model answer')}</h2><p className="muted" style={{ margin: '6px 0 6px' }}>{tt('একটা একটা করে শোনো আর বলো। নিজের তথ্য বসিয়ে নাও।', 'Listen and repeat line by line. Put in your own details.')}</p>{t.lines.map((l, i) => <div key={i} className="shadow"><Gloss t={l} fix={t.fix} /><SayBack t={l} /></div>)}
      <button className="btn" onClick={() => setXp(earn(t.id, 15))}>{tt('বলা শেষ', 'I said it all')}</button>{xp !== undefined && <Won xp={xp} go={go} to="practice/speak" next={after(ASK, t)} />}</section>}</div>
}
function Shadow({ l, go }: { l: Lesson; go: Go }) {
  const list = sentsOf(l), [i, setI] = useState(0), x = list[i]
  return <div className="page tone-job"><Back to="practice/speak" go={go}>{tt('বলা', 'Speaking')}</Back><h1>{tt(l.bn, l.en)}</h1><p className="lead">{tt('শোনো, সাথে সাথে একই সুরে বলো। তিনবার করে।', 'Listen, then repeat at once in the same tune. Three times each.')} {num(Math.min(i + 1, list.length))} / {num(list.length)}</p>
    {x ? <div className="shadow" key={x.key}><Gloss t={x.t} lesson={x.lesson} all /><SayBack t={x.t} /><div className="row" style={{ marginTop: 18 }}><button className="btn plain" disabled={!i} onClick={() => setI(i - 1)}>{tt('আগেরটা', 'Previous')}</button><button className="btn" onClick={() => { earn(`s:${x.key}`, 2); setI(i + 1) }}>{tt('পরেরটা', 'Next')}</button></div></div> : <Won xp={0} go={go} to="practice/speak" next={LESSONS.filter(o => o.kind === l.kind)[LESSONS.filter(o => o.kind === l.kind).indexOf(l) + 1]} />}</div>
}
const PAIRS: Tri[][] = pairsRaw.trim().split(/\r?\n/).map(l => l.split('|').map(x => { const [ko, bn, en] = x.split(':'); return { ko, bn, en } }))
/** Sounds that a Bangla ear mixes up: hear one, choose which it was. */
function Pairs() {
  const deal = () => { const p = PAIRS[Math.floor(Math.random() * PAIRS.length)]; return { p, w: p[Math.floor(Math.random() * p.length)] } }
  const [{ p, w }, setQ] = useState(deal), [sel, setSel] = useState<Tri>(), [score, setScore] = useState([0, 0]), voice = hasKorean()
  const next = () => { const q = deal(); setQ(q); setSel(undefined); void speak(q.w.ko, { rate: 0.8 }) }
  return <><NoVoice />{voice && <div className="pairs"><div className="row"><Say text={w.ko} big rate={0.8} /><p>{tt('কোনটা শুনলে?', 'Which one was it?')} <b>{num(score[0])} / {num(score[1])}</b></p></div>
    <div className="opts" style={{ marginTop: 18 }}>{p.map(o => <button key={o.ko} className={`opt${sel ? (o === w ? ' yes' : o === sel ? ' no' : '') : ''}`} disabled={!!sel} onClick={() => { setSel(o); setScore([score[0] + (o === w ? 1 : 0), score[1] + 1]); play(o === w ? 'right' : 'wrong'); recordSkill('L', o === w); if (o === w) earn(`p:${p[0].ko}`, 1) }}><b lang="ko">{o.ko}</b><span className="small">{tt(o.bn, o.en)}</span></button>)}</div>{sel && <button className="btn" style={{ marginTop: 16 }} autoFocus onClick={next}>{tt('পরেরটা', 'Next')}</button>}</div>}
    <section className="sect"><h2>{tt('পাশাপাশি শোনো', 'Hear them side by side')}</h2><ul className="list">{PAIRS.map((g, i) => <li key={i} className="pair-row">{g.map(x => <span key={x.ko}><Say text={x.ko} rate={0.8} /><span><b lang="ko">{x.ko}</b><span className="small">{tt(x.bn, x.en)}</span></span></span>)}</li>)}</ul></section></>
}

/** Hands-free listening, round and round. */
function Loops({ go }: { go: Go }) {
  return <div className="page tone-wine"><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{tt('শুনে শুনে মুখস্থ', 'Learn by ear')}</h1><p className="lead">{tt('লেসন বেছে নাও। প্রতিটা শব্দ কয়েকবার, তারপর তার বাক্য। থামানো পর্যন্ত ঘুরে ঘুরে চলবে।', 'Pick a lesson. Each word plays a few times, then its sentence. It goes round until you stop it.')}</p><Lessons to="loop" go={go} /></div>
}
function Looping({ title, list: make, back, go }: { title: string; list: () => Item[]; back: string; go: Go }) {
  const [list] = useState(make)
  return <div className="page tone-wine"><Back to={back} go={go}>{tt('ফিরে যাই', 'Back')}</Back><h1>{title}</h1><p className="lead">{tt('সাথে সাথে জোরে বলো। স্ক্রিন চালু রাখো, বন্ধ হলে কণ্ঠ থেমে যেতে পারে।', 'Say it aloud along with the voice. Keep the screen on; the voice may stop when it turns off.')}</p><NoVoice /><Loop list={list} full /></div>
}
function Sents({ go }: { go: Go }) {
  const s = useStore(), due = dueSents(s).length
  return <div className="page tone-forest"><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{tt('বাক্য মুখস্থ', 'Sentences by heart')}</h1><p className="lead">{tt('লেসন বেছে নাও। বাক্য শোনো, শব্দ লুকিয়ে বলো, শেষে শুধু বাংলা দেখে। মুখস্থ বাক্য ঠিক দিনে আবার ফিরে আসবে।', 'Pick a lesson. Hear the sentence, say it with words hidden, then from the Bangla alone. It comes back on the right days.')}</p>
    {due > 0 && <button className="note due" onClick={() => go('practice/sent/due')}><b>{tt(`${num(due)}টা বাক্য আজ আবার বলার দিন`, `${due} sentences to say again today`)}</b><ArrowRight size={20} /></button>}<Lessons to="sent" go={go} has={l => sentsOf(l).length > 0} /></div>
}
function Sentences({ l, go }: { l: Lesson; go: Go }) {
  const s = useStore(), list = sentsOf(l), [on, setOn] = useState<Sent[]>(), known = list.filter(x => s.prac.memo[x.key]).length
  if (on) return <Drill list={on} back={`practice/sent/${l.id}`} go={() => setOn(undefined)} />
  return <div className="page tone-forest"><Back to="practice/sent" go={go}>{tt('সব লেসন', 'All lessons')}</Back><h1>{tt(l.bn, l.en)}</h1><p className="lead">{tt(`${num(list.length)}টা বাক্য, ${num(known)}টা মুখস্থের খাতায়।`, `${list.length} sentences, ${known} being memorised.`)}</p>
    <div className="row" style={{ marginBottom: 18 }}><button className="btn" onClick={() => setOn(list.filter(x => !s.prac.memo[x.key]).concat(list.filter(x => s.prac.memo[x.key])).slice(0, 5))}>{tt(`${num(Math.min(5, list.length))}টা মুখস্থ করি`, `Memorise ${Math.min(5, list.length)}`)}</button><button className="btn plain" onClick={() => go(`practice/speak/${l.id}`)}>{tt('শুনে শুনে বলি', 'Listen and repeat')}</button></div><Helps />
    <div className="reader">{list.map(x => <div key={x.key}><Gloss t={x.t} lesson={x.lesson} />{s.prac.memo[x.key] && <p className="small v-yes kept"><Check size={16} />{tt('মুখস্থের খাতায়', 'being memorised')}</p>}</div>)}</div></div>
}
/** Learn a sentence by heart: see it, see half of it, then only its meaning. */
function Drill({ list, back, go }: { list: Sent[]; back: string; go: Go }) {
  const [queue, setQueue] = useState(list), [step, setStep] = useState(0), [typed, setTyped] = useState(''), [type, setType] = useState(false), [show, setShow] = useState(false), x = queue[0]
  useEffect(() => { if (x && step === 0) void speak(x.t.ko) }, [x, step])
  if (!x) return <div className="page tone-forest"><Back to={back} go={go}>{tt('ফিরে যাই', 'Back')}</Back>{list.length ? <Won xp={0} go={go} to={back} /> : <><h1>{tt('আজ আর কিছু বাকি নেই', 'Nothing left for today')}</h1><p className="lead">{tt('কোনো লেসনের বাক্য মুখস্থ করো। কাল সেগুলো এখানে আবার আসবে।', 'Learn the sentences of a lesson by heart. They come back here tomorrow.')}</p></>}</div>
  const reset = () => { setStep(0); setTyped(''); setShow(false) }, ws = x.t.ko.split(' ')
  const mark = (ok: boolean) => { remember(x.key, ok); if (ok) play('right'); setQueue(ok ? queue.slice(1) : [...queue.slice(1), x]); reset() }
  const same = norm(typed) === norm(x.t.ko)
  return <div className="page tone-forest"><Back to={back} go={go}>{tt('ফিরে যাই', 'Back')}</Back><p className="muted">{tt(`আর ${num(queue.length)}টা বাকি`, `${queue.length} to go`)}</p>
    <ol className="steps">{[['দেখো ও শোনো', 'See and hear'], ['অর্ধেক মনে করো', 'Half from memory'], ['পুরোটা মনে করো', 'All from memory']].map(([a, b], i) => <li key={a} className={i === step ? 'on' : i < step ? 'did' : ''}>{tt(a, b)}</li>)}</ol>
    <div className="shadow" key={`${x.key}${step}`}>
      {step === 0 ? <Gloss t={x.t} lesson={x.lesson} all /> : <><Both t={x.t} big />{step === 1 && <p className="word long" lang="ko" style={{ marginTop: 14 }}>{ws.map((w, i) => (i % 2 === (ws.length > 1 ? 1 : 0) && !show ? <span key={i} className="hole" aria-label={tt('লুকানো শব্দ', 'hidden word')}>{'\u2003'.repeat(Math.max(1, Math.min(4, w.length)))}</span> : <span key={i}>{w}</span>)).flatMap((e, i) => [e, <span key={`s${i}`}> </span>])}</p>}
        {step === 2 && (show ? <div style={{ marginTop: 14 }}><Gloss t={x.t} lesson={x.lesson} tran={false} all /></div> : type ? <><input className="field big-ko" lang="ko" style={{ fontSize: 22, marginTop: 14 }} value={typed} onChange={e => setTyped(e.target.value)} inputMode={matchMedia('(pointer: coarse)').matches ? 'none' : 'text'} autoComplete="off" spellCheck={false} aria-label={tt('তোমার বাক্য', 'Your sentence')} /><Keyboard value={typed} onChange={setTyped} />{same && <p className="note" role="status">{tt('একদম ঠিক!', 'Exactly right!')}</p>}</> : <SayBack t={x.t} hidden />)}</>}
    </div>
    {step === 0 ? <div className="row"><Sounds ko={x.t.ko} /><button className="btn" style={{ marginLeft: 'auto' }} onClick={() => setStep(1)}>{tt('তিনবার বলেছি', 'I said it three times')}</button></div>
      : step === 1 ? <div className="row"><button className="link" onClick={() => setShow(!show)}>{show ? tt('লুকাও', 'Hide') : tt('দেখাও', 'Show')}</button><button className="btn" style={{ marginLeft: 'auto' }} onClick={() => { setShow(false); setStep(2) }}>{tt('পুরোটা লুকাও', 'Hide all of it')}</button></div>
        : <div className="row">{!show && <button className="link" onClick={() => setType(!type)}>{type ? tt('মুখে বলব', 'Say it instead') : tt('টাইপ করব', 'Type it instead')}</button>}{!show && !same && <button className="btn plain" onClick={() => setShow(true)}>{tt('মিলিয়ে দেখি', 'Check myself')}</button>}<span style={{ flex: 1 }} /><button className="btn plain" onClick={() => mark(false)}>{tt('আবার শিখব', 'Learn it again')}</button><button className="btn good" onClick={() => mark(true)}>{tt('মুখস্থ!', 'I know it!')}</button></div>}</div>
}

const LETTERS = [['ব্যঞ্জনবর্ণ', 'Consonants', 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'], ['জোরের ব্যঞ্জন', 'Tense consonants', 'ㄲㄸㅃㅆㅉ'], ['স্বরবর্ণ', 'Vowels', 'ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣ'], ['জোড়া স্বর', 'Joined vowels', 'ㅐㅒㅔㅖㅘㅙㅚㅝㅞㅟㅢ']] as const
const MODES = [['dots', 'ডট ধরে', 'On the dots'], ['faint', 'হালকা ছায়ায়', 'On a faint shadow'], ['blank', 'মনে করে', 'From memory']] as const
function Writes({ go }: { go: Go }) {
  return <div className="page tone-plum"><Back to="practice" go={go}>{tt('অনুশীলন', 'Practice')}</Back><h1>{tt('হাতে লেখা', 'Handwriting')}</h1><p className="lead">{tt('ছায়া অক্ষরের ওপর ডট ধরে লেখো। কোন দাগ আগে, কোন দিকে, সব দেখানো হবে। এটা পুরোপুরি ঐচ্ছিক।', 'Write over a dotted shadow. It shows which stroke comes first and which way it goes. All of this is optional.')}</p>
    <button className="note due" onClick={() => go('practice/write/letters')}><b>{tt('হানগুল অক্ষর দিয়ে শুরু', 'Start with the letters')} <span lang="ko">ㄱ ㄴ ㄷ ㅏ ㅓ ㅗ</span></b><ArrowRight size={20} /></button>
    <h2 style={{ marginTop: 26 }}>{tt('লেসনের শব্দ আর বাক্য', 'Words and sentences by lesson')}</h2><Lessons to="write" go={go} /></div>
}
function Writing({ id, go }: { id: string; go: Go }) {
  const s = useStore(), l = byId.get(id), [mode, setMode] = useState<TraceMode>('dots'), [sent, setSent] = useState(false), [at, setAt] = useState<number>(), [round, setRound] = useState(0), [ok, setOk] = useState(false)
  const groups: { name?: string; list: { key: string; t: Partial<Tri> & { ko: string } }[] }[] = useMemo(() => !l ? LETTERS.map(([a, b, x]) => ({ name: tt(a, b), list: [...x].map(ko => ({ key: ko, t: { ko } })) })) : [{ list: (sent ? sentsOf(l).map(x => ({ key: x.key, t: x.t })) : [...jobWords(l), ...l.items.filter(i => !i.ko.includes(' '))].map(i => ({ key: i.id, t: i }))).filter(x => traceable(x.t.ko).length > 0) }], [l, sent])
  const flat = groups.flatMap(g => g.list), x = at === undefined ? undefined : flat[at], open = (i: number) => { setAt(i); setOk(false); setRound(r => r + 1); scrollTo(0, 0) }
  return <div className="page tone-plum">{x ? <button className="link" onClick={() => setAt(undefined)}><ArrowLeft size={18} />{tt('তালিকায় ফিরি', 'Back to the list')}</button> : <Back to="practice/write" go={go}>{tt('হাতে লেখা', 'Handwriting')}</Back>}
    {!x && <><h1>{l ? tt(l.bn, l.en) : tt('হানগুল অক্ষর', 'Hangul letters')}</h1>{l && <div className="chips"><button className={`chip ${sent ? '' : 'on'}`} aria-pressed={!sent} onClick={() => setSent(false)}>{tt('শব্দ', 'Words')}</button><button className={`chip ${sent ? 'on' : ''}`} aria-pressed={sent} onClick={() => setSent(true)}>{tt('বাক্য', 'Sentences')}</button></div>}</>}
    {x && <div className="chips" style={{ marginTop: 8 }}>{MODES.map(([k, a, b]) => <button key={k} className={`chip ${mode === k ? 'on' : ''}`} aria-pressed={mode === k} onClick={() => { setMode(k); setOk(false); setRound(round + 1) }}>{tt(a, b)}</button>)}</div>}
    {x ? <div className="writer"><div>{x.t.bn && <Both t={{ bn: x.t.bn, en: x.t.en ?? '' }} />}{l && mode !== 'blank' && <Sounds ko={x.t.ko} />}</div><Trace key={`${x.key}${mode}${round}`} text={x.t.ko} mode={mode} onDone={() => { setOk(true); earn(`w:${x.key}`, 2) }} />
      <div className="row" style={{ justifyContent: 'center' }}><button className="btn plain" onClick={() => open(at!)}>{tt('আবার লিখি', 'Write it again')}</button><button className={`btn ${ok ? 'good' : ''}`} disabled={at! >= flat.length - 1} onClick={() => open(at! + 1)}>{tt('পরেরটা', 'Next')}</button></div></div>
      : groups.map((g, n) => <section className={n ? 'sect' : ''} key={n}>{g.name && <h2 style={{ marginBottom: 12 }}>{g.name}</h2>}<div className={`jamo${sent ? ' wide' : l ? ' words' : ''}`}>{g.list.map(i => <button key={i.key} onClick={() => open(flat.indexOf(i))}><b lang="ko">{i.t.ko}</b>{i.t.bn && <span className="small">{tt(i.t.bn, i.t.en ?? '')}</span>}{s.prac.got[`w:${i.key}`] && <Check size={16} className="v-yes" aria-label={tt('লেখা হয়েছে', 'written')} />}</button>)}</div></section>)}</div>
}
