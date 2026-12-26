import { Component, StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { BookOpenText, BriefcaseBusiness, CalendarCheck, ChefHat, Dumbbell, Flame, GraduationCap, IdCard, Languages, MessageSquareQuote, RotateCcw, SlidersHorizontal, Trophy, Type, UserRound, Zap } from 'lucide-react'
import '@fontsource/poppins/latin-400.css'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource/anton/latin-400.css'
import '@fontsource-variable/anek-bangla/index.css'
import '@fontsource/hind-siliguri/bengali-400.css'
import '@fontsource/hind-siliguri/bengali-500.css'
import '@fontsource/hind-siliguri/bengali-600.css'
import '@fontsource/black-han-sans/index.css'
import '@fontsource-variable/noto-sans-kr/index.css'
import './styles.css'
import { dueItems } from './lib/srs'
import { dayKey, streak, useStore } from './lib/store'
import { today } from './lib/check'
import { CheckRun, Checks } from './screens/Check'
import { Learn, LessonScreen, Placement, Review, Revise } from './screens/Learn'
import { Board, Hangul, Me, Welcome, Words } from './screens/More'
import { OwnRevise, Revisions, WayPage } from './screens/Plan'
import { Practice } from './screens/Practice'
import { Topik } from './screens/Topik'
import { Phrases, Shift, Student, Talk, Work } from './screens/Work'
import { Bird, num, tt } from './ui/kit'

const NAV = [
  ['', 'শেখা', 'Learn', BookOpenText], ['review', 'ঝালাই', 'Review', RotateCcw], ['check', 'মুখস্থ টেস্ট', 'Memory tests', CalendarCheck], ['practice', 'অনুশীলন', 'Practice', Dumbbell], ['work', 'কাজ', 'Work', BriefcaseBusiness], ['topik', 'TOPIK', 'TOPIK', GraduationCap], ['shift', 'শিফট', 'Shift', ChefHat], ['board', 'লিডারবোর্ড', 'Leaderboard', Trophy],
  ['words', 'আমার শব্দ', 'My words', Languages], ['phrases', 'পকেট বাক্য', 'Pocket phrases', MessageSquareQuote], ['student', 'ছাত্র ভিসা', 'Student visa', IdCard], ['hangul', 'হানগুল', 'Hangul', Type], ['way', 'পড়ার নিয়ম', 'My way', SlidersHorizontal], ['me', 'আমি', 'Me', UserRound]
] as const
const TABS = ['', 'review', 'practice', 'work', 'topik', 'me']
const read = () => decodeURIComponent(location.hash.replace(/^#\/?/, ''))

function App() {
  const s = useStore(), [at, setAt] = useState(read)
  useEffect(() => { const f = () => setAt(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  useEffect(() => { void scrollTo(0, 0) }, [at, !s.name])
  useEffect(() => { document.documentElement.lang = s.lang }, [s.lang])
  if (!s.name) return <Welcome />
  const go = (h: string) => { if (h === at) scrollTo(0, 0); else location.hash = `/${h}` }
  const [root, arg = ''] = at.split('/'), due = dueItems(s).length, tests = today(s).length, earned = s.xp[dayKey()] ?? 0
  const screen = root === 'lesson' ? <LessonScreen key={arg} id={arg} go={go} /> : root === 'way' ? <WayPage go={go} part={arg} /> : root === 'check' ? arg ? <CheckRun key={arg} id={arg} go={go} /> : <Checks go={go} /> : root === 'revise' ? arg.startsWith('own') ? <OwnRevise key={arg} id={arg} go={go} /> : arg ? <Revise key={arg} id={arg} go={go} /> : <Revisions go={go} /> : root === 'talk' ? <Talk key={arg} id={arg} go={go} /> : root === 'placement' ? <Placement go={go} /> : root === 'review' ? <Review go={go} /> : root === 'practice' ? <Practice arg={at.slice(9)} go={go} /> : root === 'work' ? <Work go={go} /> : root === 'topik' ? <Topik arg={arg} go={go} /> : root === 'shift' ? <Shift go={go} /> : root === 'board' ? <Board /> : root === 'words' ? <Words /> : root === 'phrases' ? <Phrases /> : root === 'student' ? <Student /> : root === 'hangul' ? <Hangul /> : root === 'me' ? <Me go={go} /> : <Learn go={go} />
  const nav = (ids: readonly string[], cls: string) => NAV.filter(n => ids.includes(n[0])).map(([h, a, b, I]) => { const on = root === h || (h === '' && (root === 'lesson' || (root === 'revise' && arg.startsWith('V')))) || (h === 'review' && root === 'revise' && !arg.startsWith('V')) || (h === 'work' && root === 'talk'); return <button key={h} className={`${cls}${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => go(h)}><I />{tt(a, b)}{h === 'check' && tests > 0 && <span className="n">{num(tests)}</span>}{h === 'review' && due > 0 && (cls ? <span className="n">{num(due)}</span> : <i>{due > 99 ? num(99) + '+' : num(due)}</i>)}</button> })
  return <div className="app">
    <nav className="side" aria-label={tt('মূল মেনু', 'Main menu')}><div className="brand"><Bird /><div><b>দোয়েল</b><span>Doel Korean</span></div></div>{nav(NAV.map(n => n[0]), 'nav')}</nav>
    <div className="main"><header className="top"><span className="logo"><Bird />দোয়েল</span><span className="stat" title={tt('স্ট্রিক', 'Streak')}><Flame color="#ff8a1f" fill="#ffd657" />{num(streak(s))}<span className="sr">{tt('দিনের স্ট্রিক', 'day streak')}</span></span><span className="stat" title={tt('আজকের লক্ষ্য', "Today's goal")}><Zap color="#7a1040" fill={earned >= s.goal ? '#ffd657' : 'none'} />{num(earned)} / {num(s.goal)}<span className="sr">XP</span></span></header><main>{screen}</main></div>
    <nav className="tabs" aria-label={tt('মেনু', 'Menu')}>{nav(TABS, '')}</nav></div>
}
/** Progress lives in the browser, so a crash on one screen must never look like lost progress. */
class Safe extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() {
    if (!this.state.broken) return this.props.children
    return <div className="overlay" style={{ background: 'var(--wine-1)', color: 'var(--ink)' }}><Bird mood="sad" /><h2>{tt('এই পাতাটা খুলতে পারছি না', "This page won't open")}</h2><p>{tt('তোমার অগ্রগতি ঠিক আছে।', 'Your progress is safe.')}</p><button className="btn" onClick={() => { location.hash = ''; location.reload() }}>{tt('ম্যাপে ফিরি', 'Back to the map')}</button></div>
  }
}
createRoot(document.getElementById('root')!).render(<StrictMode><Safe><App /></Safe></StrictMode>)
