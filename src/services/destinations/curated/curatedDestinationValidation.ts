import type { DestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import type {
  DestinationEnglishNameSource,
  DestinationImportCategory,
  LicensedImageAttribution,
} from '@/services/destinations/importPipeline/types'
import {
  isCoordinateInsideArea,
  validCoordinate,
  verifiedWebsiteUrl,
} from '@/services/destinations/importPipeline/utils'

export type CuratedDestinationFactField =
  | 'identity'
  | 'name'
  | 'localName'
  | 'englishName'
  | 'aliases'
  | 'category'
  | 'coordinates'
  | 'wikidataId'
  | 'wikipediaUrl'
  | 'officialWebsiteUrl'
  | 'openingHours'
  | 'publicAccessStatus'
  | 'image'

export type CuratedPublicAccessStatus = 'public' | 'ticketed_public' | 'unknown'

export interface CuratedDestinationSourceReference {
  sourceId: string
  sourceName: string
  sourceUrl: string
  sourceRecordId?: string | null
  checkedAt: string
  factualFieldsSupported: CuratedDestinationFactField[]
  notes?: string | null
}

export interface CuratedDestinationRecord {
  curatedId: string
  destinationSlug: string
  name: string
  localName: string | null
  localNameLanguage: string | null
  englishName: string | null
  englishNameSource: DestinationEnglishNameSource | null
  aliases: string[]
  category: DestinationImportCategory
  subcategories: string[]
  latitude: number
  longitude: number
  locality: string | null
  administrativeArea: string | null
  shortDescription: string | null
  officialWebsiteUrl: string | null
  openingHoursRaw: string | null
  wikidataId: string | null
  wikipediaUrl: string | null
  commonsCategory: string | null
  publicAccessStatus: CuratedPublicAccessStatus
  publicAccessEvidence: string[]
  sourceReferences: CuratedDestinationSourceReference[]
  image: LicensedImageAttribution | null
  rawTags: Record<string, string>
  manuallyVerified: true
  verifiedAt: string
}

export interface CuratedDestinationValidationResult {
  valid: boolean
  errors: string[]
  warnings: string[]
}

const SUPPORTED_CURATED_CATEGORIES = new Set<DestinationImportCategory>([
  'landmark',
  'museum',
  'gallery',
  'viewpoint',
  'zoo',
  'aquarium',
  'theme_park',
  'safari',
  'artwork',
  'historic',
  'heritage',
  'beach',
  'island',
  'national_park',
  'peak',
  'waterfall',
  'park',
  'nature_reserve',
  'place_of_worship',
  'market',
  'night_market',
  'fishing_village',
  'local_experience',
  'cable_car',
  'cultural_venue',
])

function validIsoDate(value: string): boolean {
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) && new Date(parsed).toISOString().startsWith(value.slice(0, 10))
}

function hasFieldSupport(
  record: CuratedDestinationRecord,
  field: CuratedDestinationFactField
): boolean {
  return record.sourceReferences.some((source) => source.factualFieldsSupported.includes(field))
}

function validWikidataId(value: string | null): boolean {
  return value == null || /^Q\d+$/.test(value)
}

function imageIsComplete(image: LicensedImageAttribution | null): boolean {
  if (!image) return true
  return Boolean(
    image.imageUrl &&
      image.imagePageUrl &&
      image.imageAuthor &&
      image.imageLicense &&
      image.imageLicenseUrl &&
      image.imageAttribution &&
      image.sourceRecordId
  )
}

function imageHasFreeLicense(image: LicensedImageAttribution | null): boolean {
  if (!image) return true
  const normalized = image.imageLicense.toLowerCase()
  return (
    normalized.includes('cc0') ||
    normalized.includes('cc by') ||
    normalized.includes('cc-by') ||
    normalized.includes('public domain')
  )
}

