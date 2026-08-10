import { describe, expect, it } from 'vitest'

import { CuratedDestinationProvider } from '@/services/destinations/curated/curatedDestinationProvider'
import { validateCuratedDestinationRecord } from '@/services/destinations/curated/curatedDestinationValidation'
import { PHU_QUOC_CURATED_DESTINATIONS } from '@/services/destinations/curated/phuQuocCuratedData'
import { resolveDestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import { validateImportCandidate } from '@/services/destinations/importPipeline/validation'

function phuQuoc() {
  const area = resolveDestinationImportArea('phu-quoc')
  if (!area) throw new Error('Phu Quoc area missing')
  return area
}

describe('curated Phu Quoc destination provider', () => {
  it('keeps every curated Phu Quoc record field-supported and import-valid', () => {
    const area = phuQuoc()
    const provider = new CuratedDestinationProvider(PHU_QUOC_CURATED_DESTINATIONS)
    const candidates = provider.discover({ area })

    expect(candidates).toHaveLength(PHU_QUOC_CURATED_DESTINATIONS.length)
    expect(candidates.map((candidate) => candidate.sourceId)).toEqual(
      PHU_QUOC_CURATED_DESTINATIONS.map(() => 'roamly-curated')
    )
    expect(candidates.map((candidate) => candidate.category)).toEqual(
      expect.arrayContaining(['beach', 'national_park', 'cable_car', 'safari', 'theme_park'])
    )
    for (const candidate of candidates) {
      expect(validateImportCandidate(candidate, area).status).not.toBe('rejected')
    }
  })

  it('requires public-access source support for curated public records', () => {
    const area = phuQuoc()
    const record = PHU_QUOC_CURATED_DESTINATIONS.find(
      (item) => item.curatedId === 'curated:phu-quoc:vinwonders-phu-quoc'
    )
    if (!record) throw new Error('VinWonders curated record missing')

    const invalid = {
      ...record,
      sourceReferences: record.sourceReferences.map((source) => ({
        ...source,
        factualFieldsSupported: source.factualFieldsSupported.filter(
          (field) => field !== 'publicAccessStatus'
        ),
      })),
    }

    expect(validateCuratedDestinationRecord(invalid, area)).toMatchObject({
      valid: false,
      errors: expect.arrayContaining(['FIELD_SUPPORT_MISSING:publicAccessStatus']),
    })
  })
})
