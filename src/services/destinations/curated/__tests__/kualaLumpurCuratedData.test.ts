import { describe, expect, it } from 'vitest'

import { CuratedDestinationProvider } from '@/services/destinations/curated/curatedDestinationProvider'
import { validateCuratedDestinationRecord } from '@/services/destinations/curated/curatedDestinationValidation'
import { KUALA_LUMPUR_CURATED_DESTINATIONS } from '@/services/destinations/curated/kualaLumpurCuratedData'
import { resolveDestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import { validateImportCandidate } from '@/services/destinations/importPipeline/validation'

function kualaLumpur() {
  const area = resolveDestinationImportArea('kuala-lumpur')
  if (!area) throw new Error('Kuala Lumpur import area missing')
  return area
}

describe('curated Kuala Lumpur destination data', () => {
  it('keeps all 18 reviewed records field-supported and import-valid', () => {
    const area = kualaLumpur()
    const provider = new CuratedDestinationProvider(KUALA_LUMPUR_CURATED_DESTINATIONS)
    const candidates = provider.discover({ area })

    expect(candidates).toHaveLength(18)
    for (const record of KUALA_LUMPUR_CURATED_DESTINATIONS) {
      expect(validateCuratedDestinationRecord(record, area)).toMatchObject({
        valid: true,
        errors: [],
      })
    }
    for (const candidate of candidates) {
      expect(validateImportCandidate(candidate, area).status).not.toBe('rejected')
      expect(candidate.sourceId).toBe('roamly-curated')
      expect(candidate.names.languages.ms).toBe(candidate.names.local)
      expect(candidate.names.languages).not.toHaveProperty('vi')
    }
  })

  it('matches the reviewed candidate list and preserves stable curated IDs', () => {
    expect(KUALA_LUMPUR_CURATED_DESTINATIONS.map(({ curatedId }) => curatedId)).toEqual([
      'curated:kuala-lumpur:petronas-towers',
      'curated:kuala-lumpur:klcc-park',
      'curated:kuala-lumpur:kuala-lumpur-tower',
      'curated:kuala-lumpur:dataran-merdeka',
      'curated:kuala-lumpur:sultan-abdul-samad-building',
      'curated:kuala-lumpur:central-market',
      'curated:kuala-lumpur:petaling-street',
      'curated:kuala-lumpur:jalan-alor',
      'curated:kuala-lumpur:bukit-bintang',
      'curated:kuala-lumpur:kampung-baru',
      'curated:kuala-lumpur:batu-caves',
      'curated:kuala-lumpur:thean-hou-temple',
      'curated:kuala-lumpur:masjid-negara',
      'curated:kuala-lumpur:islamic-arts-museum-malaysia',
      'curated:kuala-lumpur:perdana-botanical-gardens',
      'curated:kuala-lumpur:muzium-negara',
      'curated:kuala-lumpur:river-of-life',
      'curated:kuala-lumpur:forest-eco-park',
    ])
    expect(new Set(KUALA_LUMPUR_CURATED_DESTINATIONS.map(({ curatedId }) => curatedId)).size).toBe(
      18
    )
  })

  it('provides diverse categories and all seven reviewed area groups', () => {
    const categoryCounts = KUALA_LUMPUR_CURATED_DESTINATIONS.reduce<Record<string, number>>(
      (counts, record) => ({ ...counts, [record.category]: (counts[record.category] ?? 0) + 1 }),
      {}
    )
    const areaGroups = new Set(
      KUALA_LUMPUR_CURATED_DESTINATIONS.map((record) => record.rawTags.area_group)
    )

    expect(categoryCounts).toEqual({
      landmark: 1,
      park: 2,
      viewpoint: 2,
      historic: 1,
      heritage: 1,
      market: 2,
      local_experience: 3,
      place_of_worship: 3,
      museum: 2,
      nature_reserve: 1,
    })
    expect(areaGroups).toEqual(
      new Set([
        'klcc',
        'bukit-bintang',
        'chinatown',
        'merdeka-old-kl',
        'kl-sentral-lake-gardens',
        'kampung-baru',
        'batu-caves-north-kl',
      ])
    )
  })

  it('meets structured-name, source, and licensed-image coverage targets', () => {
    const count = KUALA_LUMPUR_CURATED_DESTINATIONS.length
    const englishNames = KUALA_LUMPUR_CURATED_DESTINATIONS.filter(
      (record) => record.englishName
    ).length
    const localNames = KUALA_LUMPUR_CURATED_DESTINATIONS.filter((record) => record.localName).length
    const wikidata = KUALA_LUMPUR_CURATED_DESTINATIONS.filter((record) => record.wikidataId).length
    const officialSites = KUALA_LUMPUR_CURATED_DESTINATIONS.filter(
      (record) => record.officialWebsiteUrl
    ).length
    const licensedImages = KUALA_LUMPUR_CURATED_DESTINATIONS.filter((record) => record.image).length

    expect({ count, englishNames, localNames, wikidata, officialSites, licensedImages }).toEqual({
      count: 18,
      englishNames: 18,
      localNames: 18,
      wikidata: 16,
      officialSites: 11,
      licensedImages: 15,
    })
    for (const record of KUALA_LUMPUR_CURATED_DESTINATIONS.filter((item) => item.image)) {
      expect(
        record.sourceReferences.some((source) => source.sourceId === 'wikimedia-commons')
      ).toBe(true)
    }
  })

  it('keeps Batu Caves inside the reviewed import boundary and eligible for retrieval', () => {
    const area = kualaLumpur()
    const record = KUALA_LUMPUR_CURATED_DESTINATIONS.find(
      (candidate) => candidate.curatedId === 'curated:kuala-lumpur:batu-caves'
    )
    if (!record) throw new Error('Batu Caves record missing')

    expect(validateCuratedDestinationRecord(record, area).valid).toBe(true)
    expect(record.rawTags.area_group).toBe('batu-caves-north-kl')
    expect(record.category).toBe('place_of_worship')
  })
})
