import { describe, expect, it } from 'vitest'

import { resolveTravelCurrency } from '@/services/travel/currencyPolicy'
import { MockFlightProvider } from '@/services/travel/flights/mockFlightProvider'
import type { FlightSearchInput } from '@/services/travel/flights/types'
import { MockHotelProvider } from '@/services/travel/hotels/mockHotelProvider'
import {
  MOCK_TRAVEL_DESTINATIONS,
  mockDestinationForAirport,
  resolveMockTravelDestination,
} from '@/services/travel/mock/mockTravelDestinations'
import { MOCK_TRAVEL_NOTICE } from '@/services/travel/mock/mockTravelFixtures'
import {
  PHU_QUOC_MOCK_FLIGHTS,
  PHU_QUOC_MOCK_HOTELS,
} from '@/services/travel/mock/phuQuocMockFixtures'
import {
  hotelAreaPreferenceScore,
  rankCandidatesForHotelArea,
} from '@/services/travel/planning/hotelAreaInfluence'
import {
  bangkokAreaGroupForCandidate,
  kualaLumpurAreaGroupForCandidate,
} from '@/services/travel/planning/liveTravelContext'
import { createMockTripTravelSelection } from '@/services/travel/planning/mockTravelSelection'
import { buildTravelTimingConstraints } from '@/services/travel/planning/travelTiming'

function flightInput(
  originAirportCode: string,
  destinationAirportCode: string,
  destination: string
): FlightSearchInput {
  return {
    destination,
    originAirportCode,
    destinationAirportCode,
    departureDate: '2026-10-08',
    returnDate: '2026-10-11',
    travellers: 3,
    cabinClass: 'economy',
    currency: originAirportCode === 'KUL' ? 'MYR' : 'THB',
  }
}

