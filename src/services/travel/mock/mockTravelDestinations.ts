export const MOCK_AIRPORTS = {
  BKK: 'Suvarnabhumi Airport',
  DMK: 'Don Mueang International Airport',
  KUL: 'Kuala Lumpur International Airport',
  PQC: 'Phu Quoc International Airport',
} as const

export type MockAirportCode = keyof typeof MOCK_AIRPORTS
export type MockDestinationId =
  | 'destination:phu-quoc'
  | 'destination:bangkok'
  | 'destination:kuala-lumpur'

export interface MockTravelDestination {
  id: MockDestinationId
  slug: 'phu-quoc' | 'bangkok' | 'kuala-lumpur'
  name: 'Phu Quoc' | 'Bangkok' | 'Kuala Lumpur'
  country: 'Vietnam' | 'Thailand' | 'Malaysia'
  airportCodes: readonly MockAirportCode[]
  aliases: readonly string[]
}

export const MOCK_TRAVEL_DESTINATIONS: readonly MockTravelDestination[] = [
  {
    id: 'destination:phu-quoc',
    slug: 'phu-quoc',
    name: 'Phu Quoc',
    country: 'Vietnam',
    airportCodes: ['PQC'],
    aliases: ['phu quoc', 'phu quoc island', 'pqc'],
  },
  {
    id: 'destination:bangkok',
    slug: 'bangkok',
    name: 'Bangkok',
    country: 'Thailand',
    airportCodes: ['BKK', 'DMK'],
    aliases: ['bangkok', 'krung thep maha nakhon', 'bkk', 'dmk'],
  },
  {
    id: 'destination:kuala-lumpur',
    slug: 'kuala-lumpur',
    name: 'Kuala Lumpur',
    country: 'Malaysia',
    airportCodes: ['KUL'],
    aliases: ['kuala lumpur', 'kuala-lumpur', 'kl', 'kul'],
  },
] as const

const SUPPORTED_ROUTES = new Set(['KUL:PQC', 'KUL:BKK', 'BKK:KUL', 'KUL:DMK', 'DMK:KUL'])

function normalized(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

function containsNormalizedPhrase(search: string, value: string): boolean {
  const phrase = normalized(value)
  return (
    search === phrase ||
    search.startsWith(`${phrase} `) ||
    search.endsWith(` ${phrase}`) ||
    search.includes(` ${phrase} `)
  )
}

export function resolveMockTravelDestination(value: string): MockTravelDestination | null {
  const search = normalized(value)
  if (!search) return null
  const identityMatch = MOCK_TRAVEL_DESTINATIONS.find((destination) =>
    [destination.id, destination.slug, destination.name, ...destination.aliases].some((alias) =>
      containsNormalizedPhrase(search, alias)
    )
  )
  if (identityMatch) return identityMatch
  return (
    MOCK_TRAVEL_DESTINATIONS.find((destination) => search === normalized(destination.country)) ??
    null
  )
}

export function mockDestinationForAirport(code: string): MockTravelDestination | null {
  const airportCode = code.trim().toUpperCase()
  return (
    MOCK_TRAVEL_DESTINATIONS.find((destination) =>
      destination.airportCodes.some((candidate) => candidate === airportCode)
    ) ?? null
  )
}

export function isSupportedMockFlightRoute(
  originAirportCode: string,
  destinationAirportCode: string
) {
  return SUPPORTED_ROUTES.has(
    `${originAirportCode.trim().toUpperCase()}:${destinationAirportCode.trim().toUpperCase()}`
  )
}

export function assertSupportedMockFlightRoute(input: {
  originAirportCode: string
  destinationAirportCode: string
  destination?: string
}): MockTravelDestination {
  const origin = input.originAirportCode.trim().toUpperCase()
  const destinationAirport = input.destinationAirportCode.trim().toUpperCase()
  if (!isSupportedMockFlightRoute(origin, destinationAirport)) {
    throw new Error(
      `Unsupported deterministic mock flight route: ${origin} to ${destinationAirport}.`
    )
  }

  const airportDestination = mockDestinationForAirport(destinationAirport)
  if (!airportDestination) {
    throw new Error(`Unknown deterministic mock destination airport: ${destinationAirport}.`)
  }
  if (input.destination) {
    const namedDestination = resolveMockTravelDestination(input.destination)
    if (!namedDestination) {
      throw new Error(`Unknown deterministic mock destination: ${input.destination}.`)
    }
    if (namedDestination.id !== airportDestination.id) {
      throw new Error(
        `Deterministic mock route destination mismatch: ${input.destination} does not use ${destinationAirport}.`
      )
    }
  }
  return airportDestination
}
