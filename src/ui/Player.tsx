import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Heart, Mic, RotateCcw, Turtle, Volume2 as VolumeIcon, X } from 'lucide-react'
import { canListen, hasKorean, hush, listen, play, repeat, speak } from '../lib/audio'
import { alsoRight, exItem, isGraded, type Ex } from '../lib/exercises'
import { distance, norm, similarity } from '../lib/korean'
import { answer, current, dropRun, go, maxOf, progress, regained, savedRun, saveRun, start, type Outcome, type SessionMode } from '../lib/session'
import { grade } from '../lib/srs'
import { addXp, get, recordSkill } from '../lib/store'
import type { Item, Tri } from '../lib/types'
import { Explain, Gloss, Sounds, Spell } from './Break'
import { Keyboard } from './Keyboard'
import { Bar, Bird, Both, num, Say, tt } from './kit'
import { Loop } from './Loop'
import { Trace, traceable } from './Trace'

interface Verdict { how: Outcome; note?: ReactNode }
interface Props { plan: Ex[]; items: Item[]; mode: SessionMode; /** Keep the place under this name when the learner leaves. */ save?: string; onExit: () => void; onEnd: (r: { passed: boolean; score: number; right: number; xp: number; missed: string[] }) => void }

export function Player({ plan, items, mode, save, onExit, onEnd }: Props) {
  const [kept] = useState(() => (save ? savedRun(save) : undefined)), [s, setS] = useState(() => kept?.s ?? start(plan, items, mode, { lives: get().way.lives, pass: get().way.pass / 100 }))
  const [v, setV] = useState<Verdict>()
  const [quiet, setQuiet] = useState(false), [mute, setMute] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const cur = current(s), began = useRef(Date.now()), hits = useRef(kept?.hits ?? 0), earned = useRef(kept?.earned ?? 0), closed = useRef(false)
  const step = `${s.repair}-${s.phase}-${s.pos}-${s.total}`
  useEffect(() => { began.current = Date.now() }, [step])
  useEffect(() => () => hush(), [])
  useEffect(() => { if (!save) return; if (s.phase === 'done' || s.phase === 'failed') dropRun(); else if (s.pos || s.total) saveRun({ key: save, at: Date.now(), s, hits: hits.current, earned: earned.current }) }, [s, save])
  useEffect(() => {
    if (closed.current || (s.phase !== 'done' && s.phase !== 'failed')) return
    closed.current = true
    onEnd({ passed: s.phase === 'done', score: s.total ? s.right / s.total : 1, right: hits.current, xp: earned.current, missed: s.missed })
  }, [s, onEnd])

  function judge(how: Outcome, note?: ReactNode, asText = quiet || !hasKorean()) {
    if (!cur || v) return
    const item = exItem(cur.ex)
    // Right but slow means the word is not solid yet. Real conversation gives no time to think.
    const slow = how === 'right' && cur.ex.k === 'pick' && Date.now() - began.current > 14000
    if (isGraded(cur.ex) && how !== 'skip') {
      // A listening question that was shown as text only proves reading.
      const skill = cur.ex.skill === 'L' && asText ? 'R' : cur.ex.skill
      if (!cur.fix) { recordSkill(skill, how !== 'wrong'); if (item && !item.id.includes('@')) grade(item.id, skill, how === 'wrong' ? 'miss' : how === 'shaky' || slow ? 'shaky' : 'good') }
      if (how !== 'wrong') { const xp = cur.fix ? 1 : 2; hits.current++; earned.current += xp; addXp(xp) }
      play(how === 'wrong' ? 'wrong' : 'right')
    }
    setV({ how, note })
  }
  function next(how: Outcome = v?.how ?? 'right') {
    hush()
    const n = answer(s, how)
    if (n.gained) play('life')
    setV(undefined); setS(n)
  }
  useEffect(() => {
    if (!v) return
    const f = (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); next() } }
    const t = setTimeout(() => addEventListener('keydown', f), 200)
    return () => { clearTimeout(t); removeEventListener('keydown', f) }
  })

  const lost = v?.how === 'wrong' && !s.repair && maxOf(s) > 0
  const shown = Math.max(0, s.lives - (lost ? 1 : 0))
  let body: ReactNode = null
  if (s.phase === 'repair-intro') body = (
    <div className="card stage" key="ri"><Bird mood="sad" /><h1>{tt('মেরামত রাউন্ড', 'Repair round')}</h1>
      <p>{tt(`সব লাইফ শেষ। এখন শুধু তোমার ভুলগুলো আসবে। এগুলো ঠিক করলে ${num(regained(s))}টা লাইফ ফেরত পাবে আর যেখানে থেমেছ সেখান থেকেই চলবে।`, `You are out of lives. Now you get only the ones you missed. Fix them to win back ${regained(s)} lives and carry on where you stopped.`)}</p>
      <button className="btn" autoFocus onClick={() => setS(go(s))}>{tt('ভুল ঠিক করি', 'Fix my mistakes')}</button></div>)
  else if (s.phase === 'final-intro') body = (
    <div className="card stage" key="fi"><Bird /><h1>{tt('আরেকবার যাচাই', 'One more check')}</h1>
      <p>{tt(`${num(Math.round((s.pass ?? 0.8) * 100))}% লাগবে, এবার তার কম হয়েছে। দুর্বল শব্দগুলো নিয়ে ছোট একটা টেস্ট দাও।`, `You need ${Math.round((s.pass ?? 0.8) * 100)}% and this time it was lower. Take a short test on the weak words.`)}</p>
      <button className="btn" autoFocus onClick={() => setS(go(s))}>{tt('টেস্ট শুরু', 'Start the test')}</button></div>)

  return (
    <div className="player tone-wine">
      <div className="p-top">
        <button className="icon" aria-label={tt('বন্ধ করো', 'Close')} onClick={() => setLeaving(true)}><X /></button>
        <Bar v={progress(s)} label={tt('অগ্রগতি', 'Progress')} />
        {maxOf(s) > 0 && <span key={shown} className={`lives ${lost ? 'hurt' : s.gained ? 'pop' : ''}`} aria-label={tt(`${num(shown)} লাইফ`, `${shown} lives`)}><Heart />{num(shown)}</span>}
      </div>
      <div className="p-body">{body ?? (cur && <Exercise key={step} ex={cur.ex} fix={cur.fix} quiet={quiet} mute={mute} exam={mode === 'check'} done={v} judge={judge} next={next} onQuiet={() => setQuiet(true)} onMute={() => { setMute(true); next('skip') }} />)}</div>
      {v && cur && <div className={`p-foot ${v.how === 'wrong' ? 'no' : 'ok'}`} role="status"><div>
        <div className="why"><h3>{v.how === 'wrong' ? tt('ঠিক হয়নি', 'Not quite') : cur.fix && !s.repair && s.needs[exItem(cur.ex)?.id ?? 'dialog']?.left === 1 && s.lives < maxOf(s) ? tt('ঠিক! লাইফ ফেরত পেলে', 'Right! You won a life back') : v.how === 'shaky' ? tt('ঠিক। আন্দাজ ছিল, তাই আবার আসবে', 'Right. It was a guess, so it will return') : tt('একদম ঠিক', 'Exactly right')}</h3>{v.note}</div>
        <button className={`btn ${v.how === 'wrong' ? 'bad' : 'good'}`} onClick={() => next()}>{tt('এগিয়ে যাও', 'Continue')}</button>
      </div></div>}
      {leaving && <div className="overlay" role="dialog" aria-modal="true" onKeyDown={e => e.key === 'Escape' && setLeaving(false)}><h2>{tt('এখন বের হবে?', 'Leave now?')}</h2><p>{save ? tt('পরে এসে ঠিক এখান থেকেই চালাতে পারবে।', 'You can come back and carry on from right here.') : tt('পরে আবার শুরু থেকে হবে। শব্দের হিসাব থেকে যাবে।', 'This will start again next time. Your word progress is kept.')}</p><div className="row"><button className="btn" autoFocus onClick={() => setLeaving(false)}>{tt('থাকি', 'Stay')}</button><button className="btn plain" onClick={onExit}>{tt('বের হই', 'Leave')}</button></div></div>}
    </div>
  )
}

