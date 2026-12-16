import Dexie, { type EntityTable, liveQuery } from 'dexie'
import { useEffect, useState } from 'react'
import {
  ext,
  safe,
  uid,
  samples,
  sample,
  kindOf,
  recipeSchema,
  kinds,
  type Project,
  type Asset,
  type Job,
  type Recipe,
} from './domain'
import { strToU8, strFromU8, zipSync, unzipSync } from 'fflate'
import { z } from 'zod'

export const db = new Dexie('uncloud-studio') as Dexie & {
  projects: EntityTable<Project, 'id'>
  assets: EntityTable<Asset, 'id'>
  jobs: EntityTable<Job, 'id'>
  files: EntityTable<{ id: string; blob: Blob }, 'id'>
}
db.version(1).stores({ projects: 'id,updated', assets: 'id,pid,at', jobs: 'id,pid,at', files: 'id' })
export function useRecords<T>(query: () => Promise<T[]>, deps: unknown[] = []) {
  const [v, set] = useState<T[]>([])
  useEffect(() => {
    const s = liveQuery(query).subscribe(set)
    return () => s.unsubscribe()
  }, deps)
  return v
}
export const allAssets = () => db.assets.orderBy('at').reverse().toArray()
export const allProjects = () => db.projects.orderBy('updated').reverse().toArray()
export const allJobs = () => db.jobs.orderBy('at').reverse().toArray()
export async function init() {
  await db.open()
  await db.transaction('rw', db.projects, db.assets, async () => {
    if (!(await db.projects.get(sample))) {
      await db.projects.add({ name: 'Night Crossing', id: sample, updated: Date.now(), example: true })
      await db.assets.bulkAdd(samples.map((a, i) => ({ ...a, at: Date.now() - i })))
    }
  })
  if (navigator.locks)
    await navigator.locks.request('uncloud-render', { ifAvailable: true }, async (lock) => {
      if (!lock) return
      await db.jobs
        .filter((j) => ['Working', 'Waiting'].includes(j.state))
        .modify({
          state: 'Interrupted',
          reason: 'Studio closed before the job finished. Retry when ready.',
        })
    })
}
export function read<T>(k: string, def: T): T {
  try {
    return JSON.parse(localStorage.getItem('uncloud:' + k) ?? 'null') ?? def
  } catch {
    return def
  }
}
export function write(k: string, data: unknown) {
  localStorage.setItem('uncloud:' + k, JSON.stringify(data))
}
export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}
async function folder() {
  return (await navigator.storage.getDirectory()).getDirectoryHandle('uncloud-media', { create: true })
}
export async function storeFile(id: string, blob: Blob) {
  try {
    const dir = await folder(),
      f = await dir.getFileHandle(id, { create: true }),
      out = await f.createWritable()
    await out.write(blob)
    await out.close()
  } catch {
    await db.files.put({ id, blob })
  }
}
export async function media(a: Asset) {
  if (a.src) {
    const res = await fetch(a.src)
    if (!res.ok) throw Error('The example could not be opened.')
    return res.blob()
  }
  const fallback = await db.files.get(a.id)
  if (fallback) return fallback.blob
  try {
    const f = await (await (await folder()).getFileHandle(a.id)).getFile()
    return f.slice(0, f.size, a.mime)
  } catch {
    throw Error('This file is missing from browser storage. Restore a project backup to recover it.')
  }
}
export function useURL(a?: Asset) {
  const [url, set] = useState('')
  useEffect(() => {
    let alive = true,
      u = ''
    set('')
    if (a && !a.src)
      media(a)
        .then((b) => {
          if (alive) {
            u = URL.createObjectURL(b)
            set(u)
          }
        })
        .catch(() => {
          if (alive) set('missing')
        })
    return () => {
      alive = false
      if (u) URL.revokeObjectURL(u)
    }
  }, [a?.id])
  return a?.src || url
}
const dataURL = (b: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader()
    r.onload = () => ok(String(r.result))
    r.onerror = no
    r.readAsDataURL(b)
  })
