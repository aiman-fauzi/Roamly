import { prisma } from '@/db/client'
import {
  resolveSupportedDestination,
  type SupportedDestinationSlug,
} from '@/services/destinations/supportedDestinations'

export interface DestinationVisualImage {
  id: string
  curationKey: string
  url: string
  altText: string
  attribution: string
  sourceProvider: string
  sourceRecordId: string
  pageUrl: string
  author: string
  authorUrl: string | null
  licenseName: string
  licenseUrl: string
  width: number
  height: number
  sortOrder: number
  isPrimary: boolean
}

export interface DestinationVisual {
  cityId: string
  slug: SupportedDestinationSlug
  attractionCount: number
  images: DestinationVisualImage[]
  image: DestinationVisualImage | null
}

interface DestinationVisualImageRecord {
  id: string
  curationKey: string | null
  url: string
  altText: string | null
  attribution: string | null
  sourceProvider: string | null
  sourceRecordId: string | null
  pageUrl: string | null
  author: string | null
  authorUrl: string | null
  licenseName: string | null
  licenseUrl: string | null
  width: number | null
  height: number | null
  sortOrder: number
  isPrimary: boolean
  isVerified: boolean
  deletedAt: Date | null
  createdAt: Date
}

interface DestinationVisualCityRecord {
  id: string
  slug: string
  deletedAt: Date | null
  country: { deletedAt: Date | null }
  images: DestinationVisualImageRecord[]
  _count: { attractions: number }
}

interface DestinationVisualServiceDependencies {
  getCities?: () => Promise<DestinationVisualCityRecord[]>
}

function toDestinationVisualImage(
  image: DestinationVisualImageRecord
): DestinationVisualImage | null {
  if (
    image.deletedAt ||
    !image.isVerified ||
    !image.curationKey ||
    !image.altText ||
    !image.attribution ||
    !image.sourceProvider ||
    !image.sourceRecordId ||
    !image.pageUrl ||
    !image.author ||
    !image.licenseName ||
    !image.licenseUrl ||
    !image.width ||
    !image.height
  ) {
    return null
  }

  return {
    id: image.id,
    curationKey: image.curationKey,
    url: image.url,
    altText: image.altText,
    attribution: image.attribution,
    sourceProvider: image.sourceProvider,
    sourceRecordId: image.sourceRecordId,
    pageUrl: image.pageUrl,
    author: image.author,
    authorUrl: image.authorUrl,
    licenseName: image.licenseName,
    licenseUrl: image.licenseUrl,
    width: image.width,
    height: image.height,
    sortOrder: image.sortOrder,
    isPrimary: image.isPrimary,
  }
}

function compareReviewedImages(
  first: DestinationVisualImageRecord,
  second: DestinationVisualImageRecord
) {
  if (first.isPrimary !== second.isPrimary) return first.isPrimary ? -1 : 1
  if (first.sortOrder !== second.sortOrder) return first.sortOrder - second.sortOrder
  return first.createdAt.getTime() - second.createdAt.getTime()
}

export class DestinationVisualService {
  private readonly getCities: NonNullable<DestinationVisualServiceDependencies['getCities']>

  constructor(dependencies: DestinationVisualServiceDependencies = {}) {
    this.getCities =
      dependencies.getCities ??
      (() =>
        prisma.city.findMany({
          where: {
            slug: { in: ['bangkok', 'kuala-lumpur', 'phu-quoc'] },
            deletedAt: null,
            country: { is: { deletedAt: null } },
          },
          select: {
            id: true,
            slug: true,
            deletedAt: true,
            country: { select: { deletedAt: true } },
            images: {
              where: { deletedAt: null, isVerified: true, curationKey: { not: null } },
              orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
              select: {
                id: true,
                curationKey: true,
                url: true,
                altText: true,
                attribution: true,
                sourceProvider: true,
                sourceRecordId: true,
                pageUrl: true,
                author: true,
                authorUrl: true,
                licenseName: true,
                licenseUrl: true,
                width: true,
                height: true,
                sortOrder: true,
                isPrimary: true,
                isVerified: true,
                deletedAt: true,
                createdAt: true,
              },
            },
            _count: { select: { attractions: { where: { deletedAt: null } } } },
          },
        }) as Promise<DestinationVisualCityRecord[]>)
  }

  async getAll(): Promise<DestinationVisual[]> {
    const cities = await this.getCities()
    return cities.flatMap((city) => {
      const destination = resolveSupportedDestination(city.slug)
      if (!destination || city.deletedAt || city.country.deletedAt) return []
      const images = city.images
        .filter((image) => !image.deletedAt && image.isVerified && Boolean(image.curationKey))
        .sort(compareReviewedImages)
        .map(toDestinationVisualImage)
        .filter((image): image is DestinationVisualImage => Boolean(image))
      return [
        {
          cityId: city.id,
          slug: destination.slug,
          attractionCount: city._count.attractions,
          images,
          image: images[0] ?? null,
        },
      ]
    })
  }

  async getForDestination(
    destinationValue: string | null | undefined
  ): Promise<DestinationVisual | null> {
    const destination = resolveSupportedDestination(destinationValue)
    if (!destination) return null
    const visuals = await this.getAll()
    return visuals.find((visual) => visual.slug === destination.slug) ?? null
  }
}