const Foot = ({ children }: { children: ReactNode }) => <div className="foot">{children}</div>
const Answer = ({ t, lesson }: { t: Tri; lesson?: string }) => <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}><div style={{ minWidth: 0 }}><p lang="ko"><b>{t.ko}</b></p><Sounds ko={t.ko} /><p lang="bn">{t.bn}</p><p className="en small">{t.en}</p>{t.ko.includes(' ') && <Explain t={t} lesson={lesson} />}</div><Say text={t.ko} /></div>

interface ExProps { ex: Ex; fix?: boolean; quiet: boolean; mute: boolean; /** No room for guesses in a memory test. */ exam?: boolean; done?: Verdict; judge: (h: Outcome, n?: ReactNode, asText?: boolean) => void; next: (h?: Outcome) => void; onQuiet: () => void; onMute: () => void }
function Exercise(p: ExProps) {
  const { ex, fix } = p
  return <div className="card">{fix && <p className="note small" style={{ marginBottom: 16 }}>{get().way.lives ? tt('ভুল ঠিক করার সুযোগ: দুবার ঠিক করলে লাইফ ফেরত।', 'Your chance to fix it: two right answers win the life back.') : tt('ভুল ঠিক করার সুযোগ: দুবার ঠিক করলে হয়ে যাবে।', 'Your chance to fix it: get it right twice.')}</p>}{ex.old && !fix && <p className="old-tag"><RotateCcw size={16} />{tt('আগের লেসন থেকে', 'From an earlier lesson')}</p>}
    {ex.k === 'teach' ? <Teach item={ex.item} quiet={p.quiet} next={p.next} /> : ex.k === 'grammar' ? <Grammar {...p} ex={ex} /> : ex.k === 'sound' ? <Sound {...p} ex={ex} />
      : ex.k === 'pick' ? <Pick {...p} ex={ex} /> : ex.k === 'type' ? <Typing {...p} ex={ex} /> : ex.k === 'build' ? <Build {...p} ex={ex} /> : ex.k === 'speak' ? <Speak {...p} ex={ex} /> : ex.k === 'trace' ? <Tracing {...p} ex={ex} /> : ex.k === 'sents' ? <Sents {...p} ex={ex} /> : ex.k === 'echo' ? <Echo {...p} ex={ex} /> : ex.k === 'gap' ? <Gap {...p} ex={ex} /> : <Dialog {...p} ex={ex} />}</div>
}
type Of<K extends Ex['k']> = ExProps & { ex: Extract<Ex, { k: K }> }

