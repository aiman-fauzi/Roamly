import type { CuratedDestinationRecord } from './curatedDestinationValidation'
import {
  assertValidCuratedDestinationRecord,
  validateCuratedDestinationRecord,
} from './curatedDestinationValidation'

import type { DestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import type { NormalizedDestinationCandidate } from '@/services/destinations/importPipeline/types'
import {
  normalizeCandidateName,
  normalizeNameIdentityKeys,
  uniqueStrings,
} from '@/services/destinations/importPipeline/utils'
import { attributionForSource } from '@/services/destinations/sources/sourceRegistry'

export interface CuratedDestinationDiscoveryOptions {
  area: DestinationImportArea
  records?: CuratedDestinationRecord[]
  strict?: boolean
}

function candidateNames(record: CuratedDestinationRecord) {
  const languages: Record<string, string> = {}
  if (record.englishName) languages.en = record.englishName
  if (record.localName && record.localNameLanguage) {
    languages[record.localNameLanguage] = record.localName
  }
  return {
    primary: record.localName ?? record.englishName ?? record.name,
    local: record.localName,
    english: record.englishName,
    aliases: uniqueStrings(record.aliases),
    languages,
  }
}

function toCandidate(
  record: CuratedDestinationRecord,
  area: DestinationImportArea
): NormalizedDestinationCandidate {
  const names = candidateNames(record)
  const name = names.primary
  const normalizedName = normalizeCandidateName(name)
  const identityValues = [
    name,
    record.name,
    names.local,
    names.english,
    ...names.aliases,
    ...Object.values(names.languages),
  ]

  return {
    sourceId: 'roamly-curated',
    sourceRecordId: record.curatedId,
    sourceUrl: record.sourceReferences[0]?.sourceUrl ?? null,
    sourceObjectType: 'curated-record',
    name,
    names,
    normalizedName,
    aliases: normalizeNameIdentityKeys([names.local, names.english, ...names.aliases]).filter(
      (alias) => alias !== normalizedName
    ),
    nameIdentityKeys: normalizeNameIdentityKeys(identityValues),
    countryCode: area.countryCode,
    countryName: area.countryName,
    countrySlug: area.countrySlug,
    destinationSlug: area.slug,
    locality: record.locality,
    administrativeArea: record.administrativeArea,
    latitude: record.latitude,
    longitude: record.longitude,
    category: record.category,
    subcategories: record.subcategories,
    rawTags: {
      ...record.rawTags,
      curated_public_access_status: record.publicAccessStatus,
      curated_public_access_evidence: record.publicAccessEvidence.join('; '),
    },
    shortDescription: record.shortDescription,
    websiteUrl: record.officialWebsiteUrl,
    phoneNumber: null,
    openingHoursRaw: record.openingHoursRaw,
    wikidataId: record.wikidataId,
    wikipediaUrl: record.wikipediaUrl,
    commonsCategory: record.commonsCategory,
    englishNameSource: record.englishNameSource,
    imageUrl: record.image?.imageUrl ?? null,
    imagePageUrl: record.image?.imagePageUrl ?? null,
    imageAuthor: record.image?.imageAuthor ?? null,
    imageLicense: record.image?.imageLicense ?? null,
    imageLicenseUrl: record.image?.imageLicenseUrl ?? null,
    imageAttribution: record.image?.imageAttribution ?? null,
    contentLicense: null,
    contentAttribution: attributionForSource('roamly-curated'),
    discoveredAt: new Date(record.verifiedAt),
    sourceUpdatedAt: new Date(record.verifiedAt),
    rawSourcePayload: record,
  }
}

export class CuratedDestinationProvider {
  constructor(private readonly defaultRecords: CuratedDestinationRecord[] = []) {}

  discover(options: CuratedDestinationDiscoveryOptions): NormalizedDestinationCandidate[] {
    const records = options.records ?? this.defaultRecords
    const strict = options.strict ?? true
    const candidates: NormalizedDestinationCandidate[] = []

    for (const record of records) {
      if (record.destinationSlug !== options.area.slug) continue
      if (strict) {
        assertValidCuratedDestinationRecord(record, options.area)
      } else if (!validateCuratedDestinationRecord(record, options.area).valid) {
        continue
      }
      candidates.push(toCandidate(record, options.area))
    }

    return candidates.sort((first, second) =>
      first.sourceRecordId.localeCompare(second.sourceRecordId)
    )
  }
}
