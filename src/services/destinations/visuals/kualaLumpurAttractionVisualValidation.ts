import {
  CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
  KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
  KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS,
  type CuratedKualaLumpurAttractionVisualAsset,
  type KualaLumpurAttractionVisualGap,
} from './kualaLumpurAttractionVisualManifest'

const SUPPORTED_LICENSES = new Set(['CC0', 'CC BY 4.0', 'CC BY-SA 3.0', 'CC BY-SA 4.0'])
const MINIMUM_IMAGE_WIDTH = 1600
const MINIMUM_IMAGE_HEIGHT = 1000

function isHttpsUrl(value: string, hostname: string, pathnamePrefix: string): boolean {
  try {
    const url = new URL(value)
    return (
      url.protocol === 'https:' &&
      url.hostname === hostname &&
      url.pathname.startsWith(pathnamePrefix) &&
      !url.search
    )
  } catch {
    return false
  }
}

export function validateKualaLumpurAttractionVisualAsset(
  asset: CuratedKualaLumpurAttractionVisualAsset
): string[] {
  const errors: string[] = []
  const keySegment = asset.attractionSourceRecordId.replace('curated:', '')

  if (!asset.attractionSourceRecordId.startsWith('curated:kuala-lumpur:')) {
    errors.push('ATTRACTION_SOURCE_ID_INVALID')
  }
  if (!asset.curationKey.startsWith(`attraction-visual:${keySegment}:`)) {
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
  if (asset.sortOrder !== 0 || !asset.isPrimary) errors.push('PRIMARY_SELECTION_INVALID')
  if (Number.isNaN(Date.parse(asset.verifiedAt))) errors.push('VERIFICATION_DATE_INVALID')
  return errors
}

function duplicateErrors(values: readonly string[], code: string): string[] {
  const seen = new Set<string>()
  return values.flatMap((value) => {
    if (seen.has(value)) return [`${code}:${value}`]
    seen.add(value)
    return []
  })
}

export function validateKualaLumpurAttractionVisualManifest(
  assets: readonly CuratedKualaLumpurAttractionVisualAsset[] = CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
  gaps: readonly KualaLumpurAttractionVisualGap[] = KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
  targets: readonly string[] = KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS
): string[] {
  const errors = assets.flatMap((asset) =>
    validateKualaLumpurAttractionVisualAsset(asset).map((error) => `${asset.curationKey}:${error}`)
  )
  const assetTargets = assets.map((asset) => asset.attractionSourceRecordId)
  const gapTargets = gaps.map((gap) => gap.attractionSourceRecordId)
  const declaredTargets = [...assetTargets, ...gapTargets]

  errors.push(...duplicateErrors(assets.map((asset) => asset.curationKey), 'DUPLICATE_CURATION_KEY'))
  errors.push(
    ...duplicateErrors(
      assets.map((asset) => asset.sourceRecordId),
      'DUPLICATE_SOURCE_RECORD'
    )
  )
  errors.push(...duplicateErrors(declaredTargets, 'DUPLICATE_ATTRACTION_TARGET'))
  errors.push(...duplicateErrors(targets, 'DUPLICATE_EXPANSION_TARGET'))

  for (const gap of gaps) {
    if (!gap.attractionName.trim() || !gap.reason.trim()) {
      errors.push(`IMAGE_GAP_INCOMPLETE:${gap.attractionSourceRecordId}`)
    }
  }
  for (const target of targets) {
    if (!declaredTargets.includes(target)) errors.push(`COVERAGE_MISSING:${target}`)
  }
  for (const target of declaredTargets) {
    if (!targets.includes(target)) errors.push(`COVERAGE_TARGET_UNKNOWN:${target}`)
  }

  return errors
}

export function assertValidKualaLumpurAttractionVisualManifest(
  assets: readonly CuratedKualaLumpurAttractionVisualAsset[] = CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS,
  gaps: readonly KualaLumpurAttractionVisualGap[] = KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS,
  targets: readonly string[] = KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS
): void {
  const errors = validateKualaLumpurAttractionVisualManifest(assets, gaps, targets)
  if (errors.length > 0) {
    throw new Error(`Kuala Lumpur attraction visual manifest failed validation: ${errors.join(', ')}`)
  }
}