describe('expanded deterministic mock travel destinations', () => {
  it('keeps destination IDs stable and distinct from airport codes', () => {
    expect(MOCK_TRAVEL_DESTINATIONS.map((destination) => destination.id)).toEqual([
      'destination:phu-quoc',
      'destination:bangkok',
      'destination:kuala-lumpur',
    ])
    expect(resolveMockTravelDestination('Kuala Lumpur, Malaysia')?.id).toBe(
      'destination:kuala-lumpur'
    )
    expect(resolveMockTravelDestination('DMK')?.id).toBe('destination:bangkok')
    expect(resolveMockTravelDestination('Thailand')?.id).toBe('destination:bangkok')
    expect(resolveMockTravelDestination('Bangkok, Vietnam')?.id).toBe('destination:bangkok')
    expect(resolveMockTravelDestination('Auckland')).toBeNull()
    expect(mockDestinationForAirport('BKK')?.id).toBe('destination:bangkok')
    expect(mockDestinationForAirport('BKK')?.id).not.toBe('BKK')
  })

  it.each([
    ['KUL', 'BKK', 'Bangkok'],
    ['KUL', 'DMK', 'Bangkok'],
    ['BKK', 'KUL', 'Kuala Lumpur'],
    ['DMK', 'KUL', 'Kuala Lumpur'],
  ])(
    'generates morning, afternoon, and evening options for %s to %s',
    async (origin, destinationAirport, destination) => {
      const provider = new MockFlightProvider()
      const input = flightInput(origin, destinationAirport, destination)
      const first = await provider.searchFlights(input)
      const second = await provider.searchFlights(input)

      expect(second).toEqual(first)
      expect(first.outboundOptions).toHaveLength(3)
      expect(first.returnOptions).toHaveLength(3)
      expect(first.outboundOptions.map((option) => option.originAirportCode)).toEqual([
        origin,
        origin,
        origin,
      ])
      expect(first.outboundOptions.map((option) => option.destinationAirportCode)).toEqual([
        destinationAirport,
        destinationAirport,
        destinationAirport,
      ])
      const departureHours = first.outboundOptions.map((option) =>
        new Date(option.departureAt).getUTCHours()
      )
      expect(departureHours[0]).toBeLessThan(12)
      expect(departureHours[1]).toBeGreaterThanOrEqual(12)
      expect(departureHours[1]).toBeLessThan(18)
      expect(departureHours[2]).toBeGreaterThanOrEqual(18)
      expect(first.outboundOptions.every((option) => option.dataStatus === 'mock')).toBe(true)
      expect(
        first.outboundOptions.every((option) => option.availabilityStatus === 'simulated')
      ).toBe(true)
    }
  )

  it('rejects unsupported routes and destination-to-airport mismatches', async () => {
    const provider = new MockFlightProvider()

    await expect(provider.searchFlights(flightInput('KUL', 'HKT', 'Bangkok'))).rejects.toThrow(
      'Unsupported deterministic mock flight route: KUL to HKT.'
    )
    await expect(provider.searchFlights(flightInput('KUL', 'BKK', 'Kuala Lumpur'))).rejects.toThrow(
      'destination mismatch'
    )
    await expect(
      provider.searchFlights(flightInput('KUL', 'BKK', 'Invented City'))
    ).rejects.toThrow('Unknown deterministic mock destination')
    await expect(
      provider.searchFlights(flightInput('KUL', 'PQC', 'Bangkok, Vietnam'))
    ).rejects.toThrow('destination mismatch')
  })

  it('regenerates deterministic but date-specific flight IDs and timestamps', async () => {
    const provider = new MockFlightProvider()
    const firstInput = flightInput('KUL', 'BKK', 'Bangkok')
    const changedInput = { ...firstInput, departureDate: '2026-10-09', returnDate: '2026-10-12' }
    const first = await provider.searchFlights(firstInput)
    const changed = await provider.searchFlights(changedInput)

    expect(changed.seed).not.toBe(first.seed)
    expect(changed.outboundOptions.map(({ id }) => id)).not.toEqual(
      first.outboundOptions.map(({ id }) => id)
    )
    expect(changed.outboundOptions[0].departureAt.slice(0, 10)).toBe('2026-10-09')
    expect(changed.returnOptions[0].departureAt.slice(0, 10)).toBe('2026-10-12')
  })

  it.each([
    ['Bangkok', ['siam', 'sukhumvit', 'silom', 'riverside', 'old_town', 'pratunam']],
    [
      'Kuala Lumpur',
      ['klcc', 'bukit_bintang', 'chinatown', 'kl_sentral', 'kampung_baru', 'chow_kit'],
    ],
  ])('returns six disclosed sample hotels across reviewed %s areas', async (destination, areas) => {
    const result = await new MockHotelProvider().searchHotels({
      destination,
      checkInDate: '2026-10-08',
      checkOutDate: '2026-10-11',
      travellers: 3,
      rooms: 2,
      currency: 'MYR',
    })

    expect(result.options).toHaveLength(6)
    expect([...result.options.map((option) => option.area)].sort()).toEqual([...areas].sort())
    expect(new Set(result.options.map((option) => option.id)).size).toBe(6)
    expect(result.options.every((option) => option.guestRating === null)).toBe(true)
    expect(result.options.every((option) => option.pricing.taxesAmount > 0)).toBe(true)
    expect(JSON.stringify(result.options)).not.toMatch(
      /reviews|scarcity|discount|live availability/i
    )
  })

  it('rejects unknown hotel destinations instead of returning Phu Quoc fixtures', async () => {
    await expect(
      new MockHotelProvider().searchHotels({
        destination: 'Invented City',
        checkInDate: '2026-10-08',
        checkOutDate: '2026-10-11',
        travellers: 2,
        rooms: 1,
        currency: 'USD',
      })
    ).rejects.toThrow('Unknown deterministic mock hotel destination')
  })

  it('uses the existing sample-data disclosure for every mock destination', () => {
    expect(MOCK_TRAVEL_NOTICE).toBe(
      'Sample travel options - live price and availability are not connected.'
    )
    expect(MOCK_TRAVEL_NOTICE).not.toMatch(/book now|only \d+|cheapest|best deal|% off/i)
  })

  it('preserves the reviewed Phu Quoc fixture identifiers, names, and areas', () => {
    expect(PHU_QUOC_MOCK_FLIGHTS.map((fixture) => fixture.id)).toEqual([
      'morning-outbound',
      'afternoon-outbound',
      'evening-outbound',
      'morning-return',
      'afternoon-return',
      'evening-return',
    ])
    expect(PHU_QUOC_MOCK_HOTELS.map(({ id, name, area }) => ({ id, name, area }))).toEqual([
      { id: 'duong-dong-central', name: 'Duong Dong Central Hotel', area: 'duong_dong' },
      { id: 'long-beach-resort', name: 'Roamly Long Beach Resort', area: 'long_beach' },
      { id: 'sunset-bay-suites', name: 'Sunset Bay Suites', area: 'south_phu_quoc' },
      { id: 'north-island-family', name: 'North Island Family Resort', area: 'north_phu_quoc' },
    ])
  })

  it('naturally supports Bangkok friends and family golden rankings', () => {
    const friends = [
      { id: 'food', rankScore: 80, categories: ['food'], tags: ['market'] },
      { id: 'nightlife', rankScore: 79, categories: ['nightlife'], tags: ['local_experience'] },
      { id: 'culture', rankScore: 82, categories: ['culture'], tags: ['historic'] },
    ]
    const family = [
      { id: 'sea-life', rankScore: 80, categories: ['aquarium'], tags: ['family'] },
      { id: 'museum', rankScore: 82, categories: ['museum'], tags: ['family'] },
      { id: 'market', rankScore: 81, categories: ['market'], tags: ['food'] },
      { id: 'temple', rankScore: 83, categories: ['religious'], tags: ['culture'] },
    ]

    expect(
      rankCandidatesForHotelArea(friends, 'sukhumvit')
        .slice(0, 2)
        .map(({ id }) => id)
    ).toEqual(['nightlife', 'food'])
    const familyRanked = rankCandidatesForHotelArea(family, 'siam')
    expect(familyRanked[0].id).toBe('sea-life')
    expect(familyRanked).toHaveLength(4)
    expect(familyRanked.map(({ id }) => id)).toContain('market')
  })

  it('naturally supports diverse Kuala Lumpur first-time and culture rankings', () => {
    const firstTime = [
      { id: 'petronas', rankScore: 84, categories: ['landmark'], tags: ['iconic'] },
      { id: 'jalan-alor', rankScore: 83, categories: ['food'], tags: ['local_experience'] },
      { id: 'central-market', rankScore: 82, categories: ['market'], tags: ['culture'] },
      { id: 'batu-caves', rankScore: 81, categories: ['religious'], tags: ['culture'] },
    ]
    const culture = [
      { id: 'merdeka', rankScore: 80, categories: ['historic'], tags: ['culture'] },
      { id: 'masjid', rankScore: 80, categories: ['religious'], tags: ['culture'] },
      { id: 'iamm', rankScore: 80, categories: ['museum'], tags: ['culture'] },
      { id: 'thean-hou', rankScore: 80, categories: ['religious'], tags: ['culture'] },
      { id: 'batu-caves', rankScore: 80, categories: ['religious'], tags: ['culture'] },
      { id: 'central-market', rankScore: 80, categories: ['market'], tags: ['culture'] },
    ]

    const firstTimeRanked = rankCandidatesForHotelArea(firstTime, 'klcc')
    expect(firstTimeRanked[0].id).toBe('petronas')
    expect(firstTimeRanked).toHaveLength(4)
    expect(firstTimeRanked.map(({ id }) => id)).toContain('batu-caves')
    const cultureRanked = rankCandidatesForHotelArea(culture, 'kl_sentral')
    expect(cultureRanked).toHaveLength(6)
    expect(cultureRanked.slice(0, 3).map(({ id }) => id)).toEqual(
      expect.arrayContaining(['iamm', 'masjid', 'thean-hou'])
    )
  })

  it('groups Bangkok and Kuala Lumpur candidates without special-casing names', () => {
    expect(bangkokAreaGroupForCandidate({ latitude: 13.7466, longitude: 100.5347 })).toBe('siam')
    expect(
      kualaLumpurAreaGroupForCandidate({
        categories: [],
        tags: [],
        latitude: 3.2379,
        longitude: 101.684,
      })
    ).toBe('greater_kl_excursion')
    expect(
      kualaLumpurAreaGroupForCandidate({
        categories: [],
        tags: ['lake-gardens-titiwangsa'],
        latitude: 3.1478,
        longitude: 101.6953,
      })
    ).toBe('lake_gardens_titiwangsa')
  })

  it('uses airport-specific modeled timing while preserving Phu Quoc timing', async () => {
    const provider = new MockFlightProvider()
    const bangkok = await provider.searchFlights(flightInput('KUL', 'BKK', 'Bangkok'))
    const selection = createMockTripTravelSelection({
      selectedOutboundFlight: bangkok.outboundOptions[0],
      selectedReturnFlight: bangkok.returnOptions[0],
      selectedHotel: null,
      travellerCount: 3,
      roomCount: 1,
      departureDate: '2026-10-08',
      returnDate: '2026-10-11',
      originAirportCode: 'KUL',
      destinationAirportCode: 'BKK',
      travelCurrency: 'MYR',
    })
    const timing = buildTravelTimingConstraints(selection)

    expect(timing.dayOne.assumptions).toContain('60 minutes modeled airport transfer estimate')
    expect(timing.finalDay.assumptions).toContain('60 minutes modeled airport transfer estimate')
  })

  it('resolves currency from the origin and never from the destination', () => {
    expect(resolveTravelCurrency({ originAirportCode: 'KUL' })).toEqual({
      currency: 'MYR',
      source: 'ORIGIN_DEFAULT',
    })
    expect(
      resolveTravelCurrency({ originAirportCode: 'KUL', originCountry: 'Thailand' }).currency
    ).toBe('MYR')
    expect(resolveTravelCurrency({ originAirportCode: 'BKK' }).currency).toBe('THB')
    expect(resolveTravelCurrency({ originAirportCode: 'ZZZ' }).currency).toBe('USD')
  })

  it('keeps hotel-area preference additive rather than exclusionary', () => {
    const batuCaves = { rankScore: 75, categories: ['religious'], tags: ['culture'] }
    expect(hotelAreaPreferenceScore(batuCaves, 'klcc').score).toBeGreaterThanOrEqual(0)
    expect(rankCandidatesForHotelArea([batuCaves], 'klcc')).toHaveLength(1)
  })
})