function Teach({ item, quiet, next }: { item: Item; quiet: boolean; next: ExProps['next'] }) {
  // As often as the learner wants, every second time slowly.
  useEffect(() => { if (!quiet) void repeat(item.ko, get().way.hear) }, [item, quiet])
  const phrase = item.ko.includes(' ')
  return <>
    <div className="row" style={{ flexWrap: 'nowrap' }}><p className={`word ${item.ko.length > 7 ? 'long' : ''}`} lang="ko">{item.ko}</p><Say text={item.ko} /></div>
    <Sounds ko={item.ko} /><Both t={item} big />
    {phrase ? <div style={{ marginTop: 18 }}><Explain t={item} lesson={item.lesson} open /></div> : <details className="det"><summary>{tt('বানান দেখো', 'See the spelling')}</summary><Spell ko={item.ko} /></details>}
    {item.ex && <div className="exm"><Say text={item.ex.ko} /><div><p lang="ko">{item.ex.ko}</p><Both t={item.ex} /><Explain t={item.ex} lesson={item.lesson} /></div></div>}
    {item.fam && <Family list={item.fam} />}
    <Foot><button className="btn" autoFocus onClick={() => next('right')}>{tt('বুঝেছি', 'Got it')}</button></Foot></>
}
/** Words made from this one. The ending tells you the meaning, so they are shown once here instead of as separate words. */
const ENDS: [string, string, string][] = [['하다', 'করা', 'do it'], ['되다', 'হওয়া', 'be done, become'], ['시키다', 'করানো', 'make someone do it'], ['스럽다', '-এর মতো হওয়া', 'be like it'], ['스레', 'সেভাবে', 'in that way'], ['히', 'সেভাবে', 'in that way']]
function Family({ list }: { list: string[] }) {
  return <div className="fam"><p className="small muted">{tt('একই পরিবারের শব্দ', 'Same word family')}</p><ul>{list.map(x => { const w = x.replace('*', ''), e = ENDS.find(([k]) => w.endsWith(k)), adj = x.includes('*'); return <li key={w}><Say text={w} /><span><b lang="ko">{w}</b>{e && <span className="small">{adj ? 'সেরকম হওয়া' : e[1]} <span className="en">{adj ? 'be like that' : e[2]}</span></span>}</span></li> })}</ul></div>
}
function Grammar({ ex, next }: Of<'grammar'>) {
  const g = ex.lesson.grammar!
  return <><p className="ask" lang="ko">{g.pattern}</p><p lang="bn" style={{ fontSize: 18 }}>{g.bn}</p><p className="en small" style={{ marginTop: 8 }}>{g.en}</p>
    {g.examples.map(x => <div className="exm" key={x.ko} style={{ marginTop: 14 }}><Say text={x.ko} /><div><p lang="ko">{x.ko}</p><Both t={x} /><Explain t={x} lesson={ex.lesson.id} /></div></div>)}
    <Foot><button className="btn" autoFocus onClick={() => next('right')}>{tt('বুঝেছি', 'Got it')}</button></Foot></>
}
function Sound({ ex, next }: Of<'sound'>) {
  const x = ex.lesson.sound!
  useEffect(() => { void speak(x.word, { rate: 0.75 }) }, [x])
  return <><p className="ask">{tt('লেখা এক, শোনায় আরেক', 'Written one way, said another')}</p>
    <div className="row"><div><p className="word" lang="ko">{x.word}</p><p className="mean" lang="ko">[{x.said}]</p></div><Say text={x.word} rate={0.75} /></div>
    <p lang="bn" style={{ marginTop: 18, fontSize: 18 }}>{x.bn}</p><p className="en small">{x.en}</p>
    <Foot><button className="btn" autoFocus onClick={() => next('right')}>{tt('বুঝেছি', 'Got it')}</button></Foot></>
}

