import { useMemo, useState } from 'react'
import { ArrowLeft, CalendarCheck, Check, Pin, Plus, Trash2 } from 'lucide-react'
import { byId } from '../content'
import { play } from '../lib/audio'
import { checkPlan, daysTo, enrol, fixPlan, leave, missedWords, pin, record, repaired, RUN, today, waiting } from '../lib/check'
import { linesOf } from '../lib/revise'
import { addXp, get, useStore } from '../lib/store'
import type { Item, Lesson } from '../lib/types'
import { savedRun } from '../lib/session'
import { Sounds } from '../ui/Break'
import { Bird, Both, num, Say, tt } from '../ui/kit'
import { Player } from '../ui/Player'
import { Flip, LessonSelect, titleOf } from './Plan'

type Go = (h: string) => void
export const whenText = (n: number) => (n <= 0 ? tt('আজ', 'Today') : n === 1 ? tt('কাল', 'Tomorrow') : tt(`${num(n)} দিন পরে`, `In ${n} days`))

/** One lesson's place on the way to being known for good. */
function Steps({ l }: { l: Lesson }) {
  const s = useStore(), m = s.mem[l.id], all = s.way.rounds, last = m.log.at(-1)
  return <p className="steps small"><span className="dots" role="img" aria-label={m.daily ? tt(`পরপর ${num(m.run)} দিন ঠিক, লাগবে ${num(RUN)}`, `${m.run} good days in a row of ${RUN}`) : tt(`${num(all)}টার মধ্যে ${num(Math.min(m.step, all))}টা টেস্ট পাস`, `${Math.min(m.step, all)} of ${all} tests passed`)}>{Array.from({ length: m.daily ? RUN : all }, (_, i) => <i key={i} className={m.won || i < (m.daily ? m.run : m.step) ? 'on' : ''} />)}</span>{last && <span className="muted">{tt(`শেষ টেস্টে ${num(last[1])}%`, `Last test ${last[1]}%`)}</span>}{m.daily && <span className="muted">{tt('প্রতিদিন', 'Every day')}</span>}</p>
}
export function Checks({ go }: { go: Go }) {
  const s = useStore(), now = today(s), wait = waiting(s), later = wait.length - now.length, off = s.way.check === 'off'
  const rows = Object.entries(s.mem).flatMap(([id, m]) => { const l = byId.get(id); return l ? [{ l, m }] : [] }), here = new Set(now.map(l => l.id))
  const next = rows.filter(r => !r.m.won && !here.has(r.l.id)).sort((a, b) => a.m.due - b.m.due), won = rows.filter(r => r.m.won), free = linesOf('both', s).filter(l => !s.mem[l.id]), [pickd, setPick] = useState(''), chosen = free.some(l => l.id === pickd) ? pickd : free.at(-1)?.id ?? ''
  const row = ({ l, m }: { l: Lesson; m: typeof rows[number]['m'] }) => <li key={l.id}><div className="grow"><b>{titleOf(l)}</b><Steps l={l} /></div><span className="small when">{m.won ? <><Check size={16} className="v-yes" /> {tt('মুখস্থ', 'Known')}</> : whenText(Math.max(m.due <= Date.now() ? 1 : 0, daysTo(m)))}</span>
    {m.won ? <button className="chip" onClick={() => enrol(l.id)}>{tt('আবার শুরু', 'Start again')}</button> : <Flip on={m.daily} flip={() => pin(l.id, !m.daily)}>{tt('প্রতিদিন', 'Every day')}</Flip>}<button className="icon" aria-label={tt(`${titleOf(l)}: তালিকা থেকে সরাও`, `Take ${titleOf(l)} off the list`)} onClick={() => leave(l.id)}><Trash2 size={19} /></button></li>
  return <div className="page tone-forest"><button className="link" onClick={() => go('review')}><ArrowLeft size={18} />{tt('ঝালাই', 'Review')}</button><h1>{tt('মুখস্থ টেস্ট', 'Memory tests')}</h1>
    <p className="lead">{tt(`লেসন শেষ করার ${gapsText(s.way.rounds)} দিন পরপর সেটার টেস্ট আসে। পুরো নম্বর পেলে পরের ধাপ। না পেলে শুধু ভুল শব্দগুলো আবার শিখবে, আর টেস্ট কাল আবার আসবে।`, `A lesson is tested again after gaps of ${gapsText(s.way.rounds)} days. Full marks take it to the next step. Otherwise you repeat the words you missed, and the test comes again tomorrow.`)}</p>
    {off && <p className="note">{tt('মুখস্থ টেস্ট এখন বন্ধ। "নিয়ম বদলাও" থেকে চালু করতে পারো।', 'Memory tests are off. Turn them on under "Change the rules".')}</p>}
    {now.length > 0 ? <ul className="own-list">{now.map(l => { const m = s.mem[l.id], bad = m.weak.length; return <li key={l.id}><div><h2>{titleOf(l)}</h2><Steps l={l} /></div><div className="row"><button className="btn" onClick={() => go(`check/${l.id}`)}>{bad ? tt(`${num(bad)}টা ভুল শব্দ ঠিক করি`, `Repeat the ${bad} missed ${bad === 1 ? 'word' : 'words'}`) : savedRun(`${l.id}:check`) ? tt('টেস্ট চালিয়ে যাই', 'Carry on with the test') : tt('টেস্ট দিই', 'Take the test')}</button></div></li> })}</ul>
      : !off && <p className="note">{rows.length ? tt('আজ আর কোনো টেস্ট নেই।', 'No more tests today.') : tt('একটা লেসন শেষ করো। কাল সেটার প্রথম টেস্ট এখানে আসবে।', 'Finish a lesson. Its first test will be here tomorrow.')}</p>}
    {later > 0 && <p className="small muted" style={{ marginTop: 12 }}>{tt(`আরও ${num(later)}টা অপেক্ষায়, কারণ দিনে ${num(s.way.most)}টার বেশি আসে না।`, `${later} more are waiting, because no more than ${s.way.most} come in a day.`)}</p>}
    <div className="row" style={{ marginTop: 18 }}><button className="btn plain" onClick={() => go('way/tests')}>{tt('নিয়ম বদলাও', 'Change the rules')}</button></div>
    {free.length > 0 && !off && <section className="sect"><h2>{tt('আগের কোনো লেসন যোগ করো', 'Add an earlier lesson')}</h2><LessonSelect id="ck" name={tt('লেসন', 'Lesson')} ls={free} v={chosen} on={setPick} /><div className="row" style={{ marginTop: 12 }}><button className="btn plain" onClick={() => enrol(chosen)}><Plus size={19} />{tt('টেস্টে রাখো', 'Add to the tests')}</button><button className="btn plain" onClick={() => enrol(chosen, true)}><Pin size={19} />{tt('প্রতিদিন আসুক', 'Every day')}</button></div></section>}
    {next.length > 0 && <section className="sect"><h2>{tt('সামনে আসছে', 'Coming up')}</h2><ul className="list mem">{next.map(row)}</ul></section>}
    {won.length > 0 && <section className="sect"><h2>{tt(`মুখস্থ হয়ে গেছে (${num(won.length)})`, `Known for good (${won.length})`)}</h2><ul className="list mem">{won.map(row)}</ul></section>}</div>
}
export const gapsText = (rounds: number) => { const g = [1, 2, 7, 15, 30].slice(0, rounds).map(num), end = g.pop(); return `${g.join(', ')} ${tt('ও', 'and')} ${end}` }