export function validateCuratedDestinationRecord(
  record: CuratedDestinationRecord,
  area: DestinationImportArea
): CuratedDestinationValidationResult {
  const errors: string[] = []
  const warnings: string[] = []

  if (!/^curated:[a-z0-9-]+:[a-z0-9-]+$/.test(record.curatedId)) {
    errors.push('CURATED_ID_FORMAT_INVALID')
  }
  if (record.destinationSlug !== area.slug) errors.push('AREA_MISMATCH')
  if (!record.name.trim()) errors.push('MISSING_NAME')
  if (record.localName && !record.localNameLanguage) errors.push('LOCAL_NAME_LANGUAGE_MISSING')
  if (!record.localName && record.localNameLanguage) errors.push('LOCAL_NAME_LANGUAGE_WITHOUT_NAME')
  if (record.localNameLanguage && !/^[a-z]{2,3}$/.test(record.localNameLanguage)) {
    errors.push('LOCAL_NAME_LANGUAGE_INVALID')
  }
  if (!SUPPORTED_CURATED_CATEGORIES.has(record.category)) errors.push('UNSUPPORTED_CATEGORY')
  if (!validCoordinate(record.latitude, record.longitude)) errors.push('INVALID_COORDINATES')
  else if (!isCoordinateInsideArea(area, record.latitude, record.longitude)) {
    errors.push('OUT_OF_BOUNDS')
  }
  if (!validWikidataId(record.wikidataId)) errors.push('INVALID_WIKIDATA_ID')
  if (record.officialWebsiteUrl && !verifiedWebsiteUrl(record.officialWebsiteUrl)) {
    errors.push('INVALID_OFFICIAL_WEBSITE_URL')
  }
  if (!validIsoDate(record.verifiedAt)) errors.push('INVALID_VERIFIED_AT')
  if (record.manuallyVerified !== true) errors.push('MANUAL_VERIFICATION_REQUIRED')
  if (record.sourceReferences.length === 0) errors.push('MISSING_SOURCE_REFERENCES')

  for (const source of record.sourceReferences) {
    if (!source.sourceId.trim()) errors.push('SOURCE_ID_MISSING')
    if (!source.sourceName.trim()) errors.push('SOURCE_NAME_MISSING')
    if (!verifiedWebsiteUrl(source.sourceUrl)) errors.push('SOURCE_URL_INVALID')
    if (!validIsoDate(source.checkedAt)) errors.push('SOURCE_CHECKED_AT_INVALID')
    if (source.factualFieldsSupported.length === 0) errors.push('SOURCE_FIELD_SUPPORT_MISSING')
  }

  for (const field of ['identity', 'name', 'category', 'coordinates'] as const) {
    if (!hasFieldSupport(record, field)) errors.push(`FIELD_SUPPORT_MISSING:${field}`)
  }
  if (record.wikidataId && !hasFieldSupport(record, 'wikidataId')) {
    errors.push('FIELD_SUPPORT_MISSING:wikidataId')
  }
  if (record.officialWebsiteUrl && !hasFieldSupport(record, 'officialWebsiteUrl')) {
    errors.push('FIELD_SUPPORT_MISSING:officialWebsiteUrl')
  }
  if (record.publicAccessStatus !== 'unknown' && !hasFieldSupport(record, 'publicAccessStatus')) {
    errors.push('FIELD_SUPPORT_MISSING:publicAccessStatus')
  }
  if (record.publicAccessStatus === 'unknown') warnings.push('PUBLIC_ACCESS_STATUS_UNKNOWN')
  if (!imageIsComplete(record.image)) errors.push('IMAGE_ATTRIBUTION_INCOMPLETE')
  if (!imageHasFreeLicense(record.image)) errors.push('IMAGE_LICENSE_UNSUPPORTED')
  if (record.image && !hasFieldSupport(record, 'image')) errors.push('FIELD_SUPPORT_MISSING:image')

  return {
    valid: errors.length === 0,
    errors: [...new Set(errors)],
    warnings: [...new Set(warnings)],
  }
}

export function assertValidCuratedDestinationRecord(
  record: CuratedDestinationRecord,
  area: DestinationImportArea
): void {
  const validation = validateCuratedDestinationRecord(record, area)
  if (!validation.valid) {
    throw new Error(
      `Curated destination ${record.curatedId} failed validation: ${validation.errors.join(', ')}`
    )
  }
}
