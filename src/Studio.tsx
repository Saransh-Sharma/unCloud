import { useEffect, useRef, useState } from 'react'
import {
  ArrowUp,
  AudioLines,
  Check,
  ChevronsLeftRight,
  Columns2,
  Download,
  Film,
  Heart,
  History,
  Image as ImageIcon,
  ImagePlus,
  Maximize2,
  Minimize2,
  PencilLine,
  Plus,
  RectangleHorizontal,
  Scaling,
  Shuffle,
  SlidersHorizontal,
  SplitSquareHorizontal,
  X,
  ScrollText,
  ArrowUpRight,
  Clock3,
} from 'lucide-react'
import { GooeyNav } from './rare/gooey-nav'
import PromptBox from './rare/prompt-box'
import ModelPicker from './rare/model-picker'
import GridReveal from './rare/grid-reveal'
import VoiceNote from './rare/voice-note'
import { toast } from './rare/toast'
import {
  store,
  set,
  get,
  panel,
  update,
  chooseModel,
  switchMode,
  current,
  select,
  request,
  favorite,
  openProject,
  warn,
} from './store'
import { addAsset, media, download, fileName, useURL, waveform } from './db'
import {
  models,
  model,
  draft,
  modes,
  kindOf,
  sample,
  dimensions,
  type Recipe,
  type Mode,
  type Asset,
  type Project,
  type ModelID,
} from './domain'
import { Feedback, Orb, icon, IconButton, useCompact, runAsync } from './ui'