interface Result { ok: boolean; score: number; bad: Item[]; won: boolean }
/** The test of one lesson, or the repair of what was missed in it. */
export function CheckRun({ id, go }: { id: string; go: Go }) {
  const l = byId.get(id), s = useStore(), m = s.mem[id], [mode, setMode] = useState<'test' | 'fix'>(() => (m?.weak.length ? 'fix' : 'test')), [res, setRes] = useState<Result>(), [fixed, setFixed] = useState(false), [extra, setExtra] = useState<string[]>()
  // Whether it was due is settled when the page opens. Finishing the test moves the date.
  const [open] = useState(() => !!l && waiting().some(x => x.id === id))
  const plan = useMemo(() => { const x = get().mem[id]; return !l || !x ? [] : mode === 'fix' ? fixPlan(l, extra ?? x.weak) : checkPlan(l, x.step + x.run) }, [id, mode, extra])
  const others = today(s).filter(x => x.id !== id), more = others[0] && <button className="btn" autoFocus onClick={() => go(`check/${others[0].id}`)}>{tt('পরের টেস্ট', 'Next test')}: {tt(others[0].bn, others[0].en)}</button>
  const end = <button className={others.length ? 'link' : 'btn'} onClick={() => go('')}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button>
  if (!l || !m || !open) return <div className="page tone-forest"><h1>{tt('এখন এই টেস্ট নেই', 'This test is not due now')}</h1><p className="lead">{m && !m.won ? tt(`এর পরের টেস্ট: ${whenText(daysTo(m))}।`, `Its next test: ${whenText(daysTo(m)).toLowerCase()}.`) : tt('লেসনটা টেস্টের তালিকায় নেই।', 'The lesson is not on the test list.')}</p><button className="btn" onClick={() => go('check')}>{tt('সব টেস্ট দেখি', 'See all tests')}</button></div>
  if (fixed) return <Card><Bird mood="happy" /><h1>{tt('শব্দগুলো আবার শেখা হলো!', 'Words repeated!')}</h1><p>{extra ? tt('এগুলো এখন আরও পাকা।', 'They are firmer now.') : tt('কাল এই লেসনের পুরো টেস্ট আবার আসবে। তখন পুরো নম্বর পেলেই পরের ধাপ।', 'The whole test of this lesson comes again tomorrow. Full marks then take it to the next step.')}</p>{more}{end}</Card>
  if (res) return <Card><Bird mood={res.ok ? 'happy' : 'sad'} /><h1>{res.won ? tt('পুরো লেসন মুখস্থ!', 'You know this lesson for good!') : res.ok ? res.bad.length ? tt('টেস্ট পাস!', 'Test passed!') : tt('পুরো নম্বর!', 'Full marks!') : tt('আরেকটু বাকি', 'Nearly there')}</h1><p className="score">{num(res.score)}%</p>
    {!res.won && <Steps l={l} />}
    {res.bad.length > 0 && <ul className="list missed">{res.bad.map(i => <li key={i.id}><Say text={i.ko} /><div className="grow"><p className="ko" lang="ko">{i.ko}</p><Sounds ko={i.ko} /></div><div className="mean-r"><Both t={i} /></div></li>)}</ul>}
    {res.won ? <p>{tt('সব টেস্ট শেষ। এর শব্দগুলো সাধারণ ঝালাইয়ে মাঝে মাঝে আসবে।', 'That was the last test. Its words still turn up in normal reviews.')}</p> : res.ok ? <p>{tt(`পরের টেস্ট: ${whenText(daysTo(m))}।`, `Next test: ${whenText(daysTo(m)).toLowerCase()}.`)}</p> : <p>{res.bad.length ? tt('এই শব্দগুলো এখন আবার শেখো। কাল টেস্টটা আবার আসবে।', 'Repeat these words now. The test comes again tomorrow.') : tt('কাল টেস্টটা আবার আসবে।', 'The test comes again tomorrow.')}</p>}
    {!res.ok && res.bad.length > 0 ? <><button className="btn" autoFocus onClick={() => { setRes(undefined); setMode('fix') }}>{tt('ভুল শব্দগুলো আবার শিখি', 'Repeat the missed words')}</button><button className="link" onClick={() => go('')}>{tt('পরে করব', 'Later')}</button></>
      : <>{more}{res.bad.length > 0 && <button className="link" onClick={() => { setExtra(res.bad.map(b => b.id)); setRes(undefined); setMode('fix') }}>{tt('ভুল শব্দগুলো আবার শিখি', 'Repeat the missed words')}</button>}{end}</>}</Card>
  if (mode === 'fix') return <Player key="fix" plan={plan} items={missedWords(l, extra ?? m.weak)} mode="review" save={`${id}:fix`} onExit={() => go('check')} onEnd={() => { if (!extra) repaired(id); addXp(5); play('done'); setFixed(true) }} />
  return <Player key="test" plan={plan} items={[]} mode="check" save={`${id}:check`} onExit={() => go('check')} onEnd={r => {
    const daily = m.daily, ok = record(id, r.score, r.missed); if (ok) { addXp(15); play('done') }
    setRes({ ok, score: Math.floor(r.score * 100), bad: missedWords(l, r.missed), won: ok && !daily && !!get().mem[id]?.won })
  }} />
}
const Card = ({ children }: { children: React.ReactNode }) => <div className="player tone-forest"><div className="p-body"><div className="card stage">{children}</div></div></div>

