import { Link } from 'react-router-dom'
import { Brain, Sparkles, Cpu, WifiOff, ListChecks, ShieldCheck, PenLine, ArrowRight, FileText, Cloud } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const FEATURES = [
  [PenLine, 'Capture in seconds', 'Save notes, ideas and meeting takeaways. AI drafts a summary, tags and a category, and you review them before anything is saved.'],
  [Sparkles, 'Ask in plain language', 'Ask what you planned or decided and get an answer grounded in your own notes, with the sources listed.'],
  [Cpu, 'Hybrid AI, clearly labeled', 'Simple jobs use Chrome’s on-device model when it is available. Bigger ones use the cloud. Every result shows which one ran.'],
  [WifiOff, 'Works offline', 'Read, create and edit memories without a connection. Changes sync when you are back online.'],
  [ListChecks, 'Notes become tasks', 'Pull deadlines and action items out of any memory, accept the ones you want, and track them by due date.'],
  [ShieldCheck, 'Private to you', 'Each account can only read its own data, enforced by Firestore security rules and Firebase App Check.'],
]
const STEPS = [['01', 'Save', 'Write it down however it comes. Titles, tags and categories are optional help, not homework.'], ['02', 'Organize', 'Let AI suggest summaries, tags, dates and tasks. Edit or reject anything.'], ['03', 'Ask', 'Search by keyword or ask a question. Only your best-matching notes are used to answer.']]

export default function Landing() {
  const { user, configured } = useAuth()
  const inApp = user || !configured
  const cta = inApp ? { to: '/', label: 'Open Recall' } : { to: '/register', label: 'Get started' }
  const Logo = (
    <Link to="/welcome" className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-accent-500 to-sky-accent text-ink-950"><Brain size={20} /></span>
      <span className="font-[family-name:var(--font-display)] text-xl font-semibold">Recall</span>
    </Link>
  )
  return (
    <div className="min-h-full">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          {Logo}
          <nav className="flex items-center gap-2 sm:gap-6 text-sm">
            <a href="#features" className="hidden text-white/60 hover:text-white sm:block">Features</a>
            <a href="#how" className="hidden text-white/60 hover:text-white sm:block">How it works</a>
            {!inApp && <Link to="/login" className="text-white/80 hover:text-white">Sign in</Link>}
            <Link to={cta.to} className="btn-primary !py-2">{cta.label}</Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 lg:grid-cols-2 lg:py-24">
        <div>
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 px-3 py-1 text-xs text-accent-400"><Cpu size={13} /> On-device and cloud AI, always labeled</p>
          <h1 className="text-5xl leading-[1.05] sm:text-6xl">Remember everything. <span className="text-accent-400">Find it in a sentence.</span></h1>
          <p className="mt-6 max-w-lg text-lg text-white/65">Recall is your personal memory assistant. Save what matters, let AI organize it, then ask questions and get answers from your own notes.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={cta.to} className="btn-primary !px-6 !py-3">{cta.label} <ArrowRight size={16} /></Link>
            <a href="#how" className="btn-ghost !px-6 !py-3">See how it works</a>
          </div>
        </div>

        <div className="card relative p-5" aria-label="Example conversation">
          <p className="mb-4 text-[11px] uppercase tracking-widest text-white/40">Example</p>
          <div className="ml-auto max-w-[85%] rounded-2xl bg-accent-600/25 px-4 py-3 text-sm">What did I discuss with Ahmed?</div>
          <div className="mt-3 max-w-[92%] rounded-2xl bg-ink-800 px-4 py-3 text-sm leading-relaxed">
            Ahmed will share the API spec by Wednesday, and you agreed to ship the onboarding flow before the end of the month [1].
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-accent-500/50 px-2.5 py-1 text-xs text-accent-400"><FileText size={12} /> [1] Weekly sync with Ahmed</span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-xs text-sky-300"><Cloud size={12} /> Cloud AI</span>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="max-w-xl text-3xl sm:text-4xl">Built to be trusted with your notes</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title} className="card p-6">
              <span className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-accent-600/20 text-accent-400"><Icon size={20} /></span>
              <h3 className="text-lg">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="text-3xl sm:text-4xl">Three steps</h2>
        <ol className="mt-10 grid gap-8 md:grid-cols-3">
          {STEPS.map(([n, title, text]) => (
            <li key={n}>
              <span className="font-[family-name:var(--font-display)] text-5xl text-accent-500/60">{n}</span>
              <h3 className="mt-2 text-xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="card flex flex-col items-start justify-between gap-6 border-accent-500/30 p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl sm:text-3xl">Start remembering</h2>
            <p className="mt-2 text-white/60">Your first memory takes less than a minute.</p>
          </div>
          <Link to={cta.to} className="btn-primary !px-6 !py-3">{cta.label} <ArrowRight size={16} /></Link>
        </div>
      </section>
      <footer className="border-t border-white/10 px-5 py-6 text-center text-xs text-white/40">Recall · Built with Firebase AI Logic hybrid inference</footer>
    </div>
  )
}