export function Sound({ url, a }: { url: string; a: Asset }) {
  const [peaks, p] = useState<number[]>([]),
    [failed, f] = useState(false),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let live = true
    media(a)
      .then((b) => waveform(b, Math.max(18, Math.min(65, Math.floor((window.innerWidth - 280) / 7)))))
      .then((v) => {
        if (live) p(v)
      })
      .catch(() => f(true))
    const timer = setInterval(() => {
      const el = ref.current?.querySelector('audio')
      if (el && get().playing)
        set({ audio: peaks[Math.floor((el.currentTime / el.duration) * peaks.length)] || 0 })
    }, 85)
    return () => {
      live = false
      clearInterval(timer)
      set({ playing: false, audio: 0 })
    }
  }, [a.id, peaks.length > 0])
  return (
    <div
      className="musicstage"
      ref={ref}
      style={{
        backgroundImage: a.example ? 'linear-gradient(#05050529,#09060480),url(/score.webp)' : undefined,
      }}
    >
      <Orb size={54} />
      <h2>{a.name}</h2>
      <span className="mono">{a.details}</span>
      {failed ? (
        <audio controls src={url} />
      ) : peaks.length ? (
        <VoiceNote
          src={url}
          waveform={peaks}
          size="lg"
          accent="#ff895c"
          className="voice"
          onPlayingChange={(playing) => set({ playing })}
          seekable
        />
      ) : (
        <p>Reading waveform…</p>
      )}
    </div>
  )
}
export function Compare({ first, second }: { first: Asset; second: Asset }) {
  const u = useURL(first),
    v = useURL(second),
    [split, s] = useState(50),
    [side, b] = useState(false)
  return (
    <div className={'comparison ' + (side ? 'side' : '')}>
      <img src={u || undefined} alt={first.name} />
      <img
        src={v || undefined}
        alt={second.name}
        style={side ? {} : { clipPath: 'inset(0 0 0 ' + split + '%)' }}
      />
      {!side && (
        <>
          <div className="handle" style={{ left: split + '%' }}>
            <ChevronsLeftRight />
          </div>
          <input
            aria-label="Comparison split"
            type="range"
            value={split}
            onChange={(e) => s(+e.target.value)}
          />
        </>
      )}
      <label className="version-left">{first.name}</label>
      <label className="version-right">{second.name}</label>
      <button className="act small switchview" onClick={() => b(!side)}>
        <Columns2 size={15} />
        {side ? 'Slider' : 'Side by side'}
      </button>
    </div>
  )
}
function attach(a: Asset, mode: 'Edit' | 'Upscale') {
  switchMode(mode)
  update({ refs: [a.id] })
  set({ selected: a.id })
  setTimeout(() => document.querySelector('textarea')?.focus(), 40)
}
export async function importFiles(files: File[], mode: Mode) {
  const target = mode === 'Upscale' ? 'Upscale' : 'Edit',
    pid = get().pid
  const ids = target === 'Edit' ? [...(get().drafts.Edit?.refs || [])] : []
  if (!files.length) return
  for (const file of files) {
    if (!['image/png', 'image/webp', 'image/jpeg'].includes(file.type) || file.size > 40000000)
      throw Error('Use a PNG, JPEG or WebP under 40 MB.')
    if (ids.length >= (target === 'Edit' ? 5 : 1))
      throw Error('Remove a reference before adding another.')
    const b = await createImageBitmap(file)
    b.close()
    const a = await addAsset(file, pid, draft(target), 'Source image', undefined, true)
    ids.push(a.id)
  }
  if (get().pid === pid) {
    switchMode(target)
    update({ refs: ids })
    set({ selected: ids[0] })
    toast.success('Reference saved locally.')
  }
}
function Composer({ r, assets }: { r: Recipe; assets: Asset[] }) {
  const input = useRef<HTMLInputElement>(null),
    compact = useCompact(),
    isRef = ['Edit', 'Upscale'].includes(r.mode)
  const [count, batch] = useState(1),
    prefs = store((s) => s.prefs),
    cache = store((s) => s.cache)
  const choices = models.filter((m) => m.modes.includes(r.mode))
  const dims = dimensions(r)
  const ratioOptions = r.mode === 'Video' ? ['16:9', '9:16'] : ['16:9', '1:1', '9:16', '4:3', '3:4']
  const submit = () => request(r, 'create', prefs.labs.batch && r.mode !== 'Upscale' ? count : 1)
  const tools = (
    <>
      {['Image', 'Edit', 'Upscale'].includes(r.mode) && (
        <IconButton
          label={r.mode === 'Image' ? 'Edit a reference image' : 'Add reference'}
          className="uploadbtn"
          onClick={() => input.current?.click()}
        >
          <Plus size={18} />
        </IconButton>
      )}
      <ModelPicker
        value={r.model}
        searchable={choices.length > 3}
        onChange={(v) => chooseModel(v as ModelID, r.mode)}
        models={choices.map((m) => ({
          id: m.id,
          name: m.name,
          icon: <span className="modeldot" style={{ backgroundPosition: artPosition(m.id) }} />,
          description: m.size + ' GB · ' + m.license,
          provider: cache.some((c) => c.owner === m.id) ? 'On device' : 'Hugging Face',
        }))}
      />
      {r.style && r.style !== 'Original' && (
        <button className="chip presetchip" onClick={() => panel('Inspector')}>
          {r.style}
        </button>
      )}
      {r.mode === 'Upscale' ? (
        <label className="chip">
          {r.scale}×
          <select
            aria-label="Scale"
            value={r.scale}
            onChange={(e) => update({ scale: +e.target.value as 1 | 2 | 4 })}
          >
            {[1, 2, 4].map((n) => (
              <option key={n} value={n}>
                {n}×
              </option>
            ))}
          </select>
        </label>
      ) : r.mode === 'Music' ? (
        <button className="chip" onClick={() => panel('Inspector')}>
          <Clock3 />
          {r.duration}s
        </button>
      ) : (
        <>
          <label className="chip" title={dims.width + ' × ' + dims.height}>
            <RectangleHorizontal />
            {r.ratio}
            <select
              aria-label="Aspect ratio"
              value={r.ratio}
              onChange={(e) => update({ ratio: e.target.value as Recipe['ratio'] })}
            >
              {ratioOptions.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <button
            className="chip quality"
            aria-label={r.quality + ' quality'}
            onClick={() => update({ quality: r.quality === 'Full' ? 'Draft' : 'Full' })}
            title={'Resolution · ' + dims.width + ' × ' + dims.height}
          >
            {r.quality}
          </button>
        </>
      )}
      {prefs.labs.batch && r.mode !== 'Upscale' && (
        <label className="chip">
          ×{count}
          <select aria-label="Batch size" value={count} onChange={(e) => batch(+e.target.value)}>
            {[1, 2, 3, 4].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
      )}
      <IconButton label="Advanced controls" onClick={() => panel('Inspector')}>
        <SlidersHorizontal size={17} />
      </IconButton>
    </>
  )
  return (
    <div className="composer">
      <input
        ref={input}
        hidden
        aria-label="Upload reference"
        type="file"
        multiple={r.mode !== 'Upscale'}
        accept="image/png,image/jpeg,image/webp"
        onChange={(e) => {
          runAsync(() => importFiles(Array.from(input.current?.files || []), r.mode))
          e.target.value = ''
        }}
      />
      {isRef && (
        <div className="refs">
          {r.refs.map((id, i) => (
            <button
              key={id}
              className="ref"
              title="Remove reference"
              onClick={() => update({ refs: r.refs.filter((v) => v !== id) })}
            >
              <img src={assets.find((a) => a.id === id)?.thumb} alt="" />
              Picture {i + 1}
              <X size={13} />
            </button>
          ))}
          {!r.refs.length && (
            <button className="chip" onClick={() => input.current?.click()}>
              <ImagePlus />
              Add a reference
            </button>
          )}
        </div>
      )}
      <PromptBox
        key={r.mode}
        className="unc-prompt"
        inputProps={{
          maxLength: 12000,
          readOnly: r.mode === 'Upscale',
          'aria-label': r.mode + ' prompt',
        }}
        value={r.prompt}
        onValueChange={(prompt) => update({ prompt })}
        onSubmit={submit}
        actions={tools}
        hint={
          <>
            {!compact && (r.mode === 'Upscale' ? 'Enhance' : 'Generate')}
            <ArrowUp size={17} />
            <span className="sr-only">{compact ? 'Generate' : ''}</span>
          </>
        }
        efforts={[{ id: 'create', label: 'Generate', color: '#FF6936' }]}
        placeholder={
          {
            Image: 'What will you imagine today?',
            Edit: 'Describe what to change in Picture 1…',
            Upscale: 'Enhance the original image',
            Video: 'Describe a scene, movement and camera angle…',
            Music: 'Describe a genre, instruments and mood…',
          }[r.mode]
        }
      />
    </div>
  )
}
export function artPosition(id: ModelID) {
  const i = models.findIndex((m) => m.id === id)
  return (i % 2) * 100 + '% ' + (Math.floor(i / 2) * 100) / 3 + '%'
}
function Empty({ mode }: { mode: Mode }) {
  return (
    <div className="empty">
      <Orb size={43} />
      <h2>
        {
          {
            Image: 'Bring an idea into focus.',
            Edit: 'Start with a reference.',
            Upscale: 'Bring out the details.',
            Video: 'Put your imagination in motion.',
            Music: 'Give your ideas a sound.',
          }[mode]
        }
      </h2>
      {['Edit', 'Upscale'].includes(mode) ? (
        <p>Drop a PNG, JPEG or WebP here.</p>
      ) : (
        <button
          className="subtle"
          onClick={() =>
            openProject(sample, mode === 'Music' ? 'score' : mode === 'Video' ? 'passage' : 'night')
          }
        >
          Explore Night Crossing <ArrowUpRight size={15} />
        </button>
      )}
    </div>
  )
}
function Stage({ a, mode, assets }: { a?: Asset; mode: Mode; assets: Asset[] }) {
  const focus = store((s) => s.focus),
    latest = store((s) => s.latest),
    peek = store((s) => s.peek),
    active = store((s) => s.working),
    url = useURL(a)
  const [compare, c] = useState(false),
    [alt, choose] = useState(''),
    [preview, show] = useState(''),
    [drag, d] = useState(false)
  const images = assets.filter((x) => !x.ref && !x.removed && x.kind === 'Image' && x.id !== a?.id)
  const b = images.find((x) => x.id === alt) || images[0]
  const toggle = () => set({ focus: !focus })
  useEffect(() => {
    if (!peek) {
      show('')
      return
    }
    const u = URL.createObjectURL(peek)
    show(u)
    return () => URL.revokeObjectURL(u)
  }, [peek])
  const generating =
    active && active.action === 'create' && active.pid === get().pid && active.r.mode === mode
  const r = current(),
    dim = dimensions(r)
  return (
    <div
      className={'stage ' + (drag ? 'dropping' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        d(true)
      }}
      onDragLeave={() => d(false)}
      onDrop={(e) => {
        e.preventDefault()
        d(false)
        void importFiles(Array.from(e.dataTransfer.files), mode).catch(warn)
      }}
    >
      {compare && b && a ? (
        <Compare first={a} second={b} />
      ) : preview && generating ? (
        <img className="mainmedia" src={preview} alt="Live latent preview" />
      ) : !a ? (
        generating ? (
          <div className="empty">
            <Orb size={48} />
            <Feedback />
          </div>
        ) : (
          <Empty mode={mode} />
        )
      ) : !url ? (
        <div className="empty">Opening media…</div>
      ) : url === 'missing' ? (
        <div className="empty">File unavailable. Restore from a backup.</div>
      ) : a.kind === 'Image' ? (
        <>
          <div className="wash" style={{ backgroundImage: 'url(' + url + ')' }} />
          {a.id === latest ? (
            <GridReveal
              src={url}
              alt={a.name}
              progress={1}
              aspect={dim.width / dim.height}
              onRevealComplete={() => set({ latest: undefined })}
              onError={() => set({ latest: undefined })}
            />
          ) : (
            <img className="mainmedia" src={url} alt={a.name} onDoubleClick={toggle} />
          )}
        </>
      ) : a.kind === 'Music' ? (
        <Sound url={url} a={a} />
      ) : (
        <video
          className="mainmedia"
          controls
          loop
          muted
          playsInline
          autoPlay={!get().prefs.reduce && !matchMedia('(prefers-reduced-motion: reduce)').matches}
          src={url}
          poster={a.example ? '/poster.webp' : undefined}
        />
      )}
      <div className="stage-upper">
        <div className="row">
          {a?.example && <span className="example-tag">Sample</span>}
          {a && !a.ref && <span className="media-name">{a.name}</span>}
        </div>
        <IconButton label={focus ? 'Exit focus mode' : 'Focus mode'} onClick={toggle}>
          {focus ? <Minimize2 /> : <Maximize2 />}
        </IconButton>
      </div>
      {a && !a.ref && (
        <div className={'toolbar ' + (a.kind === 'Video' ? 'vidtools' : '')}>
          {a.kind === 'Image' && (
            <>
              {b && (
                <button aria-label="Compare" className={compare ? 'on' : ''} onClick={() => c(!compare)}>
                  <SplitSquareHorizontal />
                  <span>Compare</span>
                </button>
              )}
              {compare && images.length > 1 ? (
                <select value={b.id} aria-label="Compare to" onChange={(e) => choose(e.target.value)}>
                  {images.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <button aria-label="Edit image" onClick={() => attach(a, 'Edit')}>
                    <PencilLine />
                    <span>Edit</span>
                  </button>
                  <button aria-label="Upscale image" onClick={() => attach(a, 'Upscale')}>
                    <Scaling />
                    <span>Upscale</span>
                  </button>
                </>
              )}
              <i className="sep" />
            </>
          )}
          <IconButton
            label="Use recipe"
            onClick={() => {
              select(a, true)
              toast.success('Recipe loaded.')
            }}
          >
            <ScrollText />
          </IconButton>
          {a.kind === 'Image' && (
            <IconButton
              label="Variation with a new seed"
              onClick={() => {
                select(a, true)
                update({ seed: -1 })
                toast('New variation ready to generate.')
              }}
            >
              <Shuffle />
            </IconButton>
          )}
          <IconButton
            label={a.fav ? 'Remove favorite' : 'Favorite'}
            className={a.fav ? 'on' : ''}
            onClick={() => favorite(a)}
          >
            <Heart fill={a.fav ? 'currentColor' : 'none'} />
          </IconButton>
          <IconButton
            label={'Download ' + a.kind.toLowerCase()}
            onClick={() => runAsync(async () => download(await media(a), fileName(a)))}
          >
            <Download />
          </IconButton>
        </div>
      )}
    </div>
  )
}
export function Studio({ assets, project }: { assets: Asset[]; project?: Project }) {
  const s = store(),
    r = current(),
    compact = useCompact(640)
  const list = assets.filter((a) => !a.ref && !a.removed),
    selected = list.find((a) => a.id === s.selected && a.kind === kindOf(s.mode))
  const a =
    s.mode === 'Edit' || s.mode === 'Upscale'
      ? selected?.recipe.mode === s.mode
        ? selected
        : assets.find((a) => a.id === r.refs[0])
      : selected || list.find((a) => a.kind === kindOf(s.mode))
  return (
    <main className={'studio ' + (s.focus ? 'focus' : '')}>
      <div className="modebar">
        <GooeyNav
          size={compact ? 'xs' : 'sm'}
          activeColor="#38332f"
          activeLabelColor="#ff986c"
          value={modes.indexOf(s.mode)}
          onChange={(i) => {
            switchMode(modes[i])
            const next = list.find((v) => v.recipe.mode === modes[i])
            if (next) select(next)
          }}
          items={modes.map((label, i) => ({
            label,
            icon: compact
              ? undefined
              : [<ImageIcon />, <PencilLine />, <Scaling />, <Film />, <AudioLines />][i],
          }))}
        />
      </div>
      <Stage key={s.mode + (a?.id || '')} a={a} mode={s.mode} assets={assets} />
      <Composer r={r} assets={assets} />
      {list.length > 0 && (
        <div className="filmstrip">
          <div className="frames">
            {list.map((x, i) => (
              <button
                key={x.id}
                className={x.id === a?.id ? 'selected' : ''}
                onClick={() => select(x, true)}
                title={x.name}
                aria-label={'Open ' + x.name}
              >
                <img alt="" src={x.thumb} />
                {x.kind !== 'Image' && icon(x.kind, 12)}
              </button>
            ))}
          </div>
          <IconButton label="Version history" onClick={() => panel('Versions')}>
            <History />
          </IconButton>
        </div>
      )}
      <div className="statusbar">
        {s.working ? (
          <Feedback />
        ) : (
          <button onClick={() => panel('Engine')}>
            <Orb size={12} />
            uncloud Engine ·{' '}
            {s.gpu === false ? 'WebGPU unavailable' : s.active ? model(s.active).name : 'Idle'}
          </button>
        )}
        <button onClick={() => panel('Shortcuts')} className="shortcut">
          ⌘ / Ctrl + Enter to generate
        </button>
        <span>
          <Check size={14} /> Saved locally.
        </span>
      </div>
    </main>
  )
}
