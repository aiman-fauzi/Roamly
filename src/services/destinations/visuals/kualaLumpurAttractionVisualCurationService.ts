import {
  CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
  KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
  KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS,
  type CuratedKualaLumpurAttractionVisualAsset,
  type KualaLumpurAttractionVisualGap,
} from './kualaLumpurAttractionVisualManifest'
import { assertValidKualaLumpurAttractionVisualManifest } from './kualaLumpurAttractionVisualValidation'

import { prisma } from '@/db/client'

interface ActiveCuratedAttraction {
  id: string
  sourceRecordId: string
}

interface ExistingAttractionImage {
  id: string
  attractionId: string | null
}

export interface AttractionVisualImageInput {
  curationKey: string
  attractionId: string
  url: string
  altText: string
  attribution: string
  sourceProvider: string
  sourceRecordId: string
  sourceUrl: string
  pageUrl: string
  author: string
  authorUrl: string | null
  licenseName: string
  licenseUrl: string
  width: number
  height: number
  sortOrder: number
  isPrimary: boolean
  isVerified: boolean
  verifiedAt: Date
  deletedAt: null
}

export interface KualaLumpurAttractionVisualCurationStore {
  findActiveAttractions: (sourceRecordIds: readonly string[]) => Promise<ActiveCuratedAttraction[]>
  findImageByCurationKey: (curationKey: string) => Promise<ExistingAttractionImage | null>
  findImageBySource: (
    attractionId: string,
    sourceProvider: string,
    sourceRecordId: string
  ) => Promise<ExistingAttractionImage | null>
  upsertCurationImage: (input: AttractionVisualImageInput) => Promise<void>
  adoptExistingImage: (id: string, input: AttractionVisualImageInput) => Promise<void>
}

function defaultStore(): KualaLumpurAttractionVisualCurationStore {
  return {
    findActiveAttractions: async (sourceRecordIds) => {
      const provenance = await prisma.destinationSourceProvenance.findMany({
        where: {
          entityType: 'ATTRACTION',
          sourceProvider: 'roamly-curated',
          sourceRecordId: { in: [...sourceRecordIds] },
        },
        select: { entityId: true, sourceRecordId: true },
      })
      const activeAttractionIds = new Set(
        (
          await prisma.attraction.findMany({
            where: {
              id: { in: provenance.map(({ entityId }) => entityId) },
              deletedAt: null,
              city: { is: { slug: 'kuala-lumpur', deletedAt: null, country: { is: { deletedAt: null } } } },
            },
            select: { id: true },
          })
        ).map(({ id }) => id)
      )
      return provenance
        .filter(({ entityId }) => activeAttractionIds.has(entityId))
        .map(({ entityId, sourceRecordId }) => ({ id: entityId, sourceRecordId }))
    },
    findImageByCurationKey: (curationKey) =>
      prisma.destinationImage.findUnique({
        where: { curationKey },
        select: { id: true, attractionId: true },
      }),
    findImageBySource: (attractionId, sourceProvider, sourceRecordId) =>
      prisma.destinationImage.findFirst({
        where: { attractionId, sourceProvider, sourceRecordId, deletedAt: null },
        select: { id: true, attractionId: true },
      }),
    upsertCurationImage: async (input) => {
      await prisma.destinationImage.upsert({
        where: { curationKey: input.curationKey },
        create: input,
        update: input,
      })
    },
    adoptExistingImage: async (id, input) => {
      await prisma.destinationImage.update({ where: { id }, data: input })
    },
  }
}

function imageInput(
  asset: CuratedKualaLumpurAttractionVisualAsset,
  attractionId: string
): AttractionVisualImageInput {
  return {
    curationKey: asset.curationKey,
    attractionId,
    url: asset.url,
    altText: asset.altText,
    attribution: asset.attribution,
    sourceProvider: asset.sourceProvider,
    sourceRecordId: asset.sourceRecordId,
    sourceUrl: asset.url,
    pageUrl: asset.pageUrl,
    author: asset.author,
    authorUrl: asset.authorUrl,
    licenseName: asset.licenseName,
    licenseUrl: asset.licenseUrl,
    width: asset.width,
    height: asset.height,
    sortOrder: asset.sortOrder,
    isPrimary: asset.isPrimary,
    isVerified: true,
    verifiedAt: new Date(asset.verifiedAt),
    deletedAt: null,
  }
}

export interface KualaLumpurAttractionVisualCurationReport {
  dryRun: boolean
  created: number
  updated: number
  adoptedExisting: number
  coverage: {
    targetedAttractions: number
    exactVerifiedImages: number
    fallbackAttractions: number
  }
  imageGaps: readonly KualaLumpurAttractionVisualGap[]
}

export class KualaLumpurAttractionVisualCurationService {
  private readonly store: KualaLumpurAttractionVisualCurationStore
  private readonly assets: readonly CuratedKualaLumpurAttractionVisualAsset[]
  private readonly gaps: readonly KualaLumpurAttractionVisualGap[]
  private readonly targets: readonly string[]

  constructor(
    store: KualaLumpurAttractionVisualCurationStore = defaultStore(),
    assets: readonly CuratedKualaLumpurAttractionVisualAsset[] = CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
    gaps: readonly KualaLumpurAttractionVisualGap[] = KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
    targets: readonly string[] = KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS
  ) {
    this.store = store
    this.assets = assets
    this.gaps = gaps
    this.targets = targets
  }

  async run({ dryRun = false }: { dryRun?: boolean } = {}): Promise<KualaLumpurAttractionVisualCurationReport> {
    assertValidKualaLumpurAttractionVisualManifest(this.assets, this.gaps, this.targets)
    const attractions = await this.store.findActiveAttractions(this.targets)
    const targetBySourceId = new Map(attractions.map((attraction) => [attraction.sourceRecordId, attraction]))
    const missingTargetSourceIds = this.targets.filter((sourceRecordId) => !targetBySourceId.has(sourceRecordId))
    if (missingTargetSourceIds.length > 0) {
      throw new Error(`Active Kuala Lumpur expansion attractions are missing: ${missingTargetSourceIds.join(', ')}`)
    }

    let created = 0
    let updated = 0
    let adoptedExisting = 0
    for (const asset of this.assets) {
      const attraction = targetBySourceId.get(asset.attractionSourceRecordId)
      if (!attraction) throw new Error(`Active attraction is missing: ${asset.attractionSourceRecordId}`)
      const input = imageInput(asset, attraction.id)
      const existingByKey = await this.store.findImageByCurationKey(asset.curationKey)
      if (existingByKey) {
        if (existingByKey.attractionId !== attraction.id) {
          throw new Error(`Curation key is assigned to a different attraction: ${asset.curationKey}`)
        }
        updated += 1
        if (!dryRun) await this.store.upsertCurationImage(input)
        continue
      }

      const existingBySource = await this.store.findImageBySource(
        attraction.id,
        asset.sourceProvider,
        asset.sourceRecordId
      )
      if (existingBySource) {
        adoptedExisting += 1
        if (!dryRun) await this.store.adoptExistingImage(existingBySource.id, input)
        continue
      }

      created += 1
      if (!dryRun) await this.store.upsertCurationImage(input)
    }

    return {
      dryRun,
      created,
      updated,
      adoptedExisting,
      coverage: {
        targetedAttractions: this.targets.length,
        exactVerifiedImages: this.assets.length,
        fallbackAttractions: this.gaps.length,
      },
      imageGaps: this.gaps,
    }
  }
}
