import { create } from 'zustand'
import { db, read, write, addAsset, media } from './db'
import {
  errorText,
  uid,
  draft,
  model,
  recipeSchema,
  sample,
  seed,
  type ModelID,
  type Asset,
  type Recipe,
  type Mode,
  type Job,
  type Reply,
  type Status,
} from './domain'
import { toast } from './rare/toast'
import { inventory, type Entry } from './cache'
export type Page = 'Home' | 'Studio' | 'Library' | 'Models' | 'Labs'
export type Panel =
  | 'Settings'
  | 'Engine'
  | 'Queue'
  | 'New project'
  | 'Rename'
  | 'Restore'
  | 'Download'
  | 'Versions'
  | 'Confirm removal'
  | 'About & credits'
  | 'Inspector'
  | 'Shortcuts'
  | 'Project'
  | 'Recipe'
  | 'Compare'
  | null
export const defaults = {
  cache: false,
  lora: false,
  quant: false,
  preview: false,
  shift: false,
  benchmark: false,
  batch: false,
}
export type Preferences = {
  memory: Recipe['memory']
  reduce: boolean
  labs: typeof defaults
  density: boolean
}
type Pending = { r: Recipe; action: Job['action']; pid: string; count: number }
interface State {
  page: Page
  panel: Panel
  pid: string
  mode: Mode
  selected: string
  drafts: Partial<Record<Mode, Recipe>>
  prefs: Preferences
  working?: Job
  status?: Status
  active?: ModelID
  gpu?: boolean
  focus: boolean
  pending?: Pending
  cache: Entry[]
  latest?: string
  remove?: ModelID | 'all'
  compare?: string
  target?: Asset
  playing: boolean
  audio: number
  peek?: Blob
  settle?: boolean
}
export const store = create<State>(() => ({
  page: 'Home',
  pid: '',
  drafts: {},
  panel: null,
  mode: 'Image',
  selected: '',
  focus: false,
  playing: false,
  audio: 0,
  cache: [],
  prefs: read<Preferences>('preferences', {
    memory: 'Automatic',
    reduce: false,
    labs: defaults,
    density: false,
  }),
}))
export const set = store.setState,
  get = store.getState
