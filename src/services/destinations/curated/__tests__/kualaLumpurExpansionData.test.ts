import { describe, expect, it, vi } from 'vitest'

import { CuratedDestinationProvider } from '@/services/destinations/curated/curatedDestinationProvider'
import { validateCuratedDestinationRecord } from '@/services/destinations/curated/curatedDestinationValidation'
import { KUALA_LUMPUR_EXPANSION_DESTINATIONS } from '@/services/destinations/curated/kualaLumpurExpansionData'
import { runKualaLumpurExpansionImport } from '@/services/destinations/curated/kualaLumpurExpansionImportService'
import { resolveDestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import { validateImportCandidate } from '@/services/destinations/importPipeline/validation'

function kualaLumpur() {
  const area = resolveDestinationImportArea('kuala-lumpur')
  if (!area) throw new Error('Kuala Lumpur import area missing')
  return area
}

describe('Kuala Lumpur expansion curated data', () => {
  it('contains a stable, field-supported batch of at least 30 reviewed additions', () => {
    const area = kualaLumpur()
    const provider = new CuratedDestinationProvider(KUALA_LUMPUR_EXPANSION_DESTINATIONS)
    const candidates = provider.discover({ area })

    expect(KUALA_LUMPUR_EXPANSION_DESTINATIONS).toHaveLength(32)
    expect(new Set(KUALA_LUMPUR_EXPANSION_DESTINATIONS.map((record) => record.curatedId)).size).toBe(
      32
    )
    expect(candidates).toHaveLength(32)
    expect(candidates.map((candidate) => candidate.sourceRecordId)).toEqual(
      [...candidates.map((candidate) => candidate.sourceRecordId)].sort()
    )

    for (const record of KUALA_LUMPUR_EXPANSION_DESTINATIONS) {
      expect(validateCuratedDestinationRecord(record, area)).toMatchObject({ valid: true, errors: [] })
    }
    for (const candidate of candidates) {
      expect(validateImportCandidate(candidate, area).status).not.toBe('rejected')
      expect(candidate.sourceId).toBe('roamly-curated')
      expect(candidate.imageUrl).toBeNull()
    }
  })

  it('has balanced KL coverage and explicitly marks Greater KL excursions', () => {
    const areaGroups = new Set(
      KUALA_LUMPUR_EXPANSION_DESTINATIONS.map((record) => record.rawTags.area_group)
    )
    const entertainmentRecords = KUALA_LUMPUR_EXPANSION_DESTINATIONS.filter((record) =>
      record.subcategories.includes('entertainment')
    )

    expect([...areaGroups]).toEqual(
      expect.arrayContaining([
        'klcc',
        'bukit-bintang',
        'chinatown',
        'merdeka-old-kl',
        'lake-gardens-titiwangsa',
        'sentul-arts',
        'bangsar-mid-valley',
        'mont-kiara-publika',
        'greater-kl-excursion',
      ])
    )
    expect(entertainmentRecords).toHaveLength(12)
    expect(
      KUALA_LUMPUR_EXPANSION_DESTINATIONS.filter(
        (record) => record.rawTags.area_group === 'greater-kl-excursion'
      ).map((record) => record.administrativeArea)
    ).toContain('Petaling Jaya, Selangor')
  })

  it('uses an explicit dry-run default and only commits when requested', async () => {
    const run = vi.fn().mockResolvedValue({ dryRun: true, failedCount: 0 })
    const service = { run }

    await runKualaLumpurExpansionImport({ service: service as never })
    expect(run).toHaveBeenLastCalledWith(
      expect.objectContaining({
        provider: 'osm',
        limit: 32,
        dryRun: true,
        commit: false,
        enrich: false,
      })
    )

    await runKualaLumpurExpansionImport({ commit: true, dryRun: false, service: service as never })
    expect(run).toHaveBeenLastCalledWith(expect.objectContaining({ dryRun: false, commit: true }))
  })
})
