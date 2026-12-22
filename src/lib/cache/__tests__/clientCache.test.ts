import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  clearClientCache,
  invalidateClientCache,
  loadWithClientCache,
  readClientCache,
  writeClientCache,
} from '../clientCache'

describe('clientCache', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    clearClientCache()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('reuses a value until it expires', async () => {
    const loader = vi.fn(async () => 'trip')
    await loadWithClientCache('a', loader, { ttlMs: 1000 })
    await loadWithClientCache('a', loader, { ttlMs: 1000 })
    expect(loader).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(1001)
    await loadWithClientCache('a', loader, { ttlMs: 1000 })
    expect(loader).toHaveBeenCalledTimes(2)
  })

  it('shares one request between simultaneous readers', async () => {
    const loader = vi.fn(async () => 'profile')
    await Promise.all([
      loadWithClientCache('a', loader, { ttlMs: 1000 }),
      loadWithClientCache('a', loader, { ttlMs: 1000 }),
    ])
    expect(loader).toHaveBeenCalledTimes(1)
  })

  it('bypasses the cached value when forced', async () => {
    writeClientCache('a', 'old', 1000)
    await expect(
      loadWithClientCache('a', async () => 'new', { ttlMs: 1000, force: true })
    ).resolves.toBe('new')
    expect(readClientCache('a')).toBe('new')
  })

  it.each([
    ['cleared on sign-out', () => clearClientCache()],
    ['invalidated by a save', () => invalidateClientCache('a')],
  ])('does not store a response that was %s while loading', async (_label, drop) => {
    let finish: (value: string) => void = () => undefined
    const request = loadWithClientCache(
      'a',
      () => new Promise<string>((resolve) => (finish = resolve)),
      { ttlMs: 1000 }
    )
    drop()
    finish('previous user')
    await request
    expect(readClientCache('a')).toBeNull()
  })

  it('does not cache failures', async () => {
    await expect(
      loadWithClientCache('a', async () => Promise.reject(new Error('offline')), { ttlMs: 1000 })
    ).rejects.toThrow('offline')
    await expect(loadWithClientCache('a', async () => 'ok', { ttlMs: 1000 })).resolves.toBe('ok')
  })
})
