import { models, type ModelID } from './domain'
export interface Entry {
  key: string
  bytes: number
  db: string
  owner?: ModelID
}
const ask = <T>(r: IDBRequest<T>) =>
  new Promise<T>((ok, no) => {
    r.onsuccess = () => ok(r.result)
    r.onerror = () => no(r.error)
  })
const stores = ['bonsai-image-v1', 'safetensors-cache-v1', 'gguf-cache-v1']
export function measure(keys: IDBValidKey[], db: string): Entry[] {
  const entries = new Map<string, Entry>(),
    last = new Map<string, number>()
  for (const a of keys) {
    if (!Array.isArray(a) || typeof a[0] !== 'string') continue
    const [key, b, e] = a as [string, number, number]
    if (!entries.has(key))
      entries.set(key, {
        key,
        db,
        bytes: 0,
        owner:
          db === 'bonsai-image-v1'
            ? 'bonsai'
            : models.find((m) => key.toLowerCase().includes(m.repo.toLowerCase()))?.id,
      })
    const start = Math.max(last.get(key) || 0, b)
    entries.get(key)!.bytes += Math.max(0, e - start)
    last.set(key, Math.max(start, e))
  }
  return [...entries.values()]
}
export async function inventory() {
  const names = (await indexedDB.databases()).map((d) => d.name),
    result: Entry[] = []
  for (const db of stores) {
    if (!names.includes(db)) continue
    const conn = await ask(indexedDB.open(db))
    try {
      if (conn.version !== 2 || !conn.objectStoreNames.contains('chunks')) continue
      const keys = await ask(conn.transaction('chunks').objectStore('chunks').getAllKeys())
      result.push(...measure(keys, db))
    } finally {
      conn.close()
    }
  }
  return result
}
export async function clearCache(only: ModelID | 'all') {
  await navigator.locks.request('uncloud-render', { ifAvailable: true }, async (lock) => {
    if (!lock) throw Error('Wait for the active generation to finish.')
    const entries = await inventory()
    for (const db of stores) {
      const matches = entries.filter((e) => e.db === db && (only === 'all' || e.owner === only))
      if (!matches.length) continue
      const conn = await ask(indexedDB.open(db))
      try {
        const tx = conn.transaction(['chunks', 'meta'], 'readwrite')
        const done = new Promise<void>((ok, no) => {
          tx.oncomplete = () => ok()
          tx.onabort = () => no(tx.error)
        })
        if (only === 'all') {
          tx.objectStore('chunks').clear()
          tx.objectStore('meta').clear()
        } else
          for (const e of matches) {
            tx.objectStore('chunks').delete(IDBKeyRange.bound([e.key], [e.key, [], []]))
            tx.objectStore('meta').delete(e.key)
          }
        await done
      } finally {
        conn.close()
      }
    }
  })
}