function Pick({ ex, quiet, exam, done, judge, onQuiet }: Of<'pick'>) {
  const [sel, setSel] = useState<Item>()
  const hear = ex.mode === 'hear' && !quiet && hasKorean()
  useEffect(() => { if (hear) void speak(ex.item.ko) }, [ex, hear])
  const check = (guess: boolean) => {
    if (!sel) return
    const ok = sel.id === ex.item.id
    // Every answer ends with the sound of the word, once more after a mistake.
    if (!quiet) void repeat(ex.item.ko, get().way.after + (ok ? 0 : 1))
    judge(!ok ? 'wrong' : guess ? 'shaky' : 'right', ok ? (hear ? <Answer t={ex.item} /> : undefined) : <><Answer t={ex.item} /><p className="small" style={{ marginTop: 8 }}>{tt('তুমি বেছেছ', 'You chose')}: <span lang="ko">{sel.ko}</span> = <span lang="bn">{sel.bn}</span></p></>)
  }
  useEffect(() => {
    if (done) return
    const f = (e: KeyboardEvent) => { const o = ex.options[Number(e.key) - 1]; if (o) setSel(o); if (e.key === 'Enter' && sel) { e.preventDefault(); check(false) } }
    addEventListener('keydown', f); return () => removeEventListener('keydown', f)
  })
  return <>
    <p className="ask">{hear ? tt('শুনে অর্থ বাছো', 'Listen and choose the meaning') : ex.mode === 'recall' ? tt('কোরিয়ানে কোনটা?', 'Which one is it in Korean?') : tt('এর অর্থ কী?', 'What does it mean?')}</p>
    <div style={{ marginBottom: 26 }}>{hear ? <div className="row"><Say text={ex.item.ko} big /><SlowSay text={ex.item.ko} /></div> : ex.mode === 'recall' ? <Both t={ex.item} big /> : <p className={`word ${ex.item.ko.length > 7 ? 'long' : ''}`} lang="ko">{ex.item.ko}</p>}</div>
    <div className="opts" role="radiogroup">{ex.options.map(o => {
      const c = done ? (o.id === ex.item.id ? ' yes' : o === sel ? ' no' : '') : o === sel ? ' sel' : ''
      return <button type="button" role="radio" aria-checked={o === sel} disabled={!!done} key={o.id} className={`opt${c}`} onClick={() => setSel(o)}>{ex.mode === 'recall' ? <b lang="ko">{o.ko}</b> : <><b lang="bn">{o.bn}</b><span className="en small">{o.en}</span></>}</button>
    })}</div>
    {!done && <Foot>{hear && <button className="link" onClick={onQuiet}>{tt('এখন শুনতে পারছি না', "I can't listen now")}</button>}{!exam && <button className="btn plain" disabled={!sel} onClick={() => check(true)}>{tt('আন্দাজে দিলাম', 'I guessed')}</button>}<button className="btn" disabled={!sel} onClick={() => check(false)}>{tt('চেক করো', 'Check')}</button></Foot>}
  </>
}
const SlowSay = ({ text }: { text: string }) => <button type="button" className="icon" aria-label={tt('আস্তে শোনো', 'Listen slowly')} onClick={() => speak(text, { rate: 0.55 })}><Turtle /></button>

