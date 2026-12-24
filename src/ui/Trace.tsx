import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { Eraser, Eye } from 'lucide-react'
import { play, speak } from '../lib/audio'
import { judge as compare, lengthOf, strokesOf, type Pt, type Stroke } from '../lib/strokes'
import { num, Say, tt } from './kit'

export type TraceMode = 'dots' | 'faint' | 'blank'
const line = (s: Stroke) => s.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
const canWrite = (c: string) => strokesOf(c).length > 0
export const traceable = (t: string) => [...t].filter(canWrite)

/** Write a word one syllable at a time over a dotted shadow. Each stroke is checked for place, direction and order. */
export function Trace({ text, mode = 'dots', onDone }: { text: string; mode?: TraceMode; onDone: () => void }) {
  const all = useMemo(() => traceable(text), [text])
  const [at, setAt] = useState(0), [n, setN] = useState(0), [pen, setPen] = useState<Stroke>([]), [bad, setBad] = useState(0), [tip, setTip] = useState(''), [help, setHelp] = useState(false)
  const svg = useRef<SVGSVGElement>(null), c = all[at], strokes = useMemo(() => (c ? strokesOf(c) : []), [c])
  const full = n >= strokes.length, end = at >= all.length - 1 && full
  const dots = mode === 'dots' || help, shade = mode !== 'blank' || help
  const where = (e: PointerEvent): Pt => { const r = svg.current!.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100] }
  const clear = () => { setN(0); setPen([]); setTip(''); setBad(0) }
  function lift() {
    if (!pen.length) return
    const r = compare(pen, strokes[n]); setPen([])
    if (r !== 'ok') {
      setBad(bad + 1); if (bad >= 1) setHelp(true)
      return setTip(r === 'back' ? tt('উল্টো দিক থেকে টানো', 'Draw it from the other end') : r === 'short' ? tt('আরেকটু লম্বা করে টানো', 'Make the line longer') : tt(`${num(n + 1)} নম্বর দাগ থেকে শুরু করো`, `Start from dot ${n + 1}`))
    }
    setTip(''); setBad(0); setN(n + 1)
    if (n + 1 < strokes.length) return
    play('right'); void speak(at >= all.length - 1 ? text : c)
    if (at < all.length - 1) setTimeout(() => { setAt(at + 1); setN(0); setHelp(false) }, 650)
    else setTimeout(onDone, 500)
  }
  const next = strokes[n]
  return <div className="trace">
    <div className="trace-word" lang="ko" aria-label={text}>{[...text].map((x, i) => { const k = [...text].slice(0, i).filter(canWrite).length, w = canWrite(x); return <span key={i} className={!w ? '' : k < at || (k === at && full) ? 'did' : k === at ? 'now' : 'todo'}>{x === ' ' ? '\u00a0' : mode === 'blank' && w && !(k < at || (k === at && full)) ? '·' : x}</span> })}</div>
    <svg ref={svg} viewBox="0 0 100 100" className={`pad${bad ? ` bad${bad % 2}` : ''}`} role="img" aria-label={tt(`${c} লেখার ঘর`, `Writing box for ${c}`)}
      onPointerDown={e => { if (full) return; e.currentTarget.setPointerCapture(e.pointerId); setPen([where(e)]) }}
      onPointerMove={e => { if (pen.length) { const p = where(e); setPen(o => [...o, p]) } }} onPointerUp={lift} onPointerCancel={() => setPen([])}>
      <path d="M50 2v96M2 50h96" className="cross" />
      {shade && strokes.map((s, i) => <path key={i} d={line(s)} className="shade" />)}
      {dots && strokes.map((s, i) => i >= n && <path key={i} d={line(s)} className={`dots${i === n ? ' cur' : ''}`} />)}
      {strokes.slice(0, n).map((s, i) => <path key={i} d={line(s)} className="ink" />)}
      {pen.length > 1 && <path d={line(pen)} className="ink pen" />}
      {next && dots && <><circle key={`${at}-${n}`} r="2.2" className="guide"><animateMotion dur={`${Math.max(0.9, lengthOf(next) / 60)}s`} repeatCount="indefinite" path={line(next)} /></circle><circle cx={next[0][0]} cy={next[0][1]} r="4.6" className="from" /><text x={next[0][0]} y={next[0][1] + 2.1} className="from-n">{num(n + 1)}</text></>}
    </svg>
    <p className="small trace-tip" aria-live="polite">{end ? tt('পুরোটা লেখা হয়েছে!', 'You wrote all of it!') : tip || (dots ? tt('নম্বর থেকে শুরু করে ডট ধরে টানো', 'Start at the number and follow the dots') : shade ? tt('ছায়ার ওপর লেখো', 'Write over the shadow') : tt('মনে করে লেখো', 'Write it from memory'))}</p>
    <div className="row" style={{ justifyContent: 'center' }}><Say text={text} /><button type="button" className="icon" aria-label={tt('মুছে আবার', 'Clear and retry')} onClick={clear}><Eraser /></button>{mode !== 'dots' && <button type="button" className="icon" aria-pressed={help} aria-label={tt('ডট দেখাও', 'Show the dots')} onClick={() => setHelp(!help)}><Eye /></button>}</div>
  </div>
}
