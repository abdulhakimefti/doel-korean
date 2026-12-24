import { useState } from 'react'
import { BookmarkCheck, BookmarkPlus, ChevronDown } from 'lucide-react'
import { said, spell, toBangla } from '../lib/bangla'
import { notes } from '../lib/grammar'
import { pronounce } from '../lib/korean'
import { explain, type Fix, type Part, type Word } from '../lib/parse'
import { flipOpt, get, set, useStore } from '../lib/store'
import type { Tri } from '../lib/types'
import { Say, tt } from './kit'

const KIND: Record<Part['kind'], [string, string]> = { word: ['শব্দ', 'word'], particle: ['পার্টিকেল', 'particle'], ending: ['শেষ অংশ', 'ending'] }
const first = (t: string) => t.replace(/\s*\([^)]*\)/g, '').split(/[,;]/)[0].trim() || t
/** The short meaning that stands under a word. */
const short = (w: Word) => w.parts.filter(p => p.kind === 'word' && p.ko !== '이다').map(p => first(tt(p.bn, p.en))).join(' ')
/** The part of the word that carries the meaning, then its particle or ending in another colour. */
const Tone = ({ w }: { w: Word }) => { const i = w.text.indexOf(w.core), cut = i + w.stem, kind = w.parts.some(p => p.kind === 'particle') && !w.parts.some(p => p.kind === 'ending') ? 'pt' : 'en-d'; return <>{w.text.slice(0, cut)}{cut < i + w.core.length && <i className={kind}>{w.text.slice(cut, i + w.core.length)}</i>}{w.text.slice(i + w.core.length)}</> }

/** Everything about one word: how it sounds, how it is spelled, and what each piece means. */
export function WordCard({ w }: { w: Word }) {
  const s = useStore(), base = w.parts.find(p => p.kind === 'word'), sound = said(w), kept = s.custom.some(c => c.ko === base?.ko)
  return <div className="wcard">
    <div className="row" style={{ flexWrap: 'nowrap' }}><Say text={w.core} /><div className="grow"><p className="wk" lang="ko">{w.core}</p><p className="small">{tt('শোনায়', 'Sounds like')} <b lang="ko">[{sound}]</b> <span lang="bn">{toBangla(sound)}</span></p></div>
      {base && /[가-힣]/.test(base.ko) && <button type="button" className="icon" disabled={kept} aria-label={kept ? tt('আমার শব্দে আছে', 'In my words') : tt('আমার শব্দে রাখো', 'Save to my words')} onClick={() => { const id = `own.${Date.now()}`; set(x => ({ custom: [...x.custom, { id, ko: base.ko, bn: base.bn, at: Date.now() }], items: { ...x.items, [id]: { sk: {}, miss: 0 } } })) }}>{kept ? <BookmarkCheck /> : <BookmarkPlus />}</button>}</div>
    <ul className="parts">{w.parts.map((p, i) => <li key={i} className={`k-${p.kind}`}><b lang="ko">{p.ko}</b><span className="kind">{tt(...KIND[p.kind])}</span><span><span lang="bn">{p.bn}</span> <span className="en small">{p.en}</span></span></li>)}</ul>
    <Spell ko={w.core} />
  </div>
}
export function Spell({ ko }: { ko: string }) {
  return <div className="spell" aria-label={tt('বানান', 'Spelling')}>{spell(ko).map((x, i) => <div key={i}><b lang="ko">{x.c}</b><span>{x.letters.map((l, j) => <span key={j}><i lang="ko">{l.l}</i> <span lang="bn">{l.name}</span></span>)}</span></div>)}</div>
}

/** A Korean line with sound and meaning under every word. Tap a word for the details. */
export function Gloss({ t, lesson, fix, who, grammar = true, tran = true, all }: { t: Tri; lesson?: string; fix?: Fix; who?: 'A' | 'B'; grammar?: boolean; tran?: boolean; /** Show sound and meaning whatever the switches say. */ all?: boolean }) {
  const o = useStore().opt, ws = explain(t, lesson, fix), [at, setAt] = useState<number>()
  // The grammar of the whole line, without what the open card already says.
  const mine = at === undefined ? [] : ws[at].parts.map(p => p.ko), hints = grammar ? notes(ws).filter(h => !mine.includes(h.pat)) : []
  return <div className="gloss">
    <div className="gl-line"><Say text={t.ko} who={who} /><div className="gl-words" lang="ko">{ws.map((w, i) => <button type="button" key={i} aria-expanded={at === i} className={at === i ? 'on' : ''} disabled={!w.core} onClick={() => setAt(at === i ? undefined : i)}><b><Tone w={w} /></b>{(all || o.said) && w.core && <span className="gs" lang="bn">{toBangla(said(w))}</span>}{(all || o.mean) && <span className="gm" lang={get().lang}>{short(w)}</span>}</button>)}</div></div>
    {at !== undefined && ws[at] && <WordCard key={at} w={ws[at]} />}
    {tran && (all || o.tran) && <div className="gl-tran"><p lang="bn">{t.bn}</p><p className="en small">{t.en}</p></div>}
    {at !== undefined && hints.length > 0 && <ul className="hints"><li className="small muted">{tt('এই বাক্যের ব্যাকরণ', 'Grammar in this sentence')}</li>{hints.map(h => <li key={h.pat}><b lang="ko">{h.pat}</b> <span lang="bn">{h.bn}</span> <span className="en small">{h.en}</span></li>)}</ul>}
  </div>
}
/** Switches for the lines under a text. */
export function Helps() {
  const o = useStore().opt
  return <div className="chips" role="group" aria-label={tt('কী দেখাবে', 'What to show')}>{([['said', 'উচ্চারণ', 'Sound'], ['mean', 'শব্দের অর্থ', 'Word meaning'], ['tran', 'বাক্যের অর্থ', 'Sentence meaning']] as const).map(([k, a, b]) => <button type="button" key={k} className={`chip ${o[k] ? 'on' : ''}`} aria-pressed={o[k]} onClick={() => flipOpt(k)}>{tt(a, b)}</button>)}</div>
}
/** A sentence breakdown that stays folded until it is wanted. */
export function Explain({ t, lesson, open }: { t: Tri; lesson?: string; open?: boolean }) {
  const [on, setOn] = useState(!!open)
  return <div className="explain"><button type="button" className="link small" aria-expanded={on} onClick={() => setOn(!on)}>{tt('শব্দ ধরে ভেঙে দেখো', 'See it word by word')}<ChevronDown size={17} style={{ rotate: on ? '180deg' : undefined }} /></button>{on && <Gloss t={t} lesson={lesson} tran={false} all />}</div>
}
/** How a whole word or sentence sounds, in Hangul and in Bangla letters. */
export function Sounds({ ko }: { ko: string }) {
  const p = pronounce(ko)
  return <p className="said">{p !== ko && <b lang="ko">[{p}] </b>}<span lang="bn">{toBangla(p)}</span></p>
}