function Typing({ ex, quiet, done, judge }: Of<'type'>) {
  const [val, setVal] = useState(''), [close, setClose] = useState(false), [twin, setTwin] = useState(false)
  const hear = ex.dictation && !quiet && hasKorean()
  useEffect(() => { if (hear) void speak(ex.item.ko) }, [ex, hear])
  const check = () => {
    if (!norm(val) || done) return
    const d = distance(val, ex.item.ko)
    if (d === 0) { if (!quiet) void repeat(ex.item.ko, get().way.after); return judge('right') }
    // A different word with the same meaning is not a mistake. Ask for the one from this lesson.
    if (!twin && !hear && alsoRight(val, ex.item)) { setTwin(true); return }
    // One slip in a word gets a second try without losing a life.
    if (d === 1 && !close && norm(ex.item.ko).length > 1) return setClose(true)
    if (!quiet) void repeat(ex.item.ko, get().way.after + 1)
    judge('wrong', <><Answer t={ex.item} /><p className="small" style={{ marginTop: 8 }}>{tt('তুমি লিখেছ', 'You wrote')}: <span lang="ko">{val}</span></p></>)
  }
  return <>
    <p className="ask">{hear ? tt('যা শুনছ তা লেখো', 'Type what you hear') : tt('কোরিয়ানে লেখো', 'Type it in Korean')}</p>
    {hear ? <div className="row"><Say text={ex.item.ko} big /><SlowSay text={ex.item.ko} /></div> : <Both t={ex.item} big />}
    <form onSubmit={e => { e.preventDefault(); check() }} style={{ marginTop: 20 }}>
      <input className="field big-ko" style={{ fontSize: 28 }} lang="ko" value={val} readOnly={!!done} onChange={e => { setVal(e.target.value); setClose(false); setTwin(false) }} inputMode={matchMedia('(pointer: coarse)').matches ? 'none' : 'text'} autoFocus autoComplete="off" autoCorrect="off" spellCheck={false} aria-label={tt('তোমার উত্তর', 'Your answer')} />
      {close && <p className="note small" style={{ marginTop: 10 }}>{tt('খুব কাছাকাছি! একটা অক্ষর দেখো আর আবার চেষ্টা করো।', 'So close! Check one letter and try again.')}</p>}
      {twin && <p className="note small" role="status" style={{ marginTop: 10 }}>{tt('এটাও ঠিক! তবে এখানে অন্য শব্দটা চাই। শুরু হবে', 'That fits too! Here we want another word. It starts with')} <b lang="ko">{ex.item.ko[0]}</b></p>}
      {!done && <><Keyboard value={val} onChange={x => { setVal(x); setClose(false); setTwin(false) }} /><Foot><button type="button" className="link" onClick={() => judge('wrong', <Answer t={ex.item} />)}>{tt('জানি না', "I don't know")}</button><button className="btn" disabled={!norm(val)}>{tt('চেক করো', 'Check')}</button></Foot></>}
    </form></>
}

