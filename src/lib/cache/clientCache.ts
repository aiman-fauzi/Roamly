/**
 * Small in-memory cache for GET responses in the browser.
 *
 * It lives for one tab session, never touches storage, and must be cleared whenever the
 * signed-in user changes. Entries are only read and written from effects and event handlers.
 */
interface CacheEntry {
  value: unknown
  expiresAt: number
}

const entries = new Map<string, CacheEntry>()
const pending = new Map<string, Promise<unknown>>()

export function readClientCache<T>(key: string): T | null {
  const entry = entries.get(key)
  if (!entry) return null
  if (entry.expiresAt <= Date.now()) {
    entries.delete(key)
    return null
  }
  return entry.value as T
}

export function writeClientCache<T>(key: string, value: T, ttlMs: number): void {
  // A request started before this write must not replace it.
  pending.delete(key)
  entries.set(key, { value, expiresAt: Date.now() + ttlMs })
}

export function invalidateClientCache(key: string): void {
  entries.delete(key)
  pending.delete(key)
}

export function clearClientCache(): void {
  entries.clear()
  pending.clear()
}

/** Returns a fresh cached value, joins an identical request in flight, or runs the loader. */
export function loadWithClientCache<T>(
  key: string,
  loader: () => Promise<T>,
  options: { ttlMs: number; force?: boolean }
): Promise<T> {
  if (options.force) invalidateClientCache(key)
  const cached = readClientCache<T>(key)
  if (cached !== null) return Promise.resolve(cached)

  const inFlight = pending.get(key)
  if (inFlight) return inFlight as Promise<T>

  const request: Promise<T> = loader().then(
    (value) => {
      // Skip the write if the key was invalidated or cleared while this was loading.
      if (pending.get(key) === request) writeClientCache(key, value, options.ttlMs)
      return value
    },
    (error: unknown) => {
      if (pending.get(key) === request) pending.delete(key)
      throw error
    }
  )
  pending.set(key, request)
  return request
}
