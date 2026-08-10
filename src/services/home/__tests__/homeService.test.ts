import { describe, expect, it, vi } from 'vitest'

import {
  resolveSupportedDestination,
  searchSupportedDestinations,
} from '@/services/destinations/supportedDestinations'
import { HomeService } from '@/services/home/homeService'
import { deriveTripReadiness } from '@/services/home/tripReadiness'

describe('supported destination discovery', () => {
  it.each([
    ['KL', 'kuala-lumpur'],
    ['KUL', 'kuala-lumpur'],
    ['Krung Thep', 'bangkok'],
    ['PQC', 'phu-quoc'],
  ])('resolves %s to the reviewed destination %s', (query, slug) => {
    expect(resolveSupportedDestination(query)?.slug).toBe(slug)
  })

  it('returns only reviewed destinations for partial searches', () => {
    expect(searchSupportedDestinations('phu')).toEqual([
      expect.objectContaining({ slug: 'phu-quoc' }),
    ])
    expect(searchSupportedDestinations('singapore')).toEqual([])
  })
})

describe('HomeService', () => {
  it('scopes trip loading to the authenticated user and derives the next action', async () => {
    const getTrips = vi.fn().mockResolvedValue([
      {
        id: 'trip-1',
        userId: 'user-1',
        title: 'Bangkok draft',
        status: 'DRAFT',
        itineraryJson: null,
        createdAt: new Date('2026-08-01T00:00:00.000Z'),
        updatedAt: new Date('2026-08-10T00:00:00.000Z'),
        preferenceSet: {
          destination: 'Bangkok',
          durationDays: 4,
          budget: 2400,
          groupSize: 2,
        },
        travelProfile: null,
      },
    ])
    const service = new HomeService({ getTrips })

    const result = await service.getForUser('user-1')

    expect(getTrips).toHaveBeenCalledWith('user-1')
    expect(result.activeTrip).toMatchObject({
      id: 'trip-1',
      destination: 'Bangkok',
      readiness: { stage: 'travel_details', label: 'Add travel details' },
    })
  })

  it('does not require flight identifiers for a reviewed self-arrival trip', () => {
    const readiness = deriveTripReadiness({
      id: 'trip-1',
      status: 'DRAFT',
      itineraryJson: null,
      preferenceSet: { destination: 'Kuala Lumpur', durationDays: 3, budget: 1800 },
      travelProfile: {
        arrivalMode: 'SELF_ARRIVAL',
        departureDate: new Date('2026-09-01T00:00:00.000Z'),
        returnDate: new Date('2026-09-03T00:00:00.000Z'),
        originAirportCode: null,
        destinationAirportCode: null,
        selectedOutboundFlightId: null,
        selectedReturnFlightId: null,
        selectedHotelId: 'hotel-1',
        selectionReviewedAt: new Date('2026-08-10T00:00:00.000Z'),
      },
    })

    expect(readiness).toMatchObject({ stage: 'itinerary', label: 'Generate itinerary' })
  })
})
