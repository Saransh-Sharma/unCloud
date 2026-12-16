import React, { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  ArrowRight,
  AudioLines,
  Box,
  ChevronDown,
  FlaskConical,
  Image as ImageIcon,
  Layers3,
  LockKeyhole,
  PanelsTopLeft,
  Play,
  Settings,
  ArrowUpRight,
  LayoutGrid,
  Film,
} from 'lucide-react'
import GlowOrb from './rare/glow-orb'
import AiStatus from './rare/ai-status'
import { panel, store, go, openProject } from './store'
import { message, sample, type Project, type Job } from './domain'
import { waveform } from './db'
import { toast } from './rare/toast'
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={'wordmark ' + className}
      viewBox="0 0 238 53"
      aria-label="uncloud"
      role="img"
      fill="none"
      stroke="currentColor"
      strokeWidth="8.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 19v16c0 16 24 16 24-1V19m0 0v28M43 47V19m0 14c0-18 24-19 24-2v16M103 22.5a14.75 14.75 0 1 0 0 20M117 5v42" />
      <circle cx="144" cy="33" r="14.2" />
      <path d="M171 19v16c0 16 24 16 24-1V19m0 0v28" />
      <ellipse cx="219" cy="33" rx="14" ry="14.35" />
      <path d="M233 5v42" />
    </svg>
  )
}
export const icon = (kind: string, size = 16) =>
  kind === 'Music' ? (
    <AudioLines size={size} />
  ) : kind === 'Video' ? (
    <Film size={size} />
  ) : (
    <ImageIcon size={size} />
  )
