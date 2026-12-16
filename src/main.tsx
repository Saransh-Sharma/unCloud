import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { store, get, set, panel, openProject, refresh } from './store'
import { init, read, useRecords, allAssets, allProjects, allJobs } from './db'
import { title, errorText } from './domain'
import { Header, Home } from './ui'
import { Studio } from './Studio'
import { Sections, Panels } from './Sections'
import Toaster from './rare/toast'
import './styles.css'
import './pages.css'

function App() {
  const s = store(),
    projects = useRecords(allProjects),
    assets = useRecords(allAssets),
    jobs = useRecords(allJobs)
  const project = projects.find((p) => p.id === s.pid)
  const [err, error] = useState(''),
    [ready, mount] = useState(false)
  useEffect(() => {
    ;(async () => {
      try {
        await init()
        const pid = read('recent', '')
        if (pid) await openProject(pid)
        void refresh()
      } catch (e) {
        error(errorText(e))
      } finally {
        mount(true)
      }
    })()
    navigator.gpu
      ?.requestAdapter()
      .then((g) => set({ gpu: !!g }))
      .catch(() => set({ gpu: false }))
    if (!navigator.gpu) set({ gpu: false })
    function keyboard(e: KeyboardEvent) {
      const s = get()
      if (s.panel) return
      if (e.key === 'Escape' && s.focus) {
        set({ focus: false })
        return
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        panel('Project')
        return
      }
      if ((e.target as HTMLElement)?.closest('input,textarea,select,video,[contenteditable]')) return
      if (e.key === '?') panel('Shortcuts')
      if (e.key.toLowerCase() === 'f' && s.page === 'Studio') set({ focus: !s.focus })
      if (e.key === '/' && s.page === 'Studio') {
        e.preventDefault()
        document.querySelector('textarea')?.focus()
      }
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  }, [])
  useEffect(() => {
    document.title =
      s.page === 'Studio' && project
        ? project.name + ' · Uncloud Studio'
        : s.page === 'Home'
          ? title
          : s.page + ' · Uncloud Studio'
  }, [s.page, project?.name])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [s.page])
  if (!ready)
    return (
      <div className="boot">
        <img width={46} src="/uncloud.svg" alt="Opening Uncloud Studio" />
      </div>
    )
  if (err)
    return (
      <div className="boot">
        <h1>Browser storage is unavailable.</h1>
        <p>{err}</p>
        <button className="act" onClick={() => location.reload()}>
          Retry
        </button>
      </div>
    )
  return (
    <MotionConfig reducedMotion={s.prefs.reduce ? 'always' : 'user'}>
      <div
        className={
          'app ' +
          (s.prefs.reduce ? 'reduce ' : '') +
          (s.prefs.density ? 'compact ' : '') +
          (s.focus ? 'focusing' : '')
        }
      >
        {!s.focus && <Header project={project} jobs={jobs} />}
        {s.page === 'Home' ? (
          <Home />
        ) : s.page === 'Studio' ? (
          <Studio project={project} assets={assets.filter((a) => a.pid === s.pid)} />
        ) : (
          <Sections assets={assets} projects={projects} jobs={jobs} />
        )}
        <Panels assets={assets} projects={projects} jobs={jobs} />
        <Toaster position="bottom-center" visibleToasts={2} />
      </div>
    </MotionConfig>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
