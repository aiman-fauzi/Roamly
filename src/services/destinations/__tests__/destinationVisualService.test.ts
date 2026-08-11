import { describe, expect, it, vi } from 'vitest'

import { DestinationVisualService } from '../destinationVisualService'

function image(overrides: Record<string, unknown> = {}) {
  return {
    id: 'visual-1',
    curationKey: 'destination-visual:bangkok:skytrain-sunset',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Bangkok_skytrain_sunset.jpg',
    altText: 'Bangkok skyline and Skytrain at sunset.',
    attribution: 'Photo by Diliff, CC BY-SA 3.0',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Bangkok skytrain sunset.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bangkok_skytrain_sunset.jpg',
    author: 'Diliff',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Diliff',
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    width: 3072,
    height: 2048,
    sortOrder: 0,
    isPrimary: true,
    isVerified: true,
    deletedAt: null,
    createdAt: new Date('2026-08-11T00:00:00.000Z'),
    ...overrides,
  }
}

function city(overrides: Record<string, unknown> = {}) {
  return {
    id: 'city-bkk',
    slug: 'bangkok',
    deletedAt: null,
    country: { deletedAt: null },
    images: [
      image({ sortOrder: 1, isPrimary: false, id: 'visual-later' }),
      image(),
      image({
        id: 'unverified',
        curationKey: 'destination-visual:bangkok:unverified',
        isVerified: false,
      }),
      image({
        id: 'deleted',
        curationKey: 'destination-visual:bangkok:deleted',
        deletedAt: new Date(),
      }),
    ],
    _count: { attractions: 42 },
    ...overrides,
  }
}

describe('DestinationVisualService', () => {
  it('uses the verified primary image first and excludes deleted or unverified records', async () => {
    const getCities = vi.fn().mockResolvedValue([city()])
    const visuals = await new DestinationVisualService({ getCities }).getAll()

    expect(visuals).toHaveLength(1)
    expect(visuals[0]).toMatchObject({ slug: 'bangkok', attractionCount: 42 })
    expect(visuals[0].images.map((item) => item.id)).toEqual(['visual-1', 'visual-later'])
    expect(visuals[0].image?.id).toBe('visual-1')
  })

  it('resolves supported aliases while keeping unavailable destinations out of visual retrieval', async () => {
    const service = new DestinationVisualService({ getCities: async () => [city()] })

    await expect(service.getForDestination('BKK')).resolves.toMatchObject({ slug: 'bangkok' })
    await expect(service.getForDestination('Singapore')).resolves.toBeNull()
  })

  it('defensively excludes deleted cities and countries even if a caller supplies them', async () => {
    const service = new DestinationVisualService({
      getCities: async () => [
        city({ deletedAt: new Date() }),
        city({ country: { deletedAt: new Date() } }),
      ],
    })

    await expect(service.getAll()).resolves.toEqual([])
  })
})