export const panel = (panel: Panel) => set({ panel })
export async function refresh() {
  try {
    set({ cache: await inventory() })
  } catch {}
}
export function prefs(p: Partial<Preferences>) {
  const prefs = { ...get().prefs, ...p }
  set({ prefs })
  write('preferences', prefs)
}
export const current = () => get().drafts[get().mode] || draft(get().mode)
export function update(p: Partial<Recipe>, mode = get().mode) {
  const s = get(),
    r = { ...(s.drafts[mode] || draft(mode)), ...p }
  const drafts = { ...s.drafts, [mode]: r }
  set({ drafts })
  write('drafts-' + s.pid, drafts)
}
export function select(a: Asset, load = false) {
  if (load) update(a.recipe, a.recipe.mode)
  set({ selected: a.id, mode: a.recipe.mode, latest: undefined })
  write('view-' + get().pid, { selected: a.id, mode: a.recipe.mode })
}
export function switchMode(mode: Mode) {
  const s = get()
  set({ mode })
  write('view-' + s.pid, { selected: s.selected, mode })
}
export async function openProject(pid: string, assetId?: string) {
  const p = await db.projects.get(pid)
  if (!p) return
  const list = (await db.assets.where('pid').equals(pid).reverse().sortBy('at')).filter(
    (a) => !a.ref && !a.removed,
  )
  const prev = read('view-' + pid, { selected: '', mode: 'Image' as Mode })
  const a = list.find((a) => a.id === (assetId || prev.selected)) || list[0]
  const drafts = read<State['drafts']>('drafts-' + pid, {})
  if (pid === sample) for (const b of list) if (!drafts[b.recipe.mode]) drafts[b.recipe.mode] = b.recipe
  const mode =
    assetId && a ? a.recipe.mode : read('view-' + pid, null) ? prev.mode : a?.recipe.mode || 'Image'
  if (assetId && a) drafts[mode] = a.recipe
  set({ page: 'Studio', panel: null, pid, drafts, selected: a?.id || '', mode, focus: false })
  write('recent', pid)
  write('view-' + pid, { selected: a?.id || '', mode })
  write('drafts-' + pid, drafts)
  await db.projects.update(pid, { updated: Date.now() })
}
export async function newProject(name = 'Untitled project') {
  const pid = uid()
  await db.projects.add({ name: name.trim() || 'Untitled project', id: pid, updated: Date.now() })
  await openProject(pid)
}
export async function go(page: Page) {
  if (page === 'Studio' && !get().pid) {
    const recent = read('recent', '')
    if (recent && (await db.projects.get(recent))) await openProject(recent)
    else await newProject()
    return
  }
  set({ page, panel: null, focus: false })
  if (page === 'Models') void refresh()
}
export function chooseModel(id: ModelID, mode: Mode) {
  switchMode(mode)
  update({ model: id, steps: model(id).steps })
}
export function settings(r: Recipe) {
  const { prefs } = get(),
    q = r.model === 'qwen',
    wan = r.model === 'wan',
    l = prefs.labs
  return recipeSchema.parse({
    ...r,
    prompt: r.prompt.trim(),
    seed: r.seed < 0 ? seed() : r.seed,
    memory: prefs.memory,
    cache: wan && l.cache,
    lora: wan && l.lora,
    steps: q ? 8 : wan && l.lora ? 4 : r.steps,
    quant: q && l.quant,
    shift: q && l.shift,
    preview: q && l.preview,
    benchmark: l.benchmark,
  })
}
export const warn = (e: unknown) => toast.error(errorText(e))
export function request(
  r: Recipe,
  action: Job['action'] = 'create',
  count = 1,
  pid = get().pid,
  repeat = false,
) {
  try {
    if (action === 'create' && (r.mode === 'Edit' || r.mode === 'Upscale') && !r.refs.length) {
      toast.error('Add a reference image first.')
      return
    }
    const pending = { r: repeat ? recipeSchema.parse(r) : settings(r), action, pid, count }
    if (action === 'check' || (action === 'create' && ready === key(pending.r) && !get().working))
      void enqueue(pending).catch(warn)
    else set({ pending, panel: 'Download' })
  } catch (e) {
    warn(e)
  }
}
const key = (r: Recipe) => [r.model, r.memory, r.cache, r.quant, r.lora, r.shift].join(':')
let ready = '',
  worker: Worker | undefined,
  idle: number | undefined
const queue: { job: Job; token?: string }[] = []
export async function enqueue(p: Pending, token?: string) {
  panel(null)
  set({ pending: undefined })
  const jobs = Array.from({ length: p.count }, (_, i): Job => ({
    id: uid(),
    pid: p.pid,
    at: Date.now() + i,
    state: 'Waiting',
    r: structuredClone(i ? { ...p.r, seed: seed() } : p.r),
    action: p.action,
  }))
  await db.jobs.bulkAdd(jobs)
  for (const job of jobs) queue.push({ job, token })
  if (get().page !== 'Studio' || get().working) panel('Queue')
  void pump()
}
export function dispose(force = false) {
  clearTimeout(idle)
  const old = worker
  worker = undefined
  ready = ''
  set({ active: undefined })
  if (force) old?.terminate()
  else if (old) {
    old.postMessage({ dispose: true })
    setTimeout(() => old.terminate(), 4000)
  }
}
let stopping = false,
  stopNow: (() => void) | undefined,
  running = false
