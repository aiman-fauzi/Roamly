import {
  CURATED_DESTINATION_VISUALS,
  type CuratedDestinationVisualAsset,
} from './destinationVisualManifest'

import { SUPPORTED_DESTINATIONS } from '@/services/destinations/supportedDestinations'

const SUPPORTED_LICENSES = new Set(['CC0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'])
const MINIMUM_IMAGE_WIDTH = 1600
const MINIMUM_IMAGE_HEIGHT = 1000

function isHttpsUrl(value: string, hostname: string, pathnamePrefix: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      url.hostname === hostname &&
      url.pathname.startsWith(pathnamePrefix)
    )
  } catch {
    return false
  }
}

export function validateDestinationVisualAsset(asset: CuratedDestinationVisualAsset): string[] {
  const errors: string[] = []
  if (!asset.curationKey.startsWith(`destination-visual:${asset.destinationSlug}:`)) {
    errors.push('CURATION_KEY_INVALID')
  }
  if (asset.sourceProvider !== 'wikimedia-commons') errors.push('SOURCE_PROVIDER_UNSUPPORTED')
  if (!asset.sourceRecordId.startsWith('File:')) errors.push('SOURCE_RECORD_ID_INVALID')
  if (!isHttpsUrl(asset.url, 'upload.wikimedia.org', '/wikipedia/commons/')) {
    errors.push('IMAGE_URL_INVALID')
  }
  if (!isHttpsUrl(asset.pageUrl, 'commons.wikimedia.org', '/wiki/File:')) {
    errors.push('SOURCE_PAGE_URL_INVALID')
  }
  if (asset.authorUrl && !isHttpsUrl(asset.authorUrl, 'commons.wikimedia.org', '/wiki/User:')) {
    errors.push('AUTHOR_URL_INVALID')
  }
  if (!SUPPORTED_LICENSES.has(asset.licenseName)) errors.push('LICENSE_UNSUPPORTED')
  if (!asset.licenseUrl.startsWith('https://creativecommons.org/')) {
    errors.push('LICENSE_URL_INVALID')
  }
  if (!asset.author.trim() || !asset.attribution.trim() || !asset.altText.trim()) {
    errors.push('ATTRIBUTION_OR_ALT_TEXT_MISSING')
  }
  if (asset.width < MINIMUM_IMAGE_WIDTH || asset.height < MINIMUM_IMAGE_HEIGHT) {
    errors.push('IMAGE_DIMENSIONS_TOO_SMALL')
  }
  if (!Number.isInteger(asset.sortOrder) || asset.sortOrder < 0) errors.push('SORT_ORDER_INVALID')
  if (asset.isPrimary !== (asset.sortOrder === 0)) errors.push('PRIMARY_SELECTION_INVALID')
  if (Number.isNaN(Date.parse(asset.verifiedAt))) errors.push('VERIFICATION_DATE_INVALID')
  return errors
}

export function validateDestinationVisualManifest(
  assets: readonly CuratedDestinationVisualAsset[] = CURATED_DESTINATION_VISUALS
): string[] {
  const errors = assets.flatMap((asset) =>
    validateDestinationVisualAsset(asset).map((error) => `${asset.curationKey}:${error}`)
  )
  const curationKeys = new Set<string>()
  const sourceKeys = new Set<string>()

  for (const asset of assets) {
    if (curationKeys.has(asset.curationKey))
      errors.push(`DUPLICATE_CURATION_KEY:${asset.curationKey}`)
    curationKeys.add(asset.curationKey)
    const sourceKey = `${asset.destinationSlug}:${asset.sourceRecordId}`
    if (sourceKeys.has(sourceKey)) errors.push(`DUPLICATE_SOURCE_RECORD:${sourceKey}`)
    sourceKeys.add(sourceKey)
  }

  for (const destination of SUPPORTED_DESTINATIONS) {
    const destinationAssets = assets
      .filter((asset) => asset.destinationSlug === destination.slug)
      .sort((first, second) => first.sortOrder - second.sortOrder)
    if (destinationAssets.length < 3 || destinationAssets.length > 5) {
      errors.push(`IMAGE_COUNT_OUT_OF_RANGE:${destination.slug}`)
    }
    if (destinationAssets.filter((asset) => asset.isPrimary).length !== 1) {
      errors.push(`PRIMARY_IMAGE_COUNT_INVALID:${destination.slug}`)
    }
    if (destinationAssets.some((asset, index) => asset.sortOrder !== index)) {
      errors.push(`DISPLAY_ORDER_INVALID:${destination.slug}`)
    }
  }

  return errors
}

export function assertValidDestinationVisualManifest(
  assets: readonly CuratedDestinationVisualAsset[] = CURATED_DESTINATION_VISUALS
): void {
  const errors = validateDestinationVisualManifest(assets)
  if (errors.length > 0) {
    throw new Error(`Destination visual manifest failed validation: ${errors.join(', ')}`)
  }
}
