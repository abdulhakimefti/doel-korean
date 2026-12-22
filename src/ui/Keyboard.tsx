import { ArrowBigUp, Delete, Space } from 'lucide-react'
import { useState } from 'react'
import { addKey, backspace } from '../lib/korean'
import { tt } from './kit'
const ROWS = ['ㅂㅈㄷㄱㅅㅛㅕㅑㅐㅔ', 'ㅁㄴㅇㄹㅎㅗㅓㅏㅣ', 'ㅋㅌㅊㅍㅠㅜㅡ']
const UP: Record<string, string> = { ㅂ: 'ㅃ', ㅈ: 'ㅉ', ㄷ: 'ㄸ', ㄱ: 'ㄲ', ㅅ: 'ㅆ', ㅐ: 'ㅒ', ㅔ: 'ㅖ' }
export function Keyboard({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  const [up, setUp] = useState(false)
  return (
    <div className="kb">
      {ROWS.map((r, i) => (
        <div key={r}>
          {i === 2 && <button type="button" className="w" aria-label={tt('দ্বিগুণ অক্ষর', 'Shift')} aria-pressed={up} onClick={() => setUp(!up)}><ArrowBigUp fill={up ? 'currentColor' : 'none'} /></button>}
          {[...r].map(k => { const key = up ? UP[k] ?? k : k; return <button type="button" key={k} onClick={() => { onChange(addKey(value, key)); setUp(false) }}>{key}</button> })}
          {i === 2 && <button type="button" className="w" aria-label={tt('মুছো', 'Delete')} onClick={() => onChange(backspace(value))}><Delete /></button>}
        </div>
      ))}
      <div><button type="button" className="sp" aria-label={tt('ফাঁকা', 'Space')} onClick={() => onChange(value + ' ')}><Space /></button></div>
    </div>
  )
}