export async function cancel(job: Job) {
  const i = queue.findIndex((j) => j.job.id === job.id)
  if (i >= 0) {
    queue.splice(i, 1)
    await db.jobs.update(job.id, { state: 'Cancelled' })
  } else if (job.id === get().working?.id) {
    stopping = true
    worker?.postMessage({ cancel: true })
    stopNow?.()
  } else toast('This job is running in a different tab.')
}
async function run(job: Job, token?: string) {
  const refs: Blob[] = []
  for (const id of job.r.refs) {
    const a = await db.assets.get(id)
    if (!a || a.pid !== job.pid) throw Error('The reference is missing.')
    refs.push(await media(a))
  }
  if (stopping) throw Error('Cancelled')
  worker ??= new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' })
  const w = worker
  return new Promise<Extract<Reply, { type: 'done' }>>((resolve, reject) => {
    stopNow = () => {
      dispose(true)
      reject(Error('Cancelled'))
    }
    w.onerror = (e) =>
      reject(Error(e.message || 'The engine stopped. Try Low memory or a smaller image.'))
    w.onmessage = ({ data: m }: MessageEvent<Reply>) => {
      if (m.type === 'progress') set({ status: m, ...(m.preview ? { peek: m.preview } : {}) })
      if (m.type === 'ready') {
        set({ active: m.id })
        ready = key(job.r)
        void refresh()
      }
      if (m.type === 'error') reject(Error(m.message))
      if (m.type === 'done') {
        stopNow = undefined
        resolve(m)
      }
    }
    w.postMessage({ job, refs, token })
  })
}
async function pump() {
  if (running || !queue.length) return
  running = true
  clearTimeout(idle)
  try {
    await navigator.locks.request('uncloud-render', async () => {
      while (queue.length) {
        const { job, token } = queue.shift()!
        stopping = false
        stopNow = undefined
        set({
          working: job,
          status: { text: 'Preparing engine' },
          peek: undefined,
          ...(job.action !== 'check' && key(job.r) !== ready ? { active: undefined } : {}),
        })
        await db.jobs.update(job.id, { state: 'Working' })
        try {
          const result = await run(job, token)
          let asset: string | undefined
          if (result.blob) {
            const a = await addAsset(result.blob, job.pid, job.r, result.details || '', result.elapsed)
            asset = a.id
            if (get().pid === a.pid && get().mode === job.r.mode) {
              select(a)
              set({ latest: a.id })
            }
            toast.success('Created on your device.', {
              action: { label: 'View', onClick: () => void openProject(a.pid, a.id) },
            })
          } else toast.success(model(job.r.model).name + ' · ' + result.details)
          await db.jobs.update(job.id, {
            state: 'Completed',
            asset,
            elapsed: result.elapsed,
            details: result.details,
          })
          set({ settle: true })
          setTimeout(() => set({ settle: false }), 900)
        } catch (e) {
          dispose(true)
          const msg = errorText(e)
          await db.jobs.update(job.id, {
            state: stopping ? 'Cancelled' : 'Failed',
            reason: stopping ? undefined : msg,
          })
          if (!stopping)
            toast.error('Engine stopped', {
              description: msg,
              action: { label: 'Queue', onClick: () => panel('Queue') },
            })
        } finally {
          set({ working: undefined, status: undefined, peek: undefined })
          void refresh()
        }
      }
    })
  } catch (e) {
    const failed = queue.splice(0)
    for (const { job } of failed)
      await db.jobs.update(job.id, { state: 'Failed', reason: errorText(e) }).catch(() => {})
    set({ working: undefined, status: undefined, peek: undefined })
    warn(e)
  } finally {
    running = false
    idle = window.setTimeout(() => dispose(), get().prefs.memory === 'Low memory' ? 5000 : 180000)
    if (queue.length) void pump()
  }
}
export async function trash(a: Asset) {
  await db.assets.update(a.id, { removed: Date.now() })
  toast('Moved to Recently deleted', {
    action: { label: 'Undo', onClick: () => void db.assets.update(a.id, { removed: undefined }) },
  })
}
export async function favorite(a: Asset) {
  await db.assets.update(a.id, { fav: !a.fav })
  toast.success(a.fav ? 'Removed from favorites' : 'Added to favorites')
}
