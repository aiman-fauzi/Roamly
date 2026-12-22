import { unstable_cache } from 'next/cache'

import {
  DestinationVisualService,
  type DestinationVisual,
} from '@/services/destinations/destinationVisualService'
import { resolveSupportedDestination } from '@/services/destinations/supportedDestinations'

export const DESTINATION_VISUALS_CACHE_TAG = 'destination-visuals'
const ONE_HOUR_SECONDS = 60 * 60

const loadCached = unstable_cache(
  () => new DestinationVisualService().getAll(),
  ['destination-visuals-v1'],
  { revalidate: ONE_HOUR_SECONDS, tags: [DESTINATION_VISUALS_CACHE_TAG] }
)

/**
 * Reviewed destination photos and counts are identical for every user and only change when a
 * curation script runs, so all requests share one copy for an hour. CLI scripts and tests have
 * no Next.js cache and read the database directly.
 */
export function getDestinationVisuals(): Promise<DestinationVisual[]> {
  if (!process.env.NEXT_RUNTIME) return new DestinationVisualService().getAll()
  return loadCached()
}

export async function getDestinationVisual(
  destinationValue: string | null | undefined
): Promise<DestinationVisual | null> {
  const destination = resolveSupportedDestination(destinationValue)
  if (!destination) return null
  const visuals = await getDestinationVisuals()
  return visuals.find((visual) => visual.slug === destination.slug) ?? null
}
