import { prisma } from '@/db/client'
import type { SupportedDestinationSlug } from '@/services/destinations/supportedDestinations'
import {
  CURATED_DESTINATION_VISUALS,
  type CuratedDestinationVisualAsset,
} from '@/services/destinations/visuals/destinationVisualManifest'
import { assertValidDestinationVisualManifest } from '@/services/destinations/visuals/destinationVisualValidation'

interface ActiveDestinationCity {
  id: string
  slug: SupportedDestinationSlug
}

interface ExistingDestinationImage {
  id: string
  cityId: string | null
}

interface DestinationVisualImageInput {
  curationKey: string
  cityId: string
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

export interface DestinationVisualCurationStore {
  findActiveCities: (slugs: readonly SupportedDestinationSlug[]) => Promise<ActiveDestinationCity[]>
  findImageByCurationKey: (curationKey: string) => Promise<ExistingDestinationImage | null>
  findImageBySource: (
    cityId: string,
    sourceProvider: string,
    sourceRecordId: string
  ) => Promise<ExistingDestinationImage | null>
  upsertCurationImage: (input: DestinationVisualImageInput) => Promise<void>
  adoptExistingImage: (id: string, input: DestinationVisualImageInput) => Promise<void>
}

function defaultStore(): DestinationVisualCurationStore {
  return {
    findActiveCities: (slugs) =>
      prisma.city.findMany({
        where: {
          slug: { in: [...slugs] },
          deletedAt: null,
          country: { is: { deletedAt: null } },
        },
        select: { id: true, slug: true },
      }) as Promise<ActiveDestinationCity[]>,
    findImageByCurationKey: (curationKey) =>
      prisma.destinationImage.findUnique({
        where: { curationKey },
        select: { id: true, cityId: true },
      }),
    findImageBySource: (cityId, sourceProvider, sourceRecordId) =>
      prisma.destinationImage.findFirst({
        where: { cityId, sourceProvider, sourceRecordId, deletedAt: null },
        select: { id: true, cityId: true },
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
  asset: CuratedDestinationVisualAsset,
  cityId: string
): DestinationVisualImageInput {
  return {
    curationKey: asset.curationKey,
    cityId,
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

export interface DestinationVisualCurationReport {
  dryRun: boolean
  created: number
  updated: number
  adoptedExisting: number
  destinationCounts: Record<SupportedDestinationSlug, number>
}

export class DestinationVisualCurationService {
  private readonly store: DestinationVisualCurationStore
  private readonly assets: readonly CuratedDestinationVisualAsset[]

  constructor(
    store: DestinationVisualCurationStore = defaultStore(),
    assets: readonly CuratedDestinationVisualAsset[] = CURATED_DESTINATION_VISUALS
  ) {
    this.store = store
    this.assets = assets
  }

  async run({
    dryRun = false,
  }: { dryRun?: boolean } = {}): Promise<DestinationVisualCurationReport> {
    assertValidDestinationVisualManifest(this.assets)
    const destinationSlugs = [...new Set(this.assets.map((asset) => asset.destinationSlug))]
    const cities = await this.store.findActiveCities(destinationSlugs)
    const cityBySlug = new Map(cities.map((city) => [city.slug, city]))
    const missingSlugs = destinationSlugs.filter((slug) => !cityBySlug.has(slug))
    if (missingSlugs.length > 0) {
      throw new Error(`Active destination cities are missing: ${missingSlugs.join(', ')}`)
    }

    const destinationCounts = Object.fromEntries(
      destinationSlugs.map((slug) => [
        slug,
        this.assets.filter((asset) => asset.destinationSlug === slug).length,
      ])
    ) as Record<SupportedDestinationSlug, number>
    let created = 0
    let updated = 0
    let adoptedExisting = 0

    for (const asset of this.assets) {
      const city = cityBySlug.get(asset.destinationSlug)
      if (!city) throw new Error(`Active destination city is missing: ${asset.destinationSlug}`)
      const input = imageInput(asset, city.id)
      const existingByKey = await this.store.findImageByCurationKey(asset.curationKey)
      if (existingByKey) {
        if (existingByKey.cityId !== city.id) {
          throw new Error(`Curation key is assigned to a different city: ${asset.curationKey}`)
        }
        updated += 1
        if (!dryRun) await this.store.upsertCurationImage(input)
        continue
      }

      const existingBySource = await this.store.findImageBySource(
        city.id,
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

    return { dryRun, created, updated, adoptedExisting, destinationCounts }
  }
}
