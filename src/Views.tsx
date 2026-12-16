import { useEffect, useState } from 'react'
import {
  ArrowRight,
  CalendarDays,
  Check,
  Download,
  Ellipsis,
  FileArchive,
  FolderOpen,
  HardDrive,
  Heart,
  Layers,
  LockKeyhole,
  MonitorCheck,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Upload,
  Undo2,
  X,
  ExternalLink,
  FlaskConical,
} from 'lucide-react'
import * as Popover from '@radix-ui/react-popover'
import Folder from './rare/folder-component'
import Calendar from './rare/subscription-calendar'
import { toast } from './rare/toast'
import {
  store,
  go,
  openProject,
  set,
  panel,
  request,
  prefs,
  defaults,
  chooseModel,
  favorite,
  refresh,
} from './store'
import { Heading, IconButton, icon, runAsync } from './ui'
import { db, download, backup, exportSelection } from './db'
import { models, model, draft, gb, safe, kinds, type Job, type Asset, type Project } from './domain'
import { artPosition } from './Studio'

export type Props = { assets: Asset[]; projects: Project[]; jobs: Job[] }
export const date = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
export function saveProject(p: Project) {
  runAsync(async () => {
    const file = await backup(p)
    download(file, safe(p.name) + '.uncloud.zip')
    toast.success('Backup prepared.')
  })
}
export function Library({ assets, projects }: Props) {
  const [filter, F] = useState('All creations'),
    [query, Q] = useState(''),
    [day, D] = useState<Date | null>(null),
    [sel, S] = useState<string[]>([]),
    [pid, P] = useState(''),
    [picking, pick] = useState(false)
  const items = assets.filter((a) => !a.ref),
    trashView = filter === 'Recently deleted'
  const visible = items.filter(
    (a) =>
      !!a.removed === trashView &&
      (!pid || pid === a.pid) &&
      (!day || date(a.at) === date(+day)) &&
      (filter === 'Favorites' ? a.fav : filter === 'All creations' || trashView || filter === a.kind) &&
      [
        a.name,
        a.recipe.prompt,
        a.recipe.lyrics,
        model(a.recipe.model).name,
        a.details,
        a.recipe.seed,
        projects.find((p) => p.id === a.pid)?.name,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  )
  const selected = items.filter((a) => sel.includes(a.id))
  const toggle = (id: string) => S(sel.includes(id) ? sel.filter((v) => v !== id) : [...sel, id])
  const clear = () => {
    pick(false)
    S([])
  }
  const selectedProject = projects.find((p) => p.id === pid)
  return (
    <main className="page library">
      <Heading area="Library" sub="Everything you've created, in one place.">
        <div className="row">
          <button className="act" onClick={() => panel('Restore')}>
            <Upload size={15} />
            Restore
          </button>
          <button className="act primary" onClick={() => panel('New project')}>
            <Plus size={17} />
            New project
          </button>
        </div>
      </Heading>
      {!trashView && !pid && !query && (
        <>
          <h2 className="sectiontitle">Recent projects</h2>
          <div className="folders">
            {projects.map((p) => {
              const arr = items.filter((a) => a.pid === p.id && !a.removed)
              return (
                <article key={p.id} className="foldercard">
                  <button className="folderopen" onClick={() => openProject(p.id)}>
                    <div className="folderpic">
                      <Folder size="sm" covers={arr.slice(0, 3).map((a) => a.thumb || '/uncloud.svg')} />
                    </div>
                    <div className="folderinfo">
                      <b>{p.name}</b>
                      <small>
                        {p.example ? 'Sample · ' : ''}
                        {arr.length} {arr.length === 1 ? 'creation' : 'creations'}
                      </small>
                    </div>
                  </button>
                  <Popover.Root>
                    <Popover.Trigger asChild>
                      <button className="iconbtn" aria-label={'Manage ' + p.name}>
                        <Ellipsis />
                      </button>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content sideOffset={8} className="menu">
                        <Popover.Close asChild>
                          <button onClick={() => P(p.id)}>
                            <FolderOpen />
                            Browse creations
                          </button>
                        </Popover.Close>
                        <Popover.Close asChild>
                          <button onClick={() => saveProject(p)}>
                            <FileArchive />
                            Back up project
                          </button>
                        </Popover.Close>
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </article>
              )
            })}
          </div>
        </>
      )}
      <div className="browsehead">
        <div className="tabs">
          {['All creations', 'Favorites', ...kinds, 'Recently deleted'].map((t) => (
            <button
              aria-pressed={filter === t}
              key={t}
              onClick={() => {
                F(t)
                clear()
              }}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="row tools">
          <label className="search">
            <Search size={16} />
            <input
              type="search"
              value={query}
              onChange={(e) => Q(e.target.value)}
              placeholder="Search prompts or models"
              aria-label="Search library"
            />
          </label>
          <Popover.Root>
            <Popover.Trigger asChild>
              <button className="iconbtn outlinebtn" aria-label="Browse by date">
                <CalendarDays />
              </button>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Content className="calendar" sideOffset={9} align="end" collisionPadding={14}>
                <Calendar
                  subscriptions={items
                    .filter((a) => !!a.removed === trashView)
                    .map((a) => ({
                      id: a.id,
                      name: a.name,
                      date: new Date(a.at),
                      icon: <img alt="" src={a.thumb} />,
                      color: '#ff895c',
                    }))}
                  expandOnClick={false}
                  selected={day}
                  selectable
                  onSelect={(d) => D(d)}
                  summaryLabel="Creations"
                  summaryValue={day ? date(+day) : 'Choose a date'}
                />
                <div className="row">
                  <button className="subtle" onClick={() => D(null)}>
                    Clear date
                  </button>
                  <Popover.Close className="act small">Done</Popover.Close>
                </div>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
          <button className="act small" onClick={() => (picking ? clear() : pick(true))}>
            {picking ? 'Cancel' : 'Select'}
          </button>
        </div>
      </div>
      {(pid || day || picking) && (
        <div className="row filters">
          {selectedProject && (
            <button className="chip" onClick={() => P('')}>
              {selectedProject.name}
              <X />
            </button>
          )}
          {day && (
            <button className="chip" onClick={() => D(null)}>
              {date(+day)}
              <X />
            </button>
          )}
          {picking && (
            <>
              <button className="subtle" onClick={() => S(visible.map((a) => a.id))}>
                Select all
              </button>
              <button
                className="act small"
                disabled={!sel.length}
                onClick={() => runAsync(() => exportSelection(selected))}
              >
                <Download size={15} />
                Export {sel.length}
              </button>
              {selected.length === 2 && selected.every((a) => a.kind === 'Image') && (
                <button
                  className="act small"
                  onClick={() => set({ target: selected[0], compare: selected[1].id, panel: 'Compare' })}
                >
                  Compare
                </button>
              )}
            </>
          )}
        </div>
      )}
      <div className="gallery">
        {visible.map((a) => (
          <article className={'asset-card ' + (sel.includes(a.id) ? 'chosen' : '')} key={a.id}>
            <button
              className="assetopen"
              onClick={() => {
                if (picking) toggle(a.id)
                else set({ target: a, panel: 'Recipe' })
              }}
            >
              <div className="thumb">
                <img loading="lazy" src={a.thumb} alt="" />
                <div className="tag">
                  {picking ? (
                    sel.includes(a.id) ? (
                      <Check size={17} />
                    ) : (
                      <span className="checkbox" />
                    )
                  ) : (
                    icon(a.kind, 15)
                  )}
                  {a.example && !picking ? 'Sample' : ''}
                </div>
              </div>
              <b>{a.name.replace(/[,.!?\s]+$/g, '')}</b>
              <small>
                {date(a.at)} · {a.example ? 'Night Crossing' : model(a.recipe.model).name}
              </small>
            </button>
            {!picking &&
              (trashView ? (
                <IconButton
                  label="Restore creation"
                  onClick={() =>
                    runAsync(async () => {
                      await db.assets.update(a.id, { removed: undefined })
                      toast.success('Restored locally.')
                    })
                  }
                >
                  <Undo2 />
                </IconButton>
              ) : (
                <IconButton
                  label={a.fav ? 'Remove favorite' : 'Favorite'}
                  onClick={() => favorite(a)}
                  className={a.fav ? 'on' : ''}
                >
                  <Heart fill={a.fav ? 'currentColor' : 'none'} />
                </IconButton>
              ))}
          </article>
        ))}
      </div>
      {!visible.length && (
        <div className="blank">
          <Layers />
          <h2>
            {query || day
              ? 'No matches'
              : trashView
                ? 'Nothing deleted'
                : filter === 'Favorites'
                  ? 'No favorites yet'
                  : 'No creations here yet'}
          </h2>
          <p>
            {query || day
              ? 'Try another prompt or clear the date.'
              : trashView
                ? 'Deleted work stays here until you restore it.'
                : filter === 'Favorites'
                  ? 'Use the heart on a creation to keep it here.'
                  : 'Your next creation will appear here.'}
          </p>
          <button className="act" onClick={() => go('Studio')}>
            Open Studio
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </main>
  )
}
export function StorageLine() {
  const cache = store((s) => s.cache)
  const [est, E] = useState<StorageEstimate>()
  useEffect(() => {
    navigator.storage
      ?.estimate()
      .then(E)
      .catch(() => {})
  }, [cache])
  const usage = est?.usage || 0,
    total = est?.quota || 0,
    bytes = cache.reduce((a, c) => a + c.bytes, 0)
  return (
    <div className="storage">
      <div className="row">
        <HardDrive size={16} />
        <b>Browser storage</b>
      </div>
      <p>
        {total ? gb(usage) + ' used of ' + gb(total) + ' quota' : 'Quota unavailable'} · {gb(bytes)} in
        weight ranges
      </p>
      <div className="track">
        <i style={{ width: (total ? Math.min(100, (100 * usage) / total) : 0) + '%' }} />
      </div>
      <small>
        Browser quota can exceed free disk space. Download one checkpoint at a time and back up important
        projects.
      </small>
    </div>
  )
}
export function Models({ jobs }: Props) {
  const s = store(),
    [filter, F] = useState('All models')
  useEffect(() => {
    void refresh()
  }, [])
  const status = (id: string) =>
    jobs.find((j) => j.r.model === id && !['Cancelled', 'Interrupted'].includes(j.state))
  const count = (id: string) => s.cache.filter((e) => e.owner === id).reduce((n, c) => n + c.bytes, 0)
  return (
    <main className="page models">
      <Heading area="Models" sub="Choose what powers your creativity.">
        <button className="act" onClick={() => panel('Settings')}>
          <HardDrive size={17} />
          Manage storage
        </button>
      </Heading>
      <div className="modelhead">
        <div className="tabs">
          {['All models', 'Image', 'Video', 'Music', 'On device'].map((t) => (
            <button key={t} aria-pressed={t === filter} onClick={() => F(t)}>
              {t}
            </button>
          ))}
        </div>
        <button className="subtle" onClick={() => panel('Engine')}>
          <MonitorCheck size={16} />
          {s.gpu === false ? 'Check WebGPU' : s.gpu ? 'WebGPU available' : 'Check compatibility'}
        </button>
      </div>
      <div className="modelgrid">
        {models
          .filter(
            (m) =>
              filter === 'All models' ||
              (filter === 'On device'
                ? count(m.id) > 0 || s.active === m.id
                : filter === 'Image'
                  ? m.modes.some((mode) => !['Music', 'Video'].includes(mode))
                  : m.modes.some((mode) => mode === filter)),
          )
          .map((m) => {
            const bytes = count(m.id),
              j = status(m.id),
              active = s.active === m.id
            const busy = j?.state === 'Working' || j?.state === 'Waiting'
            return (
              <article key={m.id} className="modelcard">
                <div className="modelart" style={{ backgroundPosition: artPosition(m.id) }}>
                  {m.id === 'bonsai' && <span className="tag">Recommended</span>}
                  <span className="tag">{m.size} GB</span>
                </div>
                <div className="modelbody">
                  <h2>{m.name}</h2>
                  <p>{m.about}</p>
                  <a target="_blank" rel="noreferrer" href={'https://huggingface.co/' + m.repo}>
                    {m.id === 'ideo' && <LockKeyhole size={13} />}
                    {m.license}
                    <ArrowUpRightIcon />
                  </a>
                  <div className="cacheline">
                    {active ? (
                      <span className="success">Loaded in memory</span>
                    ) : bytes ? (
                      gb(bytes) + ' cached'
                    ) : j?.action === 'check' && j.state === 'Completed' ? (
                      'Compatibility check passed'
                    ) : (
                      'No local weights detected'
                    )}
                  </div>
                  {busy && (
                    <button className="joblink" onClick={() => panel('Queue')}>
                      {j?.state === 'Waiting' ? 'Waiting in queue' : s.status?.text || 'Opening model…'}
                    </button>
                  )}
                  {j?.state === 'Failed' && (
                    <button className="joblink error" title={j.reason} onClick={() => panel('Queue')}>
                      {j.reason}
                    </button>
                  )}
                  <div className="cardbuttons">
                    <button
                      className="act small"
                      onClick={() =>
                        runAsync(async () => {
                          await go('Studio')
                          chooseModel(m.id, m.modes[0])
                        })
                      }
                    >
                      Use in Studio
                      <ArrowRight size={14} />
                    </button>
                    {!active && (
                      <IconButton
                        label={'Prepare ' + m.name}
                        disabled={busy}
                        onClick={() => request(draft(m.modes[0], m.id), 'prepare')}
                      >
                        <Download />
                      </IconButton>
                    )}
                    <IconButton
                      label={'Check compatibility for ' + m.name}
                      disabled={busy}
                      onClick={() => request(draft(m.modes[0], m.id), 'check')}
                    >
                      <MonitorCheck />
                    </IconButton>
                    {bytes > 0 && (
                      <IconButton
                        label={'Remove ' + m.name}
                        disabled={!!s.working}
                        onClick={() => set({ remove: m.id, panel: 'Confirm removal' })}
                      >
                        <Trash2 />
                      </IconButton>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
      </div>
      {filter === 'On device' && !s.cache.some((e) => e.owner) && !s.active && (
        <div className="blank">No identified model files yet. Choose a model to prepare it.</div>
      )}
      <StorageLine />
      <p className="note">
        Size estimates cover standard checkpoints. Shared encoders, alternate quantizations and adapters
        can change download sizes. Preview artwork is illustrative.
      </p>
    </main>
  )
}
const ArrowUpRightIcon = () => <ExternalLink size={12} />
export const experiments = [
  [
    'batch',
    'Batch generation',
    'Queue up to four variations with independent seeds.',
    'All creation modes except Upscale',
    'More compute time and storage.',
  ],
  [
    'benchmark',
    'Generation benchmarks',
    'Show measured inference times and throughput in Engine.',
    'Completed generations',
    'Includes media encoding time. Excludes model preparation.',
  ],
  [
    'shift',
    'Qwen scheduler',
    'Apply a FlowMatch Euler scheduler with shift 1.',
    'Qwen-Image 2.1 Turbo',
    'Changes the denoising trajectory and may reduce detail.',
  ],
  [
    'quant',
    'Qwen Q3_K_M',
    'Use the smaller Q3_K_M GGUF transformer.',
    'Qwen-Image 2.1 Turbo',
    'Requires a separate weight download. Fine details can soften.',
  ],
  [
    'preview',
    'Live latent previews',
    'Decode intermediate images while sampling.',
    'Qwen-Image 2.1 Turbo',
    'Additional VAE passes increase latency and peak memory.',
  ],
  [
    'cache',
    'First-block caching',
    'Reuse similar transformer steps at a 0.05 threshold.',
    'Wan 2.1',
    'May speed up clips at the cost of temporal detail.',
  ],
  [
    'lora',
    'CausVid LoRA',
    'Use the Kijai WanVideo adapter with four steps at guidance 1.',
    'Wan 2.1 · Non-commercial adapter',
    'Downloads extra weights and changes motion quality.',
  ],
] as const
export function Labs() {
  const labs = store((s) => s.prefs.labs)
  return (
    <main className="page labs">
      <Heading area="Labs" sub="Explore what's possible.">
        <button
          className="act"
          onClick={() => {
            prefs({ labs: defaults })
            toast.success('Experiments reset.')
          }}
        >
          <RotateCcw size={16} />
          Reset all
        </button>
      </Heading>
      <div className="experiments">
        {experiments.map(([id, name, desc, need, trade]) => (
          <article key={id}>
            <div className="row">
              <div className="expicon">
                <FlaskConical size={19} />
              </div>
              <button
                className="toggle"
                role="switch"
                aria-label={name}
                aria-checked={labs[id]}
                onClick={() => prefs({ labs: { ...labs, [id]: !labs[id] } })}
              >
                <i />
              </button>
            </div>
            <h2>{name}</h2>
            <p>{desc}</p>
            <small>{need}</small>
            <p>{trade}</p>
            <div className="row">
              {id === 'lora' && (
                <a href="https://huggingface.co/Kijai/WanVideo_comfy" rel="noreferrer" target="_blank">
                  Adapter terms
                </a>
              )}
              <button
                className="subtle"
                disabled={!labs[id]}
                onClick={() => prefs({ labs: { ...labs, [id]: false } })}
              >
                Reset
              </button>
            </div>
          </article>
        ))}
      </div>
    </main>
  )
}
