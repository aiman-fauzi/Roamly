export type SupportedDestinationSlug = 'kuala-lumpur' | 'bangkok' | 'phu-quoc'

export interface SupportedDestination {
  destinationId: string
  slug: SupportedDestinationSlug
  name: string
  country: string
  latitude: number
  longitude: number
  airportCode: string
  attractionCount: number
  descriptor: string
  highlights: readonly string[]
  aliases: readonly string[]
  status: 'supported'
}

export const SUPPORTED_DESTINATIONS: readonly SupportedDestination[] = [
  {
    destinationId: 'destination:kuala-lumpur',
    slug: 'kuala-lumpur',
    name: 'Kuala Lumpur',
    country: 'Malaysia',
    latitude: 3.139,
    longitude: 101.6869,
    airportCode: 'KUL',
    attractionCount: 35,
    descriptor: "Heritage streets, modern towers, and one of Southeast Asia's great food cities.",
    highlights: ['Heritage districts', 'Hawker food', 'Urban viewpoints'],
    aliases: ['kuala lumpur', 'kuala-lumpur', 'kl', 'kul'],
    status: 'supported',
  },
  {
    destinationId: 'destination:bangkok',
    slug: 'bangkok',
    name: 'Bangkok',
    country: 'Thailand',
    latitude: 13.7563,
    longitude: 100.5018,
    airportCode: 'BKK',
    attractionCount: 42,
    descriptor: 'Temple precincts, riverside neighborhoods, markets, and late-night street food.',
    highlights: ['Riverside temples', 'Neighborhood markets', 'Thai cuisine'],
    aliases: ['bangkok', 'krung thep', 'krung thep maha nakhon', 'bkk', 'dmk'],
    status: 'supported',
  },
  {
    destinationId: 'destination:phu-quoc',
    slug: 'phu-quoc',
    name: 'Phu Quoc',
    country: 'Vietnam',
    latitude: 10.2899,
    longitude: 103.984,
    airportCode: 'PQC',
    attractionCount: 10,
    descriptor:
      'An island trip shaped by beaches, fishing communities, forest, and unhurried days.',
    highlights: ['Island beaches', 'Local food', 'Nature escapes'],
    aliases: ['phu quoc', 'phu quoc island', 'phu-quoc', 'pqc'],
    status: 'supported',
  },
] as const

export function normalizeDestinationQuery(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function searchableValues(destination: SupportedDestination): string[] {
  return [
    destination.slug,
    destination.name,
    destination.country,
    `${destination.name} ${destination.country}`,
    destination.airportCode,
    ...destination.aliases,
  ].map(normalizeDestinationQuery)
}

export function getSupportedDestinationBySlug(
  value: string | null | undefined
): SupportedDestination | null {
  if (!value) return null
  const normalized = normalizeDestinationQuery(value)
  return (
    SUPPORTED_DESTINATIONS.find(
      (destination) => normalizeDestinationQuery(destination.slug) === normalized
    ) ?? null
  )
}

export function resolveSupportedDestination(
  value: string | null | undefined
): SupportedDestination | null {
  if (!value) return null
  const normalized = normalizeDestinationQuery(value)
  if (!normalized) return null
  return (
    SUPPORTED_DESTINATIONS.find((destination) =>
      searchableValues(destination).some((candidate) => candidate === normalized)
    ) ?? null
  )
}

export function searchSupportedDestinations(value: string): SupportedDestination[] {
  const normalized = normalizeDestinationQuery(value)
  if (!normalized) return [...SUPPORTED_DESTINATIONS]
  return SUPPORTED_DESTINATIONS.filter((destination) =>
    searchableValues(destination).some(
      (candidate) => candidate.startsWith(normalized) || candidate.includes(` ${normalized}`)
    )
  )
}
