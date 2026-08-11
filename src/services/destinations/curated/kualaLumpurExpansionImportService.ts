import { prisma } from '@/db/client'
import { CuratedDestinationProvider } from '@/services/destinations/curated/curatedDestinationProvider'
import { KUALA_LUMPUR_EXPANSION_DESTINATIONS } from '@/services/destinations/curated/kualaLumpurExpansionData'
import { resolveDestinationImportArea } from '@/services/destinations/importPipeline/destinationAreas'
import {
  DestinationImportPipelineService,
  type DestinationImportPipelineServiceOptions,
} from '@/services/destinations/importPipeline/destinationImportPipelineService'

export interface KualaLumpurExpansionImportOptions {
  commit?: boolean
  dryRun?: boolean
  service?: DestinationImportPipelineService
}

function expansionArea() {
  const area = resolveDestinationImportArea('kuala-lumpur')
  if (!area) throw new Error('Kuala Lumpur import area is not configured.')
  return area
}

export function createKualaLumpurExpansionImportService(
  options: Omit<DestinationImportPipelineServiceOptions, 'osmProvider'> = {}
): DestinationImportPipelineService {
  const provider = new CuratedDestinationProvider(KUALA_LUMPUR_EXPANSION_DESTINATIONS)
  return new DestinationImportPipelineService({
    ...options,
    // The shared pipeline calls its discovery dependency "osmProvider". Supplying this
    // bounded provider keeps its validation, deduplication, provenance, and merge behavior.
    osmProvider: {
      discover: async ({ area }) => provider.discover({ area }),
    },
  })
}

export async function runKualaLumpurExpansionImport(
  options: KualaLumpurExpansionImportOptions = {}
) {
  const commit = options.commit === true
  const dryRun = options.dryRun ?? !commit
  if (commit && dryRun) throw new Error('Kuala Lumpur expansion cannot use commit and dry-run together.')

  const service = options.service ?? createKualaLumpurExpansionImportService()
  return service.run({
    area: expansionArea(),
    // The legacy pipeline option represents its discovery adapter, not the provenance source.
    provider: 'osm',
    limit: KUALA_LUMPUR_EXPANSION_DESTINATIONS.length,
    dryRun,
    commit,
    enrich: false,
    maxEnrichmentRecords: 0,
    maxRequests: 0,
  })
}

export async function disconnectKualaLumpurExpansionImportDatabase() {
  await prisma.$disconnect()
}
