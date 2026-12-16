import { useEffect, useState, type ReactNode } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  Activity,
  ArrowUpRight,
  Box,
  Check,
  ChevronRight,
  CircleHelp,
  Cpu,
  Download,
  FileArchive,
  FolderOpen,
  Keyboard,
  Layers3,
  PenLine,
  Plus,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Upload,
  X,
} from 'lucide-react'
import {
  model,
  styles,
  gb,
  seed,
  dimensions,
  errorText,
  draft,
  type Asset,
  type Project,
  type Recipe,
} from './domain'
import {
  store,
  set,
  panel,
  go,
  prefs,
  dispose,
  cancel,
  enqueue,
  openProject,
  request,
  newProject,
  refresh,
  current,
  update,
  select,
  trash,
} from './store'
import { db, media, download, restore, fileName } from './db'
import { clearCache } from './cache'
import { Compare } from './Studio'
import { Library, Models, Labs, StorageLine, saveProject, date, experiments, type Props } from './Views'
import { Orb, Lockup, Wordmark, Feedback, Select, IconButton, runAsync } from './ui'
import { HookSidebar } from './rare/hook-sidebar'
import DurationPicker from './rare/duration-picker'
import DeleteButton from './rare/delete-button'
import OrbitList from './rare/orbit-list'
import { toast } from './rare/toast'
export function Sections(props: Props) {
  const page = store((s) => s.page)
  return page === 'Library' ? (
    <Library {...props} />
  ) : page === 'Models' ? (
    <Models {...props} />
  ) : (
    <Labs />
  )
}
function Line({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="line">
      <span>{label}</span>
      <b>{children}</b>
    </div>
  )
}
function Action({
  children,
  onClick,
  disabled = false,
}: {
  children: ReactNode
  onClick: () => void
  disabled?: boolean
}) {
  return (
    <button disabled={disabled} className="actionrow" onClick={onClick}>
      {children}
      <ChevronRight size={15} />
    </button>
  )
}
function Switch({
  label,
  value,
  change,
}: {
  label: string
  value: boolean
  change: (v: boolean) => void
}) {
  return (
    <div className="line">
      <span>{label}</span>
      <button
        className="toggle"
        aria-label={label}
        role="switch"
        aria-checked={value}
        onClick={() => change(!value)}
      >
        <i />
      </button>
    </div>
  )
}
function Memory() {
  const s = store((q) => q.prefs.memory)
  return (
    <>
      <Select
        label="Memory mode"
        options={['Automatic', 'Low memory', 'Performance']}
        value={s}
        onChange={(v) => prefs({ memory: v as Recipe['memory'] })}
      />
      <p className="note">
        {
          {
            Automatic: 'Stages weights in CPU memory and offloads between steps of the pipeline.',
            'Low memory':
              'Offloads components to CPU memory and unloads the pipeline after five seconds idle.',
            Performance:
              'Keeps components on the GPU between calls. Use only when the entire model fits.',
          }[s]
        }{' '}
        Applies to the next job.
      </p>
    </>
  )
}
function Engine({ jobs }: Props) {
  const s = store(),
    last = jobs.find((j) => j.state === 'Completed' && j.asset),
    [checks, C] = useState<Record<string, string>>({}),
    [busy, B] = useState(false)
  async function test() {
    B(true)
    const results: Record<string, string> = {}
    try {
      const adapter = await navigator.gpu?.requestAdapter()
      set({ gpu: !!adapter })
      results['GPU adapter'] =
        adapter?.info?.description ||
        adapter?.info?.architecture ||
        (adapter ? 'Available' : 'Unavailable')
      results['Max buffer'] = adapter ? gb(adapter.limits.maxBufferSize) : 'Unavailable'
      results['IndexedDB'] = db.isOpen() ? 'Available' : 'Closed'
      results['OPFS'] = await navigator.storage
        .getDirectory()
        .then(() => 'Available')
        .catch(() => 'Unavailable')
      results['H.264 encoding'] =
        typeof VideoEncoder !== 'undefined' &&
        (
          await VideoEncoder.isConfigSupported({
            codec: 'avc1.42001f',
            width: 416,
            height: 256,
            framerate: 16,
            bitrate: 3500000,
          })
        ).supported
          ? 'Available'
          : 'Unavailable'
      results['Web Audio'] = typeof AudioContext === 'function' ? 'Available' : 'Unavailable'
      results['Hugging Face'] = await fetch(
        'https://huggingface.co/' + model('bonsai').repo + '/resolve/main/model_index.json',
        { signal: AbortSignal.timeout(10000) },
      )
        .then((r) => (r.ok ? 'Reachable' : 'HTTP ' + r.status))
        .catch(() => 'Offline or blocked')
      const w = new Worker(new URL('./check.worker.ts', import.meta.url), { type: 'module' })
      Object.assign(
        results,
        await new Promise<Record<string, string>>((ok) => {
          const t = setTimeout(() => ok({ 'Worker test': 'Timed out' }), 12000)
          w.onmessage = (e) => {
            clearTimeout(t)
            ok(e.data)
          }
          w.onerror = () => {
            clearTimeout(t)
            ok({ 'Worker test': 'Unavailable' })
          }
          w.postMessage('check')
        }),
      )
      w.terminate()
    } catch (e) {
      results['Diagnostic'] = errorText(e)
    } finally {
      C(results)
      B(false)
    }
  }
  return (
    <>
      <div className="enginehero">
        <Orb size={44} />
        <h3>Powered by your own machine.</h3>
      </div>
      <Line label="WebGPU">
        {s.gpu === undefined ? (
          'Checking'
        ) : s.gpu ? (
          <span className="success">Available</span>
        ) : (
          'Unavailable'
        )}
      </Line>
      <Line label="Active model">{s.active ? model(s.active).name : 'None loaded'}</Line>
      <Line label="Execution">
        {s.working ? 'Local worker' : s.active ? 'Local GPU · idle' : 'Idle'}
      </Line>
      <Line label="Models with cached data">
        {new Set(s.cache.map((c) => c.owner).filter(Boolean)).size}
      </Line>
      <Line label="Current job">{s.working ? <Feedback /> : 'None'}</Line>
      <Memory />
      {last && (
        <>
          <h3 className="grouphead">Last generation</h3>
          <Line label={model(last.r.model).name}>{last.elapsed?.toFixed(1)} s</Line>
          <Line label="Output">{last.details}</Line>
        </>
      )}
      {s.prefs.labs.benchmark && (
        <>
          <h3 className="grouphead">Recent measurements</h3>
          {jobs
            .filter((j) => j.asset && j.elapsed)
            .slice(0, 8)
            .map((j) => (
              <Line key={j.id} label={model(j.r.model).name + ' · ' + j.r.steps + ' steps'}>
                {j.elapsed!.toFixed(1)} s · {(j.r.steps / j.elapsed!).toFixed(2)} steps/s
              </Line>
            ))}
          <p className="note">
            Wall time includes decoding and media encoding. It excludes model preparation.
          </p>
        </>
      )}
      {Object.entries(checks).map(([k, v]) => (
        <Line key={k} label={k}>
          {v}
        </Line>
      ))}
      {!s.gpu && (
        <p className="note">
          Try an updated Chrome or Edge browser with hardware acceleration enabled. Examples, Library and
          project exports remain available.
        </p>
      )}
      <div className="btnrow">
        <button className="act" onClick={test} disabled={busy}>
          <Activity size={16} />
          {busy ? 'Testing…' : 'Run diagnostics'}
        </button>
        <button className="act" onClick={() => panel('Settings')}>
          Manage storage
        </button>
      </div>
      {Object.keys(checks).length > 0 && (
        <button
          className="subtle"
          onClick={() =>
            download(
              new Blob(
                [
                  JSON.stringify(
                    {
                      application: 'Uncloud Studio',
                      version: '1.0.0',
                      diffusers: '0.0.1-preview.2',
                      testedAt: new Date().toISOString(),
                      browser: navigator.userAgent,
                      checks,
                    },
                    null,
                    2,
                  ),
                ],
                { type: 'application/json' },
              ),
              'uncloud-diagnostics.json',
            )
          }
        >
          <Download size={15} />
          Export device report
        </button>
      )}
      {s.active && (
        <button className="subtle" disabled={!!s.working} onClick={() => dispose()}>
          Unload from memory
        </button>
      )}
    </>
  )
}
function SettingsPanel() {
  const s = store(),
    [persistent, p] = useState(false)
  useEffect(() => {
    navigator.storage?.persisted?.().then(p)
    void refresh()
  }, [])
  return (
    <>
      <h3 className="grouphead">Appearance</h3>
      <Switch label="Reduce motion" value={s.prefs.reduce} change={(reduce) => prefs({ reduce })} />
      <Switch label="Compact library" value={s.prefs.density} change={(density) => prefs({ density })} />
      <h3 className="grouphead">Generation</h3>
      <Memory />
      <h3 className="grouphead">Privacy & storage</h3>
      <p className="note">
        Your prompts and creations stay on your device. Files live in this browser profile and can be
        lost if site data is cleared or evicted. Make regular project backups.
      </p>
      <StorageLine />
      <div className="btnrow">
        <button
          className="act small"
          disabled={persistent}
          onClick={() =>
            runAsync(async () => {
              const v = await navigator.storage.persist()
              p(v)
              toast(v ? 'Persistence granted.' : 'Browser did not grant persistence. Keep backups.')
            })
          }
        >
          {persistent ? 'Persistent storage granted' : 'Request persistent storage'}
        </button>
        <button
          className="act small danger"
          disabled={!s.cache.length || !!s.working}
          onClick={() => set({ remove: 'all', panel: 'Confirm removal' })}
        >
          Clear model cache
        </button>
      </div>
      <Action onClick={() => go('Models')}>
        <Box />
        Manage individual models
      </Action>
      <Action onClick={() => panel('Restore')}>
        <FileArchive />
        Restore a backup
      </Action>
      <Action onClick={() => panel('Shortcuts')}>
        <Keyboard />
        Keyboard shortcuts
      </Action>
      <Action onClick={() => panel('About & credits')}>
        <CircleHelp />
        About &amp; credits
      </Action>
      <Action onClick={() => go('Home')}>
        <ArrowUpRight />
        Show introduction
      </Action>
    </>
  )
}
function About() {
  return (
    <>
      <Lockup about />
      <h3 className="grouphead">Your creativity. Your hardware.</h3>
      <p>A private creative studio that lives in your browser.</p>
      <p className="note">
        Uncloud Studio runs inference locally. Open models need no inference API key, subscription or
        per-generation fee. Preparing a model contacts Hugging Face and downloads its files. Some models
        require access approval and a read token.
      </p>
      <h3 className="grouphead">Credits</h3>
      <p>
        Interface components adapted from{' '}
        <a href="https://rareui.com" target="_blank" rel="noreferrer">
          Rare UI
        </a>{' '}
        by Swami Malode © 2026.{' '}
        <a href="/Rare-UI-LICENSE.txt" target="_blank" rel="noreferrer">
          License and attribution
        </a>
      </p>
      <p>
        Local inference by{' '}
        <a href="https://huggingface.co/blog/diffusersjs" target="_blank" rel="noreferrer">
          Hugging Face Diffusers.js
        </a>{' '}
        0.0.1-preview.2 and Kernels 0.0.1-preview.5.
      </p>
      <p className="note">
        Type set in Cal Sans, Inter and Geist Mono. Icons by Lucide.{' '}
        <a href="/notices.txt" target="_blank" rel="noreferrer">
          Third-party notices
        </a>
      </p>
      <p className="note">
        Night Crossing is an example with original AI-assisted stills, a rendered ferry animation and an
        original instrumental score. Its editable recipes are creative starting points. Results will vary
        by model and hardware.
      </p>
    </>
  )
}
function DownloadPanel() {
  const s = store(),
    p = s.pending!,
    r = p.r,
    m = model(r.model),
    [token, T] = useState(''),
    [avail, A] = useState<number>()
  const bytes = s.cache.filter((c) => c.owner === m.id).reduce((v, c) => v + c.bytes, 0)
  useEffect(() => {
    navigator.storage?.estimate().then((q) => {
      if (q.quota) A(q.quota - (q.usage || 0))
    })
  }, [])
  const gated = m.id === 'ideo',
    action = p.action === 'prepare' ? 'Prepare model' : p.count > 1 ? 'Generate ' + p.count : 'Generate'
  return (
    <>
      <h3>Download once. Create locally.</h3>
      <p className="note">
        Uncloud Engine will check this device, reuse compatible local files and fetch any missing weights
        from Hugging Face. Keep this tab open while the job runs.
      </p>
      <Line label="Model">{m.name}</Line>
      <Line label="Standard download">About {m.size} GB</Line>
      <Line label="Identified local weights">{gb(bytes)}</Line>
      <Line label="Available browser quota">{avail === undefined ? 'Unknown' : gb(avail)}</Line>
      <Line label="License">
        <a href={'https://huggingface.co/' + m.repo} target="_blank" rel="noreferrer">
          {m.license} ↗
        </a>
      </Line>
      {(r.quant || r.lora) && (
        <p className="warning">
          {r.lora
            ? 'CausVid requires an additional non-commercial adapter download.'
            : 'Q3_K_M needs a separate GGUF download.'}{' '}
          The actual size may differ.{' '}
          {r.lora && (
            <a href="https://huggingface.co/Kijai/WanVideo_comfy" target="_blank" rel="noreferrer">
              Review adapter
            </a>
          )}
        </p>
      )}
      {avail !== undefined && avail + bytes < m.size * 1e9 && (
        <p className="warning">
          This checkpoint may exceed the remaining browser quota. Remove unused model files in Settings
          before loading.
        </p>
      )}
      <p className="note">
        Check free disk space first. Browser quota and GPU memory are different limits. No prompt or
        creative file is sent for inference.
      </p>
      {gated && (
        <>
          <p className="note">
            Request access on the model page first. Your read token goes only to Hugging Face for this
            job. It is excluded from storage and backups.
          </p>
          <label className="field vertical">
            Hugging Face read token
            <input
              autoComplete="off"
              type="password"
              value={token}
              onChange={(e) => T(e.target.value)}
            />
          </label>
        </>
      )}
      {s.gpu === false && <p className="error">WebGPU unavailable. Run diagnostics in Engine.</p>}
      <div className="btnrow end">
        <button className="act" onClick={() => panel(null)}>
          Cancel
        </button>
        <button
          className="act primary"
          disabled={s.gpu === false || (gated && !token.trim())}
          onClick={() => runAsync(() => enqueue(p, token.trim() || undefined))}
        >
          <Download size={16} />
          {action} &amp; load files
        </button>
      </div>
    </>
  )
}
function Queue({ jobs }: Props) {
  const s = store(),
    [showAll, show] = useState(false)
  const tests = jobs.filter((j) => j.state === 'Completed' && j.action === 'check')
  const visible = showAll ? jobs : jobs.filter((j) => !tests.includes(j))
  return !jobs.length ? (
    <div className="empty">
      <Layers3 size={26} />
      <h2>Your queue is empty.</h2>
      <p>Jobs run one at a time on this device.</p>
      <button className="act" onClick={() => go('Studio')}>
        Open Studio
      </button>
    </div>
  ) : (
    <>
      <p className="note">One job runs at a time. Closing this tab interrupts unfinished work.</p>
      {tests.length > 0 && (
        <button className="subtle" onClick={() => show(!showAll)}>
          {showAll ? 'Hide' : 'Show'} {tests.length} completed device{' '}
          {tests.length === 1 ? 'check' : 'checks'}
        </button>
      )}
      {visible.map((j) => (
        <article className="job" key={j.id}>
          <div className="between">
            <b>{model(j.r.model).name}</b>
            <span
              className={j.state === 'Failed' ? 'error' : j.state === 'Completed' ? 'success' : 'dim'}
            >
              {j.state}
            </span>
          </div>
          <p>
            {j.action === 'create'
              ? j.r.prompt
              : j.action === 'check'
                ? 'Compatibility check'
                : 'Prepare local model'}
          </p>
          {s.working?.id === j.id && (
            <div className="progressline" role="status">
              {s.status?.text}
              {s.status?.fraction != null && <progress value={s.status.fraction} max={1} />}
            </div>
          )}
          {j.reason && <p className="error">{j.reason}</p>}
          <small>
            {j.details || date(j.at)}
            {j.elapsed ? ' · ' + j.elapsed.toFixed(1) + ' s' : ''}
          </small>
          <div className="btnrow">
            {['Working', 'Waiting'].includes(j.state) ? (
              <button className="act small" onClick={() => cancel(j)}>
                Cancel
              </button>
            ) : (
              <>
                {j.asset && (
                  <button className="act small" onClick={() => openProject(j.pid, j.asset)}>
                    View in Studio
                  </button>
                )}
                <button className="act small" onClick={() => request(j.r, j.action, 1, j.pid, true)}>
                  <RefreshCw size={14} />
                  {j.state === 'Completed' ? 'Run again' : 'Retry'}
                </button>
              </>
            )}
          </div>
        </article>
      ))}
    </>
  )
}
function Inspector() {
  const s = store(),
    r = current(),
    m = model(r.model),
    d = dimensions(r),
    [tab, T] = useState(0)
  const movie = r.mode === 'Video',
    music = r.mode === 'Music',
    up = r.mode === 'Upscale'
  const amount = (label: string, field: 'steps' | 'creativity' | 'bpm', min: number, max: number) => (
    <label className="field vertical">
      <span>
        {label} <b className="mono">{r[field]}</b>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={r[field]}
        onChange={(e) => update({ [field]: +e.target.value })}
      />
    </label>
  )
  return (
    <>
      <div className="inspector">
        <HookSidebar items={['Recipe', 'Engine', 'Labs']} value={tab} onChange={T} color="#ff895c" />
        <div className="stack">
          {tab === 0 ? (
            <>
              <h3>{m.name}</h3>
              {(r.mode === 'Image' || r.mode === 'Edit') && (
                <>
                  <Select
                    label="Style preset"
                    options={Object.keys(styles)}
                    value={r.style || 'Original'}
                    onChange={(v) => update({ style: v as Recipe['style'] })}
                  />
                  {styles[r.style] && <p className="note">{styles[r.style]}</p>}
                </>
              )}
              {!music && !up && (
                <>
                  <Select
                    label="Aspect ratio"
                    value={r.ratio}
                    options={movie ? ['16:9', '9:16'] : ['16:9', '1:1', '9:16', '4:3', '3:4']}
                    onChange={(v) => update({ ratio: v as Recipe['ratio'] })}
                  />
                  <Select
                    label="Quality"
                    value={r.quality}
                    options={['Draft', 'Full']}
                    onChange={(v) => update({ quality: v as Recipe['quality'] })}
                  />
                  <Line label="Resolution">
                    {d.width} × {d.height}
                  </Line>
                </>
              )}
              {!up && (
                <>
                  <label className="field vertical">
                    <span>Seed</span>
                    <div className="row">
                      <input
                        aria-label="Seed"
                        type="number"
                        min="-1"
                        max="4294967295"
                        value={r.seed === -1 ? '' : r.seed}
                        placeholder="Random"
                        onChange={(e) =>
                          update({
                            seed:
                              e.target.value === ''
                                ? -1
                                : Math.max(-1, Math.min(4294967295, Math.floor(+e.target.value))),
                          })
                        }
                      />
                      <IconButton label="New seed" onClick={() => update({ seed: seed() })}>
                        <Shuffle />
                      </IconButton>
                    </div>
                  </label>
                  {movie && s.prefs.labs.lora ? (
                    <Line label="CausVid">4 steps</Line>
                  ) : r.model === 'qwen' ? (
                    <Line label="Turbo schedule">8 steps</Line>
                  ) : (
                    amount(
                      'Inference steps',
                      'steps',
                      r.model === 'flux' ? 4 : 1,
                      movie ? 60 : r.model === 'flux' ? 16 : 24,
                    )
                  )}
                </>
              )}
              {up && (
                <>
                  <Select
                    label="Enlargement"
                    options={['1×', '2×', '4×']}
                    value={r.scale + '×'}
                    onChange={(v) => update({ scale: parseInt(v) as 1 | 2 | 4 })}
                  />
                  {amount('Creativity', 'creativity', 0, 8)}
                  <p className="note">
                    Use 1× to preserve the original size. Lower creativity preserves lettering and
                    textures.
                  </p>
                </>
              )}
              {(movie || music) && (
                <>
                  <b>Duration · {r.duration} s</b>
                  <DurationPicker
                    value={{ hours: Math.floor(r.duration / 60), minutes: r.duration % 60 }}
                    hoursLabel="min"
                    minutesLabel="sec"
                    maxHours={movie ? 0 : 2}
                    maxMinutes={movie ? 5 : 59}
                    onConfirm={(v) =>
                      update({
                        duration: Math.min(
                          movie ? 5 : 120,
                          Math.max(1, Math.floor(v.hours * 60 + v.minutes)),
                        ),
                      })
                    }
                  />
                  <p className="note">
                    Use the pencil to edit, then confirm the duration.{' '}
                    {movie ? 'Up to 5 seconds at 16 fps.' : 'Up to two minutes.'}
                  </p>
                </>
              )}
              {movie && (
                <label className="field vertical">
                  <span>Negative prompt</span>
                  <textarea
                    value={r.negative}
                    onChange={(e) => update({ negative: e.target.value })}
                    maxLength={8000}
                    placeholder="What should the clip avoid?"
                  />
                </label>
              )}
              {music && (
                <>
                  {amount('Tempo · BPM', 'bpm', 40, 200)}
                  <Select
                    label="Key"
                    options={['C', 'D', 'E', 'F', 'G', 'A', 'B'].flatMap((k) => [
                      k + ' major',
                      k + ' minor',
                    ])}
                    value={r.key}
                    onChange={(key) => update({ key })}
                  />
                  <label className="field vertical">
                    <span>Lyrics</span>
                    <textarea
                      value={r.lyrics}
                      onChange={(e) => update({ lyrics: e.target.value })}
                      maxLength={8000}
                      placeholder="Leave blank for instrumental"
                    />
                  </label>
                </>
              )}
              <button
                className="subtle"
                onClick={() => update({ ...draft(r.mode, r.model), refs: r.refs, prompt: r.prompt })}
              >
                <RotateCcw size={14} />
                Reset controls
              </button>
            </>
          ) : tab === 1 ? (
            <>
              <Memory />
              <Action onClick={() => panel('Engine')}>
                <Cpu />
                Diagnostics
              </Action>
            </>
          ) : (
            <>
              <p className="note">Enabled experiments apply to the next compatible job.</p>
              {experiments.map(([k, t]) => (
                <Switch
                  key={k}
                  label={t}
                  value={s.prefs.labs[k]}
                  change={(on) => prefs({ labs: { ...s.prefs.labs, [k]: on } })}
                />
              ))}
              <button className="act" onClick={() => go('Labs')}>
                Review tradeoffs
              </button>
            </>
          )}
        </div>
      </div>
      <div className="btnrow end">
        <button className="act primary" onClick={() => panel(null)}>
          Done
        </button>
      </div>
    </>
  )
}
function Versions({ assets }: Props) {
  const s = store(),
    list = assets.filter((a) => a.pid === s.pid && !a.ref && !a.removed),
    [idx, I] = useState(
      Math.max(
        0,
        list.findIndex((a) => a.id === s.selected),
      ),
    )
  const a = list[idx]
  if (!a) return <p>No versions yet.</p>
  return (
    <>
      <img className="versionpreview" src={a.thumb} alt={a.name} />
      <OrbitList
        aria-label="Project versions"
        items={list.map((v) => ({ id: v.id, label: v.name.slice(0, 27), meta: v.kind }))}
        autoPlay={false}
        value={idx}
        onValueChange={I}
        accent="#ff895c"
        style={{ height: 228, fontSize: 15 }}
        itemHeight={42}
      />
      <div className="btnrow end">
        <button className="act" onClick={() => set({ target: a, panel: 'Recipe' })}>
          Details
        </button>
        <button
          className="act primary"
          onClick={() => {
            select(a, true)
            panel(null)
          }}
        >
          Use version
        </button>
      </div>
    </>
  )
}
function RecipePanel({ a }: { a: Asset }) {
  const r = a.recipe
  return (
    <>
      <img className="versionpreview" src={a.thumb} alt={a.name} />
      <h3>{a.name}</h3>
      <p>{r.prompt}</p>
      {a.example && (
        <p className="warning">Sample project · This is an editable starting recipe for the example.</p>
      )}
      <Line label="Model">{model(r.model).name}</Line>
      <Line label="Output">{a.details}</Line>
      {r.mode !== 'Upscale' && <Line label="Seed">{r.seed}</Line>}
      <Line label="Created">{date(a.at)}</Line>
      {r.lyrics && <p>{r.lyrics}</p>}
      <details>
        <summary>Full generation recipe</summary>
        <pre>{JSON.stringify(r, null, 2)}</pre>
      </details>
      <div className="btnrow">
        {a.removed ? (
          <button
            className="act"
            onClick={() =>
              runAsync(async () => {
                await db.assets.update(a.id, { removed: undefined })
                panel(null)
                toast.success('Restored locally.')
              })
            }
          >
            Restore creation
          </button>
        ) : (
          <button className="act primary" onClick={() => openProject(a.pid, a.id)}>
            Open in Studio
          </button>
        )}
        <button
          className="act"
          onClick={() => runAsync(async () => download(await media(a), fileName(a)))}
        >
          <Download size={16} />
          Download
        </button>
        {!a.removed && (
          <DeleteButton
            onConfirm={() => {
              void trash(a)
              panel(null)
            }}
          />
        )}
      </div>
    </>
  )
}
function ProjectList({ projects }: Props) {
  const s = store(),
    p = projects.find((p) => p.id === s.pid)
  return (
    <>
      <div className="btnrow">
        <button className="act primary" onClick={() => panel('New project')}>
          <Plus size={15} />
          New project
        </button>
        <button className="act" onClick={() => panel('Restore')}>
          <Upload size={15} />
          Restore
        </button>
      </div>
      {p && (
        <>
          <Action onClick={() => panel('Rename')}>
            <PenLine />
            Rename current project
          </Action>
          <Action onClick={() => saveProject(p)}>
            <FileArchive />
            Back up {p.name}
          </Action>
        </>
      )}
      <h3 className="grouphead">Pick up where you left off.</h3>
      {projects.map((p) => (
        <Action key={p.id} onClick={() => openProject(p.id)}>
          {p.id === s.pid ? <Check /> : <FolderOpen />}
          {p.name}
        </Action>
      ))}
    </>
  )
}
function NamePanel({ p }: { p?: Project }) {
  const [name, N] = useState(p?.name || '')
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault()
        runAsync(async () => {
          if (!name.trim()) return
          if (p) {
            await db.projects.update(p.id, { name: name.trim() })
            panel(null)
          } else await newProject(name)
          toast.success('Saved locally.')
        })
      }}
    >
      <label className="field vertical">
        Project name
        <input
          value={name}
          onChange={(e) => N(e.target.value)}
          required
          maxLength={90}
          placeholder="Untitled project"
          autoFocus
        />
      </label>
      <button className="act primary" disabled={!name.trim()}>
        {p ? 'Save changes' : 'Create project'}
      </button>
    </form>
  )
}
function ImportPanel() {
  const [busy, B] = useState(false),
    [err, E] = useState('')
  return (
    <>
      <p>
        Restore a .uncloud.zip backup as a separate project. Files and checksums are verified in this
        browser.
      </p>
      <label className="filebox">
        <Upload />
        <span>{busy ? 'Checking backup…' : 'Choose a project backup'}</span>
        <input
          aria-label="Project backup"
          className="sr-only"
          type="file"
          accept=".zip"
          disabled={busy}
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (!f) return
            B(true)
            E('')
            e.target.value = ''
            try {
              const p = await restore(f)
              await openProject(p.id)
              toast.success('Project restored.')
            } catch (e) {
              E(errorText(e))
            } finally {
              B(false)
            }
          }}
        />
      </label>
      {err && <p className="error">{err}</p>}
    </>
  )
}
function Remove() {
  const s = store(),
    id = s.remove!
  return (
    <>
      <p>
        {id === 'all'
          ? 'Clear cached weights for every model?'
          : 'Remove directly identified ' + model(id).name + ' weights?'}
      </p>
      <p className="note">
        The current pipeline will unload. Projects, references and creations are kept.{' '}
        {id !== 'all' ? 'Shared files remain in the model cache. ' : ''}Missing weights will need to be
        downloaded again.
      </p>
      <div className="btnrow end">
        <button className="act" onClick={() => panel(null)}>
          Cancel
        </button>
        <button
          className="act danger"
          disabled={!!s.working}
          onClick={() =>
            runAsync(async () => {
              dispose(true)
              await clearCache(id)
              await refresh()
              panel(null)
              toast.success('Model cache updated.')
            })
          }
        >
          Remove weights
        </button>
      </div>
    </>
  )
}
export function Panels(props: Props) {
  const s = store(),
    a = props.assets.find((v) => v.id === s.target?.id),
    b = props.assets.find((v) => v.id === s.compare)
  const name = s.panel
  if (!name) return null
  const body = () => {
    switch (name) {
      case 'Settings':
        return <SettingsPanel />
      case 'Engine':
        return <Engine {...props} />
      case 'Queue':
        return <Queue {...props} />
      case 'New project':
      case 'Rename':
        return (
          <NamePanel p={name === 'Rename' ? props.projects.find((p) => p.id === s.pid) : undefined} />
        )
      case 'Restore':
        return <ImportPanel />
      case 'Project':
        return <ProjectList {...props} />
      case 'Download':
        return <DownloadPanel />
      case 'Versions':
        return <Versions {...props} />
      case 'Inspector':
        return <Inspector />
      case 'About & credits':
        return <About />
      case 'Recipe':
        return a && <RecipePanel a={a} />
      case 'Compare':
        return (
          a &&
          b && (
            <div className="comparepad">
              <Compare first={a} second={b} />
            </div>
          )
        )
      case 'Confirm removal':
        return <Remove />
      case 'Shortcuts':
        return (
          <>
            {[
              ['Focus the composer', '/'],
              ['Generate', '⌘ or Ctrl + Enter'],
              ['Focus mode', 'F'],
              ['Project switcher', '⌘ or Ctrl + K'],
              ['Keyboard shortcuts', '?'],
              ['Close a panel or exit focus', 'Esc'],
            ].map(([label, k]) => (
              <Line key={k} label={label}>
                <kbd>{k}</kbd>
              </Line>
            ))}
          </>
        )
    }
  }
  const drawer = ['Engine', 'Settings', 'Queue', 'Inspector'].includes(name)
  return (
    <Dialog.Root
      open
      onOpenChange={(o) => {
        if (!o) panel(null)
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="veil" />
        <Dialog.Content
          key={name}
          className={
            'dialog ' +
            (drawer ? 'drawer ' : '') +
            (name === 'Compare' ? 'wide' : '') +
            (name === 'Inspector' ? ' inspector-drawer' : '')
          }
          aria-describedby={undefined}
        >
          <div className="dialoghead">
            <Dialog.Title>
              {['Engine', 'Settings'].includes(name) && <Wordmark />}
              {(
                {
                  Download: 'Prepare model',
                  Inspector: 'Advanced controls',
                  Project: 'Projects',
                  Versions: 'Version history',
                  Restore: 'Restore project',
                  Recipe: 'Creation details',
                  Rename: 'Rename project',
                } as Record<string, string>
              )[name] || name}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button className="iconbtn" aria-label="Close">
                <X />
              </button>
            </Dialog.Close>
          </div>
          <div className="dialogbody">{body()}</div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