function Build({ ex, quiet, done, judge }: Of<'build'>) {
  const [used, setUsed] = useState<number[]>([]), [near, setNear] = useState(false)
  const said = used.map(i => ex.tiles[i]).join(' ')
  const check = () => {
    if (norm(said) === norm(ex.target.ko)) { void speak(ex.target.ko); return judge('right') }
    const words = ex.target.ko.split(' '), sameWords = words.length === used.length && [...words].sort().join() === used.map(i => ex.tiles[i]).sort().join()
    // Korean order is flexible, so the right words in another order get a hint and one free retry.
    if (sameWords && !near) return setNear(true)
    if (!quiet) void repeat(ex.target.ko, 2, 700)
    judge('wrong', <><Answer t={ex.target} />{sameWords && <p className="small" style={{ marginTop: 8 }}>{tt('শব্দ ঠিক, সাজানো ভুল। বাংলার মতোই ক্রিয়া শেষে বসে।', 'Right words, wrong order. As in Bangla, the verb goes last.')}</p>}</>)
  }
  const hear = ex.hear && !quiet && hasKorean()
  useEffect(() => { if (hear) void speak(ex.target.ko) }, [ex, hear])
  return <><p className="ask">{hear ? tt('শুনে বাক্যটা সাজাও', 'Listen and build the sentence') : tt('বাক্যটা সাজাও', 'Build the sentence')}</p>{hear ? <><div className="row"><Say text={ex.target.ko} big /><SlowSay text={ex.target.ko} /></div><i data-bn={ex.target.bn} /></> : <Both t={ex.target} big />}
    <div className="slot" aria-live="polite">{used.map((i, n) => <button type="button" className="tile" lang="ko" disabled={!!done} key={i} onClick={() => setUsed(used.filter((_, j) => j !== n))}>{ex.tiles[i]}</button>)}</div>
    <div className="tiles">{ex.tiles.map((w, i) => <button type="button" className={`tile ${used.includes(i) ? 'used' : ''}`} lang="ko" disabled={!!done} key={i} onClick={() => { setUsed([...used, i]); void speak(w) }}>{w}</button>)}</div>
    {near && !done && <p className="note small" role="status" style={{ marginTop: 16 }}>{tt('শব্দ সব ঠিক, শুধু ক্রমটা বদলাও। শুরু হবে', 'All the right words. Change only the order. It starts with')} <b lang="ko">{ex.target.ko.split(' ')[0]}</b></p>}
    {!done && <Foot><button className="btn" disabled={!used.length} onClick={check}>{tt('চেক করো', 'Check')}</button></Foot>}</>
}

function Speak({ ex, mute, done, judge, next, onMute }: Of<'speak'>) {
  const [on, setOn] = useState(false), [tries, setTries] = useState(0), [msg, setMsg] = useState('')
  useEffect(() => { if (mute) next('skip'); else void speak(ex.target.ko) }, []) // eslint-disable-line
  async function go() {
    setOn(true); setMsg('')
    const h = await listen(); setOn(false)
    if ('error' in h) return setMsg(h.error === 'denied' ? tt('মাইক্রোফোনের অনুমতি নেই। ব্রাউজারের সেটিংস থেকে চালু করো, অথবা এখন বাদ দাও।', 'The microphone is blocked. Allow it in your browser settings, or skip for now.') : h.error === 'silence' ? tt('কিছু শোনা যায়নি। আরেকটু জোরে বলো।', 'Nothing was heard. Speak a little louder.') : tt('এখন চেক করা যাচ্ছে না। ইন্টারনেট দেখো বা বাদ দাও।', "Checking isn't available now. Check your internet, or skip."))
    const best = h.texts.map(t => [similarity(t, ex.target.ko), t] as const).sort((a, b) => b[0] - a[0])[0]
    if (best[0] >= 0.72) return judge('right', <p className="small">{tt('শোনা গেছে', 'Heard')}: <span lang="ko">{best[1]}</span></p>)
    const n = tries + 1; setTries(n)
    const heard = <p className="small">{tt('শোনা গেছে', 'Heard')}: <span lang="ko">{best[1]}</span></p>
    if (n >= 3) return judge('wrong', <><Answer t={ex.target} />{heard}</>)
    setMsg(tt(`শোনা গেছে "${best[1]}"। আবার বলো, আর ${num(3 - n)} বার সুযোগ আছে।`, `Heard "${best[1]}". Try again, ${3 - n} ${n === 2 ? 'try' : 'tries'} left.`))
  }
  return <><p className="ask">{tt('শুনে জোরে বলো', 'Listen, then say it aloud')}</p>
    <div className="row" style={{ flexWrap: 'nowrap' }}><p className="word long" lang="ko">{ex.target.ko}</p><Say text={ex.target.ko} /><SlowSay text={ex.target.ko} /></div><Sounds ko={ex.target.ko} /><Both t={ex.target} /><Explain t={ex.target} lesson={ex.item.lesson} />
    {!done && <div className="stage" style={{ marginTop: 28 }}>
      {canListen ? <><button type="button" className={`say big ${on ? 'on' : ''}`} disabled={on} aria-label={tt('বলা শুরু করো', 'Start speaking')} onClick={go}><Mic /></button><p aria-live="polite">{on ? tt('শুনছি, বলো', 'Listening, go ahead') : msg || tt('মাইকে চাপ দিয়ে বলো', 'Tap the mic and speak')}</p></>
        : <><p className="note">{tt('এই ব্রাউজার উচ্চারণ চেক করতে পারে না (Chrome বা Safari পারে)। শুনে তিনবার জোরে বলো।', 'This browser cannot check speech (Chrome and Safari can). Listen and say it aloud three times.')}</p><button className="btn" onClick={() => next('skip')}>{tt('তিনবার বলেছি', 'I said it three times')}</button></>}
      <button className="link" onClick={onMute}>{tt('এখন কথা বলতে পারছি না', "I can't speak now")}</button></div>}</>
}