export function IconButton({
  label,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button title={label} aria-label={label} {...props} className={'iconbtn ' + (props.className || '')}>
      {children}
    </button>
  )
}
export function Orb({ size = 68, hero = false }: { size?: number; hero?: boolean }) {
  const active = store((s) => s.working),
    playing = store((s) => s.playing),
    level = store((s) => s.audio),
    settle = store((s) => s.settle),
    reduce = store((s) => s.prefs.reduce)
  const [suspended, suspend] = useState(() =>
    document.hidden || window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => suspend(document.hidden || preference.matches)
    sync()
    document.addEventListener('visibilitychange', sync)
    preference.addEventListener('change', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      preference.removeEventListener('change', sync)
    }
  }, [])
  const paused = reduce || suspended
  // The reference animates its own listening envelope when level is omitted.
  // Only music playback should receive the player's measured audio level.
  if (hero) {
    return <GlowOrb aria-hidden state="listening" size={size} paused={paused || !!active} />
  }
  return (
    <GlowOrb
      aria-hidden
      size={size}
      paused={paused}
      className={settle && !paused ? 'engine-orb settling' : 'engine-orb'}
      state={
        active ? (active.action === 'create' ? 'thinking' : 'listening') : playing ? 'speaking' : 'idle'
      }
      level={playing ? level : undefined}
      colors={['#ff8d1a', '#ff4d01', '#ffb442', '#d43903', '#ff793d']}
      rim="#ffab47"
    />
  )
}
function Dust() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext('2d')!
    let n = 839343
    const rand = () => {
      n = (n * 16807) % 2147483647
      return n / 2147483647
    }
    const noise = () => rand() + rand() + rand() + rand() - 2
    ctx.scale(2, 2)
    for (let i = 0; i < 41000; i++) {
      const x = rand() * 1600 - 800,
        spread = Math.abs(x) / 800,
        y0 = 194 + 49 * Math.sin(x * 0.006 - 1.45) - 0.045 * x
      const s = rand(),
        y = y0 + noise() * (156 * s + 20) + Math.sin(x / 80 + s * 5) * 39
      const a = (1 - spread ** 1.1) * Math.pow(rand(), 5) * 0.51
      ctx.fillStyle = 'rgba(255,' + (90 + rand() * 95) + ',62,' + a + ')'
      ctx.fillRect(x + 800, y, 0.45 + rand() * 0.86, 0.45 + rand() * 0.86)
    }
    for (let j = 0; j < 75; j++) {
      const t = j / 74
      ctx.beginPath()
      for (let x = -800; x < 800; x += 2) {
        const h =
          181 +
          Math.sin(x * 0.007 + t * 2.6 - 0.5) * (9 + (36 * Math.abs(x)) / 800) +
          Math.sin(x * 0.003 - 0.7 + 3 * t) * 42 +
          (t - 0.5) * 30
        ctx.lineTo(800 + x, h)
      }
      ctx.lineWidth = 0.47
      ctx.strokeStyle = 'rgba(255,115,43,' + 0.075 * rand() + ')'
      ctx.stroke()
    }
  }, [])
  return <canvas aria-hidden ref={ref} className="dust" width="3200" height="840" />
}
export function Lockup({ about = false }: { about?: boolean }) {
  return (
    <div className={'lockup ' + (about ? 'about-lock' : '')}>
      <div className="brand-orb">
        <Orb hero size={about ? 44 : 100} />
      </div>
      <h1>
        <Wordmark />
      </h1>
      <h2>Imagination Runs Locally</h2>
      <p>{message}</p>
    </div>
  )
}
const nav = [
  ['Studio', PanelsTopLeft],
  ['Library', LayoutGrid],
  ['Models', Box],
  ['Labs', FlaskConical],
] as const
export function Header({ project, jobs }: { project?: Project; jobs: Job[] }) {
  const page = store((s) => s.page),
    working = store((s) => s.working),
    count = jobs.filter((j) => ['Waiting', 'Working'].includes(j.state)).length
  return (
    <header className="top">
      <div className="row brand-box">
        <button className="home-btn" onClick={() => go('Home')} aria-label="uncloud home">
          <Wordmark />
          <img src="/uncloud.svg" alt="" className="mini" />
        </button>
        {page === 'Studio' && project && (
          <>
            <i className="sep" />
            <button className="projectbtn" onClick={() => panel('Project')}>
              <span>{project.name}</span>
              <ChevronDown size={14} />
            </button>
          </>
        )}
      </div>
      <nav className="nav" aria-label="Main">
        {nav.map(([name, I]) => (
          <button
            key={name}
            aria-current={name === page || (page === 'Home' && name === 'Studio') ? 'page' : undefined}
            onClick={() => go(name)}
          >
            <I />
            {name}
          </button>
        ))}
      </nav>
      <div className="row headtools">
        <button
          className="enginebtn"
          title="uncloud Engine"
          aria-label={working ? 'Working · uncloud Engine' : 'Local engine · uncloud Engine'}
          onClick={() => panel('Engine')}
        >
          {working ? <Orb size={12} /> : <b />}
          <span>{working ? 'Working' : 'Local engine'}</span>
        </button>
        <IconButton label={'Queue' + (count ? ' · ' + count : '')} onClick={() => panel('Queue')}>
          <Layers3 />
          {count > 0 && <em>{count}</em>}
        </IconButton>
        <IconButton label="Settings" onClick={() => panel('Settings')}>
          <Settings />
        </IconButton>
      </div>
    </header>
  )
}
export function Peaks({ blob, url, bars = 68 }: { blob?: Blob; url?: string; bars?: number }) {
  const [peaks, p] = useState<number[]>([])
  useEffect(() => {
    let live = true
    ;(async () => {
      const a = await waveform(blob || (await (await fetch(url!)).blob()), bars)
      if (live) p(a)
    })().catch(() => {})
    return () => {
      live = false
    }
  }, [url, blob, bars])
  return (
    <span className="peaks" aria-hidden>
      {peaks.map((v, i) => (
        <i key={i} style={{ height: Math.max(3, v * 100) + '%' }} />
      ))}
    </span>
  )
}
export function Home() {
  return (
    <main className="welcome">
      <div className="atmosphere">
        <Dust />
      </div>
      <div className="intro">
        <Lockup />
        <div className="ctas">
          <button className="act primary" onClick={() => go('Studio')}>
            Open Studio
            <ArrowRight size={17} />
          </button>
          <button className="act" onClick={() => openProject(sample, 'night')}>
            <Play className="playicon" size={14} fill="currentColor" />
            Explore sample
          </button>
        </div>
      </div>
      <section className="showcase" aria-label="Night Crossing sample project">
        <div className="sample-title">
          <h3>Night Crossing</h3>
          <span>Sample project</span>
        </div>
        <div className="samples">
          {(['Image', 'Video', 'Music'] as const).map((name, i) => (
            <button
              key={name}
              title={'Explore sample ' + name.toLowerCase()}
              className={'sample-card media' + i}
              onClick={() => openProject(sample, ['night', 'passage', 'score'][i])}
            >
              <img className="cover" src={['/night.webp', '/dawn.webp', '/score.webp'][i]} alt="" />
              <span className="shade" />
              {i === 1 && (
                <span className="watch">
                  <Play size={18} fill="currentColor" />
                </span>
              )}
              {i === 2 && <Peaks url="/night.wav" bars={74} />}
              <span className="medialabel">
                {icon(name, 17)}
                {name}
              </span>{' '}
              <span className="duration">
                {i === 1 ? '0:05' : i === 2 ? '0:15' : <ArrowUpRight size={16} />}
              </span>
              <span className="sr-only"> · Explore sample</span>
            </button>
          ))}
        </div>
      </section>
      <button className="privacy" onClick={() => panel('Engine')}>
        <LockKeyhole size={13} />
        Your prompts and creations stay on your device.
      </button>
    </main>
  )
}
export function Feedback() {
  const status = store((s) => s.status)
  if (!status) return null
  return (
    <button className="feedback" onClick={() => panel('Queue')}>
      <AiStatus label={status.text} icon={<Orb size={12} />} timer={false} shimmer={false} />
      {status.fraction != null && <progress max={1} value={status.fraction} />}
    </button>
  )
}
export function Heading({ area, sub, children }: { area: string; sub: string; children?: ReactNode }) {
  return (
    <div className="heading">
      <div>
        <h1>
          <Wordmark />
          {area}
        </h1>
        <p>{sub}</p>
      </div>
      {children}
    </div>
  )
}
export function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: readonly (string | number)[]
  value: string | number
  onChange: (v: string) => void
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}
export function useCompact(max = 700) {
  const [compact, change] = useState(window.innerWidth <= max)
  useEffect(() => {
    const h = () => change(window.innerWidth <= max)
    window.addEventListener('resize', h)
    return () => window.removeEventListener('resize', h)
  }, [max])
  return compact
}
export function runAsync(op: () => Promise<unknown>) {
  void op().catch((e) =>
    toast.error(e instanceof Error ? e.message : 'That operation could not finish.'),
  )
}
