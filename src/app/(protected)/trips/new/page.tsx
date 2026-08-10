import type { Metadata } from 'next'

import { NewTripLauncher } from '@/components/features/trips/NewTripLauncher'
import { getSupportedDestinationBySlug } from '@/services/destinations/supportedDestinations'

export const metadata: Metadata = {
  title: 'New Trip',
}

export default async function NewTripPage({
  searchParams,
}: {
  searchParams: Promise<{ destination?: string | string[] }>
}) {
  const query = await searchParams
  const requested = typeof query.destination === 'string' ? query.destination : null
  const destination = getSupportedDestinationBySlug(requested)
  return <NewTripLauncher destinationSlug={destination?.slug} />
}