function Dialog({ ex, fix, quiet, done, judge }: Of<'dialog'>) {
  const d = ex.lesson, [sel, setSel] = useState<number>(), [text, setText] = useState(!!fix || quiet || ex.skill === 'R' || !hasKorean()), [busy, setBusy] = useState(false)
  const order = useMemo(() => d.question.options.map((_, i) => i).sort(() => Math.random() - 0.5), [d])
  const alive = useRef(true)
  useEffect(() => { alive.current = true; if (!text) void playAll(); return () => { alive.current = false } }, []) // eslint-disable-line
  async function playAll() { setBusy(true); for (const l of d.dialog) { if (!alive.current) return; await speak(l.ko, { who: l.who }) } if (alive.current) setBusy(false) }
  // Lines with one speaker are a notice or a short text, not a talk.
  const solo = d.dialog.every(l => l.who === 'A')
  const lines = solo ? <div className="passage">{d.dialog.map((l, i) => <div key={i}>{done ? <Gloss t={l} lesson={d.id} all /> : <p lang="ko">{l.ko}</p>}</div>)}<Say text={d.dialog.map(l => l.ko).join(' ')} /></div> : d.dialog.map((l, i) => <div className={`bubble ${l.who === 'B' ? 'me' : ''}`} key={i}><div>{done ? <Gloss t={l} lesson={d.id} who={l.who} all /> : <p lang="ko">{l.ko}</p>}</div>{!done && <Say text={l.ko} who={l.who} />}</div>)
  const check = () => { if (sel === undefined) return; judge(sel === 0 ? 'right' : 'wrong', sel === 0 ? undefined : <p>{tt('ঠিক উত্তর', 'Right answer')}: <b>{d.question.options[0].bn}</b> ({d.question.options[0].en}). {tt('উপরে পুরো কথাটা অর্থসহ দেখো।', 'See everything with its meaning above.')}</p>, text) }
  return <><p className="ask">{text ? solo ? tt('লেখাটা পড়ো', 'Read the text') : tt('কথাটা পড়ো', 'Read the talk') : solo ? tt('লেখাটা শোনো', 'Listen to the text') : tt('কথাটা শোনো', 'Listen to the talk')}</p>
    {text || done ? lines : <div className="row" style={{ marginBottom: 22 }}><button type="button" className={`say big ${busy ? 'on' : ''}`} disabled={busy} aria-label={tt('আবার শোনো', 'Play again')} onClick={playAll}><VolumeIcon /></button><button className="link" onClick={() => setText(true)}>{tt('লেখা দেখাও', 'Show the text')}</button></div>}
    <p className="ask" style={{ margin: '18px 0 12px', fontSize: 21 }}><span lang="bn">{d.question.bn}</span> <span className="en small" style={{ fontWeight: 400 }}>{d.question.en}</span></p>
    <div className="opts" role="radiogroup">{order.map(i => <button type="button" role="radio" aria-checked={sel === i} disabled={!!done} key={i} className={`opt${done ? (i === 0 ? ' yes' : i === sel ? ' no' : '') : i === sel ? ' sel' : ''}`} onClick={() => setSel(i)}><b lang="bn">{d.question.options[i].bn}</b><span className="en small">{d.question.options[i].en}</span></button>)}</div>
    {!done && <Foot><button className="btn" disabled={sel === undefined} onClick={check}>{tt('চেক করো', 'Check')}</button></Foot>}</>
}

