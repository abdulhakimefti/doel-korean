import { useState, type ReactNode } from 'react'
import { Volume2 } from 'lucide-react'
import { speak } from '../lib/audio'
import { get, useStore } from '../lib/store'
import type { Tri } from '../lib/types'

export const tt = (bn: string, en: string) => (get().lang === 'bn' ? bn : en)
export const num = (n: number) => n.toLocaleString(get().lang === 'bn' ? 'bn-BD' : 'en-US')

/** The doel (oriental magpie-robin), national bird of Bangladesh and a cousin in looks of Korea's lucky magpie. */
export function Bird({ mood = '', tint = '#ffd657' }: { mood?: '' | 'happy' | 'sad'; tint?: string }) {
  return (
    <svg className={`bird ${mood}`} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M84 62 113 22l5 8-24 47z" fill="#2b1026" /><path d="M90 66 111 32l3 4-20 37z" fill="#fff" />
      <path d="M52 100v13m-7 0h13M68 100v13m-7 0h13" stroke="#5d4759" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="62" cy="75" rx="33" ry="28" fill="#fff" stroke="#2b1026" strokeWidth="3" />
      <g className="head">
        <path d="M28 66C22 36 40 16 60 18c21 2 30 22 27 44-14 12-42 16-59 4z" fill="#2b1026" />
        <path d="M31 40 10 46l20 7z" fill={tint} /><circle cx="46" cy="38" r="7.5" fill="#fff" />
        {mood === 'happy' ? <path d="M42 39q4-6 8 0" stroke="#2b1026" strokeWidth="3" fill="none" strokeLinecap="round" /> : <circle cx="44" cy={mood === 'sad' ? 41 : 38} r="3.8" fill="#2b1026" />}
      </g>
      <path d="M36 66q22 14 50-2l2 7Q62 86 35 73z" fill={tint} />
      <g className="wing"><path d="M58 64c18-6 34 2 40 16-14 14-34 12-42 0z" fill="#2b1026" /><path d="M66 76q14 6 27 3" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" /></g>
    </svg>
  )
}
const FACES = [['#7a1040', '#ffd657'], ['#2a37d4', '#ffc6d9'], ['#cfe6a6', '#c21f63'], ['#d9c8ff', '#ff8a1f'], ['#ffd657', '#2a37d4'], ['#ff8a1f', '#cfe6a6']]
export const Face = ({ n }: { n: number }) => <span className="face" style={{ background: FACES[n % 6][0] }}><Bird tint={FACES[n % 6][1]} /></span>

export function Say({ text, who, big, rate }: { text: string; who?: 'A' | 'B'; big?: boolean; rate?: number }) {
  const [on, setOn] = useState(false)
  return <button type="button" className={`say${big ? ' big' : ''}${on ? ' on' : ''}`} aria-label={tt('শোনো', 'Listen')} onClick={async e => { e.stopPropagation(); setOn(true); await speak(text, { who, rate }); setOn(false) }}><Volume2 /></button>
}
/** Bangla first, English under it. Both are always shown for lesson content. */
export const Both = ({ t, big }: { t: Pick<Tri, 'bn' | 'en'>; big?: boolean }) => <><p lang="bn" className={big ? 'mean' : undefined}>{t.bn}</p><p className="en small">{t.en}</p></>
export const Bar = ({ v, label }: { v: number; label: string }) => <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${Math.max(2, Math.min(100, v * 100))}%` }} /></div>
export function Page({ title, lead, children, tone = 'wine' }: { title: string; lead?: string; children: ReactNode; tone?: string }) {
  useStore()
  return <div className={`page tone-${tone}`}><h1>{title}</h1>{lead && <p className="lead">{lead}</p>}{children}</div>
}
