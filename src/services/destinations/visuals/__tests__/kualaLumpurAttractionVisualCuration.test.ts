import { describe, expect, it } from 'vitest'

import {
  KualaLumpurAttractionVisualCurationService,
  type AttractionVisualImageInput,
  type KualaLumpurAttractionVisualCurationStore,
} from '../kualaLumpurAttractionVisualCurationService'
import {
  CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
  KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
  KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS,
} from '../kualaLumpurAttractionVisualManifest'
import {
  validateKualaLumpurAttractionVisualAsset,
  validateKualaLumpurAttractionVisualManifest,
} from '../kualaLumpurAttractionVisualValidation'

function createStore() {
  const images = new Map<string, { id: string; attractionId: string | null }>()
  const sourceImages = new Map<string, { id: string; attractionId: string | null }>()
  const inputs = new Map<string, AttractionVisualImageInput>()
  const attractions = KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS.map((sourceRecordId, index) => ({
    id: `attraction-${index + 1}`,
    sourceRecordId,
  }))
  let nextId = 1

  const store: KualaLumpurAttractionVisualCurationStore = {
    findActiveAttractions: async (sourceRecordIds) =>
      attractions.filter(({ sourceRecordId }) => sourceRecordIds.includes(sourceRecordId)),
    findImageByCurationKey: async (curationKey) => images.get(curationKey) ?? null,
    findImageBySource: async (attractionId, sourceProvider, sourceRecordId) =>
      sourceImages.get(`${attractionId}:${sourceProvider}:${sourceRecordId}`) ?? null,
    upsertCurationImage: async (input) => {
      const current = images.get(input.curationKey) ?? {
        id: `image-${nextId++}`,
        attractionId: input.attractionId,
      }
      images.set(input.curationKey, current)
      sourceImages.set(`${input.attractionId}:${input.sourceProvider}:${input.sourceRecordId}`, current)
      inputs.set(input.curationKey, input)
    },
    adoptExistingImage: async (id, input) => {
      const current = { id, attractionId: input.attractionId }
      images.set(input.curationKey, current)
      sourceImages.set(`${input.attractionId}:${input.sourceProvider}:${input.sourceRecordId}`, current)
      inputs.set(input.curationKey, input)
    },
  }

  return { store, images, inputs, attractions }
}

describe('Kuala Lumpur attraction visual curation', () => {
  it('covers every expansion attraction with either an exact reviewed image or an explicit fallback gap', () => {
    expect(validateKualaLumpurAttractionVisualManifest()).toEqual([])
    expect(CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS).toHaveLength(23)
    expect(KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS).toHaveLength(9)
    expect(
      CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS.length + KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS.length
    ).toBe(KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS.length)
  })

  it('rejects incomplete or non-Commons image metadata before persistence', () => {
    const genericDestinationImage = {
      ...CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS[0],
      curationKey: 'destination-visual:kuala-lumpur:skyline',
    }
    const trackingUrl = {
      ...CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS[0],
      url: `${CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS[0].url}?unreviewed=1`,
    }

    expect(validateKualaLumpurAttractionVisualAsset(genericDestinationImage)).toContain(
      'CURATION_KEY_INVALID'
    )
    expect(validateKualaLumpurAttractionVisualAsset(trackingUrl)).toContain('IMAGE_URL_INVALID')
  })

  it('is idempotent and never creates duplicate attraction image records', async () => {
    const { store, images, inputs, attractions } = createStore()
    const service = new KualaLumpurAttractionVisualCurationService(store)

    await expect(service.run()).resolves.toMatchObject({
      created: 23,
      updated: 0,
      adoptedExisting: 0,
      coverage: { targetedAttractions: 32, exactVerifiedImages: 23, fallbackAttractions: 9 },
    })
    const salomaAsset = CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS.find(
      ({ attractionSourceRecordId }) => attractionSourceRecordId === 'curated:kuala-lumpur:saloma-link'
    )
    expect(inputs.get(salomaAsset?.curationKey ?? '')?.attractionId).toBe(
      attractions.find(({ sourceRecordId }) => sourceRecordId === 'curated:kuala-lumpur:saloma-link')?.id
    )
    await expect(service.run()).resolves.toMatchObject({ created: 0, updated: 23 })
    expect(images.size).toBe(23)
  })

  it('refuses to run if an expected curated attraction is not active', async () => {
    const { store } = createStore()
    const missingTargetStore: KualaLumpurAttractionVisualCurationStore = {
      ...store,
      findActiveAttractions: async (sourceRecordIds) =>
        (await store.findActiveAttractions(sourceRecordIds)).slice(1),
    }

    await expect(new KualaLumpurAttractionVisualCurationService(missingTargetStore).run()).rejects.toThrow(
      'Active Kuala Lumpur expansion attractions are missing'
    )
  })
})