/** Optional handwriting: it never costs a life and can always be skipped. */
function Tracing({ ex, next }: Of<'trace'>) {
  const [ok, setOk] = useState(false), empty = !traceable(ex.item.ko).length
  useEffect(() => { if (empty) next('skip') }, []) // eslint-disable-line
  return <><p className="ask">{tt('ডট ধরে লেখো', 'Write over the dots')}</p><Both t={ex.item} /><Trace text={ex.item.ko} onDone={() => setOk(true)} />
    <Foot>{!ok && <button className="link" onClick={() => next('skip')}>{tt('এটা বাদ দাও', 'Skip this')}</button>}<button className="btn" disabled={!ok} onClick={() => next('right')}>{tt('এগিয়ে যাও', 'Continue')}</button></Foot></>
}
/** The closing sentences, to read and hear before they are asked. */
function Sents({ ex, next }: Of<'sents'>) {
  return <><p className="ask">{tt('এই লেসনের শব্দ দিয়ে বাক্য', "Sentences with this lesson's words")}</p><p className="lead" style={{ marginBottom: 16 }}>{tt('শোনো আর জোরে পড়ো। এরপর এগুলো নিয়েই অনুশীলন।', 'Listen and read them aloud. Then you practise these.')}</p>
    {ex.list.map(i => { const t = i.ex ?? i; return <div className="exm" style={{ marginTop: 12 }} key={i.id}><Say text={t.ko} /><div><p lang="ko">{t.ko}</p><Both t={t} /><Explain t={t} lesson={i.lesson} /></div></div> })}
    <Foot><button className="btn" onClick={() => next('right')}>{tt('অনুশীলন করি', 'Practise them')}</button></Foot></>
}
/** Listening on repeat: no question, no lives. The words of the last few minutes, again and again. */
function Echo({ ex, quiet, next }: Of<'echo'>) {
  return <><p className="ask">{tt('শোনো আর সাথে সাথে বলো', 'Listen and say each one along')}</p><Loop list={ex.list} quiet={quiet} />
    <Foot><button className="btn" onClick={() => next('right')}>{tt('এগিয়ে যাও', 'Continue')}</button></Foot></>
}
function Gap({ ex, quiet, done, judge }: Of<'gap'>) {
  const [sel, setSel] = useState<string>(), ws = ex.target.ko.split(' '), right = ex.right
  const check = () => { if (!sel) return; const ok = sel === right; if (!quiet) void repeat(ex.target.ko, ok ? 1 : 2, 700); judge(ok ? 'right' : 'wrong', <Answer t={ex.target} lesson={ex.item.lesson} />) }
  return <><p className="ask">{tt('খালি ঘরে কোন শব্দ বসবে?', 'Which word fills the gap?')}</p>
    <p className="word long" lang="ko">{ws.map((w, i) => <span key={i}>{i === ex.hole ? <>{w.slice(0, w.indexOf(right))}<span className={`hole${sel ? ' in' : ''}`}>{done ? right : sel ?? '\u2003\u2003'}</span>{w.slice(w.indexOf(right) + right.length)}</> : w}{' '}</span>)}</p>
    <Both t={ex.target} big />
    <div className="opts gap-opts" role="radiogroup">{ex.options.map(o => <button type="button" role="radio" aria-checked={o === sel} disabled={!!done} key={o} className={`opt${done ? (o === right ? ' yes' : o === sel ? ' no' : '') : o === sel ? ' sel' : ''}`} onClick={() => setSel(o)}><b lang="ko">{o}</b></button>)}</div>
    {!done && <Foot><button className="btn" disabled={!sel} onClick={check}>{tt('চেক করো', 'Check')}</button></Foot>}</>
}