async function thumb(blob: Blob) {
  const c = document.createElement('canvas'),
    ctx = c.getContext('2d')!
  c.width = 392
  c.height = 224
  if (blob.type.startsWith('audio/')) {
    ctx.fillStyle = '#251510'
    ctx.fillRect(0, 0, 392, 224)
    ctx.fillStyle = '#ff895c'
    const peaks = await waveform(blob, 96)
    peaks.forEach((v, i) => ctx.fillRect(i * 4 + 4, 112 - v * 76, 2, Math.max(2, v * 152)))
  } else {
    let frame: ImageBitmap | HTMLVideoElement
    if (blob.type.startsWith('video/')) {
      const video = document.createElement('video')
      video.muted = true
      video.playsInline = true
      await new Promise<void>((ok, no) => {
        video.onloadeddata = () => ok()
        video.onerror = no
        video.src = URL.createObjectURL(blob)
      })
      frame = video
    } else frame = await createImageBitmap(blob)
    const w = frame instanceof ImageBitmap ? frame.width : frame.videoWidth,
      h = frame instanceof ImageBitmap ? frame.height : frame.videoHeight
    const s = Math.max(c.width / w, c.height / h)
    ctx.drawImage(frame, (392 - w * s) / 2, (224 - h * s) / 2, w * s, h * s)
    if (frame instanceof ImageBitmap) frame.close()
    else URL.revokeObjectURL(frame.src)
  }
  return c.toDataURL('image/webp', 0.8)
}
export async function waveform(blob: Blob, bars = 86) {
  const context = new OfflineAudioContext(1, 1, 24000)
  const audio = await context.decodeAudioData(await blob.arrayBuffer()),
    channel = audio.getChannelData(0)
  const size = Math.max(1, Math.floor(channel.length / bars)),
    amps = Array.from({ length: bars }, (_, i) => {
      let m = 0
      for (let j = i * size; j < (i + 1) * size; j++) m = Math.max(m, Math.abs(channel[j] || 0))
      return m
    })
  const max = Math.max(0.0001, ...amps)
  return amps.map((v) => v / max)
}
export async function addAsset(
  blob: Blob,
  pid: string,
  r: Recipe,
  details: string,
  elapsed?: number,
  ref = false,
) {
  const id = uid(),
    kind = ref ? 'Image' : kindOf(r.mode),
    now = Date.now()
  const a: Asset = {
    id,
    pid,
    recipe: r,
    at: now,
    kind,
    ref,
    mime: blob.type,
    details,
    elapsed,
    bytes: blob.size,
    name: ref
      ? 'Reference'
      : r.prompt
          .slice(0, 65)
          .trim()
          .replace(/[,.!?\s]+$/g, '') || 'Untitled',
  }
  a.thumb = await thumb(blob).catch(() => '/uncloud.svg')
  await storeFile(id, blob)
  await db.transaction('rw', db.assets, db.projects, async () => {
    await db.assets.add(a)
    await db.projects.update(pid, { updated: now })
  })
  return a
}
export const fileName = (a: Asset) => safe(a.name) + '-' + a.id.slice(0, 6) + '.' + ext(a.mime)
export async function exportSelection(list: Asset[]) {
  const files: Record<string, Uint8Array> = {}
  for (const a of list) files[fileName(a)] = new Uint8Array(await (await media(a)).arrayBuffer())
  download(
    new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' }),
    'uncloud-selection.zip',
  )
}
const hash = async (bytes: Uint8Array) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes as BufferSource)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
const metadata = z.object({
  format: z.literal('uncloud/1'),
  name: z.string().min(1).max(100),
  drafts: z.array(recipeSchema).max(5),
  assets: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]{1,80}$/),
        name: z.string().max(180),
        at: z.number(),
        recipe: recipeSchema,
        kind: z.enum(kinds),
        mime: z.enum(['image/webp', 'image/png', 'image/jpeg', 'video/mp4', 'audio/wav', 'audio/x-wav']),
        details: z.string().max(256),
        fav: z.boolean().optional(),
        ref: z.boolean().optional(),
        removed: z.number().optional(),
        elapsed: z.number().optional(),
        example: z.boolean().optional(),
      }),
    )
    .max(5000),
})
export async function backup(p: Project) {
  const list = await db.assets.where('pid').equals(p.id).toArray()
  const drafts = Object.values(read<Record<string, Recipe>>('drafts-' + p.id, {}))
  const settings = metadata.parse({ format: 'uncloud/1', name: p.name, assets: list, drafts })
  const files: Record<string, Uint8Array> = {
    'project.json': strToU8(JSON.stringify(settings, null, 2)),
  }
  for (const a of list) {
    files['media/' + a.id + '.' + ext(a.mime)] = new Uint8Array(await (await media(a)).arrayBuffer())
    if (a.thumb) {
      const img = await (await fetch(a.thumb)).blob()
      if (img.type === 'image/webp')
        files['thumbnails/' + a.id + '.webp'] = new Uint8Array(await img.arrayBuffer())
    }
  }
  const checks: Record<string, string> = {}
  for (const k in files) checks[k] = await hash(files[k])
  files['checksums.json'] = strToU8(JSON.stringify(checks, null, 2))
  return new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: 'application/zip' })
}
export async function restore(file: Blob) {
  let total = 0
  const names = new Set<string>()
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter(entry) {
      total += entry.originalSize
      if (
        names.has(entry.name) ||
        !/^(project\.json|checksums\.json|(media|thumbnails)\/[a-z0-9-]+\.(webp|png|jpg|mp4|wav))$/.test(
          entry.name,
        ) ||
        entry.compression !== 0 ||
        total > file.size
      )
        throw Error('Invalid project archive.')
      names.add(entry.name)
      return true
    },
  })
  if (!files['checksums.json'] || !files['project.json'])
    throw Error('Choose a .uncloud.zip project backup.')
  const checks = z
    .record(z.string(), z.string().length(64))
    .parse(JSON.parse(strFromU8(files['checksums.json'])))
  for (const key of new Set([...Object.keys(checks), ...Object.keys(files)]))
    if (key !== 'checksums.json' && (!files[key] || checks[key] !== (await hash(files[key]))))
      throw Error('Checksum mismatch. The backup may be damaged.')
  const data = metadata.parse(JSON.parse(strFromU8(files['project.json'])))
  const p = { id: uid(), name: (data.name + ' (restored)').slice(0, 100), updated: Date.now() }
  const ids = new Map(data.assets.map((a) => [a.id, uid()]))
  if (ids.size !== data.assets.length) throw Error('Duplicate assets in this backup.')
  function remap(r: Recipe) {
    return {
      ...r,
      refs: r.refs.map((id) => {
        if (!ids.has(id)) throw Error('Missing reference in backup.')
        return ids.get(id)!
      }),
    }
  }
  const assets: Asset[] = []
  const staged: string[] = []
  try {
    for (const a of data.assets) {
      const id = ids.get(a.id)!,
        bytes = files['media/' + a.id + '.' + ext(a.mime)],
        cover = files['thumbnails/' + a.id + '.webp']
      if (!bytes) throw Error('A media file is missing from the backup.')
      const blob = new Blob([bytes as BlobPart], { type: a.mime })
      const thumbnail = cover
        ? await dataURL(new Blob([cover as BlobPart], { type: 'image/webp' }))
        : await thumb(blob)
      staged.push(id)
      await storeFile(id, blob)
      assets.push({ ...a, id, pid: p.id, recipe: remap(a.recipe), thumb: thumbnail, bytes: blob.size })
    }
    const drafts = Object.fromEntries(data.drafts.map((r) => [r.mode, remap(r)]))
    write('drafts-' + p.id, drafts)
    await db.transaction('rw', db.assets, db.projects, async () => {
      await db.projects.add(p)
      await db.assets.bulkAdd(assets)
    })
    return p
  } catch (e) {
    await db.files.bulkDelete(staged)
    for (const id of staged)
      await folder()
        .then((d) => d.removeEntry(id))
        .catch(() => {})
    throw e
  }
}
