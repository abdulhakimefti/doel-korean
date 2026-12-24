import { useEffect, useRef, useState } from 'react'
import { AudioLines, Mic, Play, Square, Turtle } from 'lucide-react'
import { canListen, hush, listen, play, speak } from '../lib/audio'
import { similarity } from '../lib/korean'
import { wordScores } from '../lib/score'
import { recordSkill } from '../lib/store'
import type { Tri } from '../lib/types'
import { num, Say, tt } from './kit'

export const canRecord = typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia
/** Record your own voice and hear it next to the model. The recording stays on this page and is dropped when you leave. */
export function Record() {
  const [on, setOn] = useState(false), [url, setUrl] = useState(''), [err, setErr] = useState(false), rec = useRef<MediaRecorder>(undefined), last = useRef('')
  const end = () => { if (rec.current?.state === 'recording') rec.current.stop() }
  useEffect(() => () => { end(); if (last.current) URL.revokeObjectURL(last.current) }, [])
  async function begin() {
    hush(); setErr(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true }), bits: Blob[] = [], r = rec.current = new MediaRecorder(stream), t = setTimeout(end, 60_000)
      r.ondataavailable = e => bits.push(e.data)
      r.onstop = () => { clearTimeout(t); stream.getTracks().forEach(x => x.stop()); if (last.current) URL.revokeObjectURL(last.current); last.current = URL.createObjectURL(new Blob(bits, { type: r.mimeType })); setUrl(last.current); setOn(false) }
      r.start(); setOn(true)
    } catch { setErr(true) }
  }
  if (!canRecord) return null
  return <><button type="button" className={`btn plain${on ? ' rec' : ''}`} onClick={on ? end : begin}>{on ? <Square /> : <AudioLines />}{on ? tt('থামাও', 'Stop') : url ? tt('আবার রেকর্ড', 'Record again') : tt('নিজেরটা রেকর্ড করো', 'Record yourself')}</button>
    {url && !on && <button type="button" className="btn plain" onClick={() => { hush(); void new Audio(url).play() }}><Play />{tt('আমারটা শুনি', 'Play mine')}</button>}
    {err && <p className="note small" style={{ flexBasis: '100%' }}>{tt('মাইক্রোফোন চালু করা যায়নি। ব্রাউজারের অনুমতি দেখো।', 'The microphone did not start. Check the browser permission.')}</p>}</>
}
/** Listen, say it back, and see which words came through. */
export function SayBack({ t, who, onDone, hidden }: { t: Tri; who?: 'A' | 'B'; onDone?: (ok: boolean) => void; /** Hide the Korean until it was said. */ hidden?: boolean }) {
  const [on, setOn] = useState(false), [res, setRes] = useState<{ all: number; each: number[]; heard: string }>(), [msg, setMsg] = useState(''), [show, setShow] = useState(!hidden)
  async function go() {
    setOn(true); setMsg('')
    const h = await listen(); setOn(false)
    if ('error' in h) return setMsg(h.error === 'denied' ? tt('মাইক্রোফোনের অনুমতি নেই।', 'The microphone is blocked.') : h.error === 'silence' ? tt('কিছু শোনা যায়নি। আরেকটু জোরে বলো।', 'Nothing was heard. Speak a little louder.') : tt('এখন চেক করা যাচ্ছে না। ইন্টারনেট দেখো।', "Checking isn't available now. Check your internet."))
    const heard = h.texts.reduce((a, b) => (similarity(b, t.ko) > similarity(a, t.ko) ? b : a)), all = similarity(heard, t.ko), ok = all >= 0.72
    setRes({ all, heard, each: wordScores(t.ko, heard) }); setShow(true); play(ok ? 'right' : 'wrong'); recordSkill('S', ok); onDone?.(ok)
  }
  return <div className="sayback">
    <p className="word long" lang="ko">{show ? t.ko.split(' ').map((w, i) => <span key={i} className={res ? (res.each[i] >= 0.8 ? 'w-ok' : res.each[i] >= 0.55 ? 'w-mid' : 'w-no') : undefined}>{w} </span>) : <span className="muted">{tt('মনে করে বলো', 'Say it from memory')}</span>}</p>
    <div className="row">{show && <><Say text={t.ko} who={who} /><button type="button" className="icon" aria-label={tt('আস্তে শোনো', 'Listen slowly')} onClick={() => speak(t.ko, { who, rate: 0.55 })}><Turtle /></button></>}
      {canListen && <button type="button" className={`btn${on ? ' rec' : ''}`} disabled={on} onClick={go}><Mic />{on ? tt('শুনছি, বলো', 'Listening') : res ? tt('আবার বলি', 'Say it again') : tt('বলি, চেক করো', 'Say it and check')}</button>}<Record />{!show && <button type="button" className="link" onClick={() => setShow(true)}>{tt('দেখাও', 'Show it')}</button>}</div>
    <div aria-live="polite">{msg && <p className="note small">{msg}</p>}{res && <p className="small">{tt(`${num(Math.round(res.all * 100))}% মিলেছে। শোনা গেছে`, `${Math.round(res.all * 100)}% match. Heard`)}: <span lang="ko">{res.heard}</span>{res.each.some(x => x < 0.8) && <> <span className="muted">{tt('রঙিন শব্দগুলো আবার শোনো।', 'Listen again to the coloured words.')}</span></>}</p>}</div>
  </div>
}
