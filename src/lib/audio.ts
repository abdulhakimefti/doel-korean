import { get } from './store'

let voices: SpeechSynthesisVoice[] = []
const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined
const refresh = () => { voices = synth?.getVoices().filter(v => v.lang.replace('_', '-').toLowerCase().startsWith('ko')) ?? [] }
refresh()
synth?.addEventListener?.('voiceschanged', refresh)
export const hasKorean = () => { if (!voices.length) refresh(); return voices.length > 0 }

let turn = 0
/** Read Korean aloud. Resolves when finished; false means no Korean voice. */
export function speak(...a: Parameters<typeof say>) { turn++; return say(...a) }
/** Say it again and again until something else is played. Of three or more, every second one is slow. True when it was not cut short. */
export async function repeat(text: string, times = 3, rest = 450): Promise<boolean> {
  const mine = ++turn
  for (let i = 0; i < times; i++) {
    if (!(await say(text, i % 2 && times > 2 ? { rate: 0.6 } : {})) || turn !== mine) return false
    await new Promise(r => setTimeout(r, rest))
    if (turn !== mine) return false
  }
  return true
}
function say(text: string, opt: { rate?: number; who?: 'A' | 'B' } = {}): Promise<boolean> {
  if (!synth || !hasKorean()) return Promise.resolve(false)
  synth.cancel()
  return new Promise(done => {
    const u = new SpeechSynthesisUtterance(text)
    u.lang = 'ko-KR'
    u.voice = opt.who === 'B' && voices[1] ? voices[1] : voices[0]
    u.rate = opt.rate ?? get().rate
    u.pitch = opt.who === 'B' && !voices[1] ? 0.75 : 1
    const timer = setTimeout(() => done(true), 3000 + text.length * 450)
    const end = () => { clearTimeout(timer); done(true) }
    u.onend = end; u.onerror = end
    synth.speak(u)
  })
}
export const hush = () => { turn++; synth?.cancel() }

type Rec = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; abort(): void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null }
const RecCtor = typeof window !== 'undefined' ? ((window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition) as (new () => Rec) | undefined : undefined
export const canListen = !!RecCtor
export type Heard = { texts: string[] } | { error: 'denied' | 'silence' | 'failed' }
export function listen(): Promise<Heard> {
  if (!RecCtor) return Promise.resolve({ error: 'failed' })
  hush()
  return new Promise(done => {
    const r = new RecCtor(); let settled = false
    const finish = (h: Heard) => { if (!settled) { settled = true; clearTimeout(t); done(h) } }
    const t = setTimeout(() => { r.abort(); finish({ error: 'silence' }) }, 12000)
    r.lang = 'ko-KR'; r.interimResults = false; r.maxAlternatives = 4
    r.onresult = e => finish({ texts: Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map(a => a.transcript) })
    r.onerror = e => finish({ error: e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'denied' : e.error === 'no-speech' ? 'silence' : 'failed' })
    r.onend = () => finish({ error: 'silence' })
    try { r.start() } catch { finish({ error: 'failed' }) }
  })
}

let ctx: AudioContext | undefined
const audio = () => { ctx ??= new AudioContext(); void ctx.resume(); return ctx }
function tone(freq: number, at: number, len: number, type: OscillatorType = 'triangle', vol = 0.12) {
  const c = audio(), o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at
  o.type = type; o.frequency.value = freq
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + len)
}
const TUNES = {
  right: [[660, 0, 0.12], [990, 0.09, 0.2]], wrong: [[220, 0, 0.16], [165, 0.12, 0.26]],
  life: [[523, 0, 0.1], [659, 0.08, 0.1], [784, 0.16, 0.24]], done: [[523, 0, 0.14], [659, 0.12, 0.14], [784, 0.24, 0.14], [1047, 0.36, 0.45]],
  bell: [[1320, 0, 0.5], [1760, 0.14, 0.6]]
} as const
export function play(name: keyof typeof TUNES) {
  if (!get().sound) return
  try { TUNES[name].forEach(([f, a, l]) => tone(f, a, l)) } catch { /* sound is optional */ }
}
/** Quiet kitchen noise for the shift simulator. Returns a stop function. */
export function kitchenNoise(level = 0.05): () => void {
  if (!get().sound) return () => {}
  try {
    const c = audio(), buf = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain()
    src.buffer = buf; src.loop = true; lp.type = 'bandpass'; lp.frequency.value = 900; lp.Q.value = 0.4; g.gain.value = level
    src.connect(lp).connect(g).connect(c.destination); src.start()
    const clink = setInterval(() => { if (Math.random() < 0.5) tone(1800 + Math.random() * 1600, 0, 0.09, 'sine', 0.03) }, 900)
    return () => { clearInterval(clink); src.stop() }
  } catch { return () => {} }
}
