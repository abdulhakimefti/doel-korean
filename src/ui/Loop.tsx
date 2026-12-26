import { useEffect, useRef, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import { hasKorean, hush, repeat } from '../lib/audio'
import { get } from '../lib/store'
import type { Item } from '../lib/types'
import { Sounds } from './Break'
import { Both, num, tt } from './kit'

/** Words played one after another, each of them several times. `full` adds the sentences and goes round until it is stopped. */
export function Loop({ list, quiet, full }: { list: Item[]; quiet?: boolean; full?: boolean }) {
  const [at, setAt] = useState<number>(), [round, setRound] = useState(1), run = useRef(0), rows = useRef<(HTMLLIElement | null)[]>([]), voice = hasKorean() && !quiet, on = at !== undefined
  async function from(i: number) {
    const me = ++run.current, say = async (t: string, n: number) => (await repeat(t, n, get().way.pause * (full ? 1000 : 600))) && run.current === me
    for (let k = i; ; k++) {
      if (k >= list.length) { if (!full) break; k = 0; setRound(r => r + 1) }
      setAt(k)
      if (!(await say(list[k].ko, !full ? 2 : list[k].ko.includes(' ') ? Math.min(2, get().way.loop) : get().way.loop))) break
      if (full && list[k].ex && !(await say(list[k].ex!.ko, 1))) break
    }
    if (run.current === me) setAt(undefined)
  }
  const stop = () => { run.current++; hush(); setAt(undefined) }
  useEffect(() => { if (voice && !full) void from(0); return () => { run.current++; hush() } }, []) // eslint-disable-line
  useEffect(() => { if (full && on) rows.current[at]?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [at])
  // A dark screen stops the voice on most phones.
  useEffect(() => {
    if (!full || !on) return
    let lock: WakeLockSentinel | undefined, gone = false
    navigator.wakeLock?.request('screen').then(l => { if (gone) void l.release(); else lock = l }, () => {})
    return () => { gone = true; void lock?.release() }
  }, [full, on])
  return <div className={`loop${full ? ' full' : ''}`}>
    {voice && <div className="row loop-bar"><button type="button" className="btn plain" onClick={() => (on ? stop() : void from(0))}>{on ? <Pause size={19} /> : <Play size={19} />}{on ? tt('থামাও', 'Stop') : tt('সব শোনাও', 'Play them all')}</button>{on && <span className="muted" aria-live="off">{num(at + 1)} / {num(list.length)}{full && round > 1 && tt(`, ${num(round)} নম্বর বার`, `, round ${round}`)}</span>}</div>}
    <ul>{list.map((i, k) => <li key={i.id} ref={e => { rows.current[k] = e }} className={at === k ? 'on' : ''}><button type="button" disabled={!voice} onClick={() => void from(k)}><b lang="ko">{i.ko}</b><Sounds ko={i.ko} /><Both t={i} />{full && i.ex && <span className="loop-ex" lang="ko">{i.ex.ko}</span>}</button></li>)}</ul></div>
}
