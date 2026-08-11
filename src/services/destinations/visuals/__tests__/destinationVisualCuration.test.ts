import { describe, expect, it } from 'vitest'

import {
  DestinationVisualCurationService,
  type DestinationVisualCurationStore,
} from '../destinationVisualCurationService'
import { CURATED_DESTINATION_VISUALS } from '../destinationVisualManifest'
import {
  validateDestinationVisualAsset,
  validateDestinationVisualManifest,
} from '../destinationVisualValidation'

function createStore() {
  const images = new Map<string, { id: string; cityId: string | null }>()
  const sourceImages = new Map<string, { id: string; cityId: string | null }>()
  let nextId = 1
  const cities = [
    { id: 'city-bkk', slug: 'bangkok' as const },
    { id: 'city-kul', slug: 'kuala-lumpur' as const },
    { id: 'city-pqc', slug: 'phu-quoc' as const },
  ]

  const store: DestinationVisualCurationStore = {
    findActiveCities: async () => cities,
    findImageByCurationKey: async (curationKey) => images.get(curationKey) ?? null,
    findImageBySource: async (cityId, sourceProvider, sourceRecordId) =>
      sourceImages.get(`${cityId}:${sourceProvider}:${sourceRecordId}`) ?? null,
    upsertCurationImage: async (input) => {
      const current = images.get(input.curationKey) ?? {
        id: `image-${nextId++}`,
        cityId: input.cityId,
      }
      images.set(input.curationKey, current)
      sourceImages.set(`${input.cityId}:${input.sourceProvider}:${input.sourceRecordId}`, current)
    },
    adoptExistingImage: async (id, input) => {
      const current = { id, cityId: input.cityId }
      images.set(input.curationKey, current)
      sourceImages.set(`${input.cityId}:${input.sourceProvider}:${input.sourceRecordId}`, current)
    },
  }

  return { store, images }
}

describe('destination visual curation', () => {
  it('accepts the reviewed manifest with three ordered assets per supported destination', () => {
    expect(validateDestinationVisualManifest()).toEqual([])
    expect(CURATED_DESTINATION_VISUALS).toHaveLength(9)
  })

  it('rejects unsupported licensing and missing verification metadata before persistence', () => {
    const unsupportedLicense = {
      ...CURATED_DESTINATION_VISUALS[0],
      licenseName: 'All rights reserved',
    }
    const unverified = {
      ...CURATED_DESTINATION_VISUALS[0],
      verifiedAt: 'not-a-date',
    }

    expect(validateDestinationVisualAsset(unsupportedLicense)).toContain('LICENSE_UNSUPPORTED')
    expect(validateDestinationVisualAsset(unverified)).toContain('VERIFICATION_DATE_INVALID')
  })

  it('is idempotent and does not create duplicate curation records on repeat runs', async () => {
    const { store, images } = createStore()
    const service = new DestinationVisualCurationService(store)

    await expect(service.run()).resolves.toMatchObject({
      created: 9,
      updated: 0,
      adoptedExisting: 0,
      destinationCounts: { bangkok: 3, 'kuala-lumpur': 3, 'phu-quoc': 3 },
    })
    await expect(service.run()).resolves.toMatchObject({ created: 0, updated: 9 })
    expect(images.size).toBe(9)
  })

  it('can adopt an already stored source image instead of creating a second row', async () => {
    const { store, images } = createStore()
    const existing = { id: 'existing-image', cityId: 'city-bkk' }
    const sourceKey = `city-bkk:wikimedia-commons:${CURATED_DESTINATION_VISUALS[0].sourceRecordId}`
    const adoptingStore: DestinationVisualCurationStore = {
      ...store,
      findImageBySource: async (cityId, sourceProvider, sourceRecordId) =>
        `${cityId}:${sourceProvider}:${sourceRecordId}` === sourceKey ? existing : null,
    }

    const report = await new DestinationVisualCurationService(adoptingStore, [
      CURATED_DESTINATION_VISUALS[0],
      ...CURATED_DESTINATION_VISUALS.slice(1),
    ]).run()

    expect(report).toMatchObject({ created: 8, adoptedExisting: 1 })
    expect(images.size).toBe(9)
  })
})
