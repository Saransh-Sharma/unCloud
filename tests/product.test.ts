import 'fake-indexeddb/auto'
import { expect, test, beforeAll } from 'vitest'
import { models, recipeSchema, draft, dimensions, model, safe, type Asset } from '../src/domain'
import { measure } from '../src/cache'
import { db, backup, restore, storeFile, media } from '../src/db'
import { unzipSync, zipSync, strFromU8 } from 'fflate'
import { SUPPORTED_MODELS } from '@huggingface/diffusers'

beforeAll(() => {
  const values: Record<string, string> = {}
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => values[k] || null,
      setItem: (k: string, v: string) => (values[k] = v),
    },
  })
})
test('all eight repositories resolve to real pinned pipeline entries', () => {
  expect(models.length).toEqual(8)
  const registry = SUPPORTED_MODELS as Record<string, { kind: string; gguf?: string[] }>
  for (const m of models) {
    expect(registry[m.repo]?.kind).toBe('pipeline')
    for (const mode of m.modes) expect(recipeSchema.safeParse(draft(mode, m.id)).success).toBe(true)
  }
  expect(registry[model('qwen').repo]?.gguf).toContain('qwen-image-2.1-turbo-Q3_K_M.gguf')
  expect(registry['Kijai/WanVideo_comfy']?.kind).toBe('lora')
})
test('incompatible recipes are rejected and transient credentials are stripped', () => {
  expect(recipeSchema.safeParse({ ...draft('Image'), model: 'ace' }).success).toBe(false)
  expect(recipeSchema.parse({ ...draft('Image'), token: 'test' })).not.toHaveProperty('token')
  expect(recipeSchema.safeParse({ ...draft('Music'), duration: -4 }).success).toBe(false)
  expect(safe('../../New project ☁')).toBe('new-project')
})
test('image and video dimensions are aligned and rotate consistently', () => {
  for (const m of ['Image', 'Video'] as const)
    for (const quality of ['Draft', 'Full'] as const) {
      const r = { ...draft(m), quality },
        d = dimensions(r)
      expect((d.width % 16) + (d.height % 16)).toBe(0)
      expect(d.width / d.height).toBeCloseTo(16 / 9, 5)
      expect(dimensions({ ...r, ratio: '9:16' })).toEqual({ width: d.height, height: d.width })
    }
})
test('the separate Bonsai cache and overlapping byte ranges are counted once', () => {
  const a = measure(
    [
      ['foo', 0, 256],
      ['foo', 128, 300],
      ['foo', 412, 500],
    ],
    'bonsai-image-v1',
  )
  expect(a[0]).toMatchObject({ owner: 'bonsai', bytes: 388 })
  const v = measure(
    [['https://huggingface.co/' + model('wan').repo + '/resolve/main/a.safetensors', 100, 200]],
    'safetensors-cache-v1',
  )
  expect(v[0].owner).toBe('wan')
})
test('backups round trip references with new IDs, reject damage and exclude secrets', async () => {
  const project = { name: 'Crossing', id: 'proj', updated: Date.now() }
  await db.projects.add(project)
  const asset: Asset = {
    id: 'photo',
    pid: 'proj',
    recipe: { ...draft('Image'), seed: 43 },
    name: 'Picture',
    kind: 'Image',
    at: Date.now(),
    mime: 'image/png',
    ref: true,
    details: 'Reference',
    thumb: 'data:image/webp;base64,V0VCUA==',
  }
  await db.assets.add(asset)
  await db.assets.add({
    ...asset,
    id: 'edit',
    ref: false,
    recipe: { ...draft('Edit'), refs: ['photo'], prompt: 'Change the sky', seed: 1 },
  })
  for (const id of ['photo', 'edit']) await storeFile(id, new Blob([id], { type: 'image/png' }))
  const b = await backup(project),
    files = unzipSync(new Uint8Array(await b.arrayBuffer()))
  expect(strFromU8(files['project.json'])).not.toMatch(/token|weights|credentials/)
  class Reader {
    result = 'data:image/webp;base64,V0VCUA=='
    onload = () => {}
    readAsDataURL() {
      this.onload()
    }
  }
  Object.defineProperty(globalThis, 'FileReader', { value: Reader })
  const copy = await restore(b)
  expect(copy.id).not.toBe(project.id)
  const list = await db.assets.where('pid').equals(copy.id).toArray()
  expect(list).toHaveLength(2)
  expect(list.find((a) => !a.ref)?.recipe.refs[0]).toBe(list.find((a) => a.ref)?.id)
  expect(await (await media(list.find((a) => a.ref)!)).text()).toBe('photo')
  files['media/photo.png'][0] ^= 1
  await expect(restore(new Blob([zipSync(files, { level: 0 }) as BlobPart]))).rejects.toThrow('Checksum')
  expect(await db.projects.count()).toBe(2)
})
test('new presets leave the editable source unchanged', async () => {
  const { promptText } = await import('../src/domain')
  const r = { ...draft('Image'), prompt: 'A ferry', style: 'Clay' as const }
  expect(promptText(r)).toContain('Handcrafted clay')
  expect(r.prompt).toBe('A ferry')
  expect(promptText({ ...r, mode: 'Music' })).toBe('A ferry')
})
test('selective eviction removes Bonsai ranges without touching user assets', async () => {
  const { inventory, clearCache } = await import('../src/cache')
  const req = indexedDB.open('bonsai-image-v1', 2)
  req.onupgradeneeded = () => {
    req.result.createObjectStore('meta')
    req.result.createObjectStore('chunks')
  }
  const conn = await new Promise<IDBDatabase>((r, j) => {
    req.onsuccess = () => r(req.result)
    req.onerror = j
  })
  const tx = conn.transaction(['meta', 'chunks'], 'readwrite')
  tx.objectStore('meta').put({ size: 10 }, 'resource')
  tx.objectStore('chunks').put(new Uint8Array(10), ['resource', 0, 10])
  await new Promise<void>((r, j) => {
    tx.oncomplete = () => r()
    tx.onabort = j
  })
  conn.close()
  const before = await db.assets.count()
  expect((await inventory()).find((e) => e.owner === 'bonsai')?.bytes).toEqual(10)
  Object.defineProperty(navigator, 'locks', {
    value: { request: async (_n: string, _o: unknown, f: (a: {}) => Promise<void>) => await f({}) },
  })
  await clearCache('bonsai')
  expect((await inventory()).length).toBe(0)
  expect(await db.assets.count()).toBe(before)
})