/** On a finished lesson: is it on the test plan, and when does it come. */
export function CheckChip({ l, go }: { l: Lesson; go: Go }) {
  const s = useStore(), m = s.mem[l.id]
  if (!s.done[l.id] || s.way.check === 'off') return null
  return <section className="sect"><h2>{tt('মুখস্থ টেস্ট', 'Memory test')}</h2>{m ? <><Steps l={l} /><p style={{ margin: '8px 0 12px' }}>{m.won ? tt('সব টেস্ট পাস। এই লেসন মুখস্থ।', 'All tests passed. You know this lesson.') : <>{tt('পরের টেস্ট', 'Next test')}: <b>{whenText(daysTo(m))}</b></>}</p></> : <p style={{ marginBottom: 12 }}>{tt(`${gapsText(s.way.rounds)} দিন পরপর এই লেসনের টেস্ট আসবে।`, `This lesson will be tested after gaps of ${gapsText(s.way.rounds)} days.`)}</p>}
    <div className="chips">{!m && <button className="chip" onClick={() => enrol(l.id)}><Plus size={17} />{tt('টেস্টে রাখো', 'Add to the tests')}</button>}{!m?.won && <Flip on={!!m?.daily} flip={() => pin(l.id, !m?.daily)}>{tt('প্রতিদিন আসুক', 'Every day')}</Flip>}{m?.won ? <button className="chip" onClick={() => enrol(l.id)}>{tt('আবার শুরু', 'Start again')}</button> : null}<button className="chip" onClick={() => go('check')}><CalendarCheck size={17} />{tt('সব টেস্ট', 'All tests')}</button></div></section>
}
