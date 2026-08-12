import { TripStatus } from '@prisma/client'
import { describe, expect, it, vi } from 'vitest'

import type { GenerateItineraryRequest, GenerateItineraryResponse } from '@/ai/types'
import type {
  DestinationRetrievalResult,
  RankedDestinationCandidate,
} from '@/services/destinations/types'
import {
  MockFlightOfferProvider,
  MockHotelOfferProvider,
} from '@/services/travel/offers/mockProviders'
import { TravelOfferService } from '@/services/travel/offers/travelOfferService'
import { TripTravelPlanningService } from '@/services/travel/planning/tripTravelPlanningService'
import type { TravelPlanningError } from '@/services/travel/planning/tripTravelPlanningService'
import type { Itinerary } from '@/types/itinerary'

const trip = {
  id: 'trip-1',
  userId: 'user-1',
  title: 'KL planning test',
  status: TripStatus.DRAFT,
  itineraryJson: null,
  createdAt: new Date('2026-08-05T00:00:00.000Z'),
  updatedAt: new Date('2026-08-05T00:00:00.000Z'),
}

const preferences = {
  id: 'preferences-1',
  tripId: 'trip-1',
  destination: 'Kuala Lumpur',
  budget: 2000,
  durationDays: 2,
  groupSize: 2,
  travelStyles: ['cultural'],
  foodPreferences: ['local'],
  accommodationType: 'hotel',
  transportationPreference: 'public_transport',
  activityPreferences: ['heritage'],
  createdAt: new Date('2026-08-05T00:00:00.000Z'),
  updatedAt: new Date('2026-08-05T00:00:00.000Z'),
}

const candidate: RankedDestinationCandidate = {
  candidateId: 'ATTRACTION:central-market',
  id: 'central-market',
  entityType: 'ATTRACTION',
  entityTable: 'attractions',
  cityId: '11111111-1111-4111-8111-111111111111',
  cityName: 'Kuala Lumpur',
  citySlug: 'kuala-lumpur',
  countryName: 'Malaysia',
  countrySlug: 'malaysia',
  name: 'Central Market',
  slug: 'central-market',
  description: 'A heritage market.',
  address: 'Kuala Lumpur',
  latitude: 3.145,
  longitude: 101.695,
  websiteUrl: null,
  source: 'OPENSTREETMAP',
  sourceUrl: null,
  categories: ['culture'],
  tags: ['heritage'],
  openingHours: [],
  openingHoursStatus: 'UNKNOWN',
  priceLevel: null,
  ticketPrices: [{ amount: 10, currency: 'MYR', priceType: 'FIXED', audience: 'GENERAL' }],
  ticketPriceStatus: 'VERIFIED',
  priceConfidence: 'KNOWN_PRICE',
  currency: 'MYR',
  officialUrl: null,
  officialUrlStatus: 'UNKNOWN',
  durationMinutes: 90,
  lastVerifiedAt: new Date('2026-08-04T00:00:00.000Z'),
  openingHoursKnown: false,
  factualCompletenessScore: 80,
  staleFactCount: 0,
  factualStatus: 'UNKNOWN',
  factSourceSummary: [],
  enrichmentState: 'PARTIALLY_ENRICHED',
  enrichment: null,
  distanceFromCityCenterKm: 0.9,
  rankScore: 88,
  rankReasons: ['interest match'],
}

const retrieval: DestinationRetrievalResult = {
  cityId: '11111111-1111-4111-8111-111111111111',
  candidates: [candidate],
  clusters: [],
  nearestNeighbors: [],
}

const travelProfile = {
  id: 'travel-profile-1',
  tripId: 'trip-1',
  originCity: 'Bangkok',
  originCountry: 'Thailand',
  originAirportCode: 'BKK',
  destinationAirportCode: 'KUL',
  departureDate: new Date('2026-09-01T00:00:00.000Z'),
  returnDate: new Date('2026-09-03T00:00:00.000Z'),
  adults: 2,
  children: 0,
  infants: 0,
  rooms: 1,
  cabinClass: 'ECONOMY',
  nonStopOnly: false,
  currency: 'MYR',
  flightSelectionStrategy: 'BEST_VALUE',
  hotelSelectionStrategy: 'BEST_VALUE',
  createdAt: new Date('2026-08-05T00:00:00.000Z'),
  updatedAt: new Date('2026-08-05T00:00:00.000Z'),
}

function itinerary(
  request: GenerateItineraryRequest,
  overrides: Partial<Itinerary> = {}
): GenerateItineraryResponse {
  return {
    title: 'Kuala Lumpur with Travel Offers',
    summary: 'A grounded plan with selected mock offers.',
    selectedFlightOfferId: request.travelOffersContext?.selectedFlightOfferId,
    selectedHotelOfferId: request.travelOffersContext?.selectedHotelOfferId,
    currencyLocal: 'MYR',
    currencyUser: request.userCurrency,
    exchangeRate: {
      baseCurrency: 'MYR',
      quoteCurrency: request.userCurrency,
      rate: 1,
      source: 'same_currency',
      fetchedAt: '2026-08-05T00:00:00.000Z',
      fromCache: false,
    },
    budget: {
      totalBudgetUserCurrency: request.budget,
      estimatedTotalLocal: 10,
      estimatedTotalUserCurrency: 10,
      remainingBudgetUserCurrency: request.budget - 10,
      isBudgetExceeded: false,
    },
    days: [
      {
        dayNumber: 1,
        theme: 'Culture',
        morning: [
          {
            candidateId: 'ATTRACTION:central-market',
            time: '09:00',
            title: 'Central Market',
            description: 'Explore local culture.',
            location: 'Kuala Lumpur',
            latitude: 3.145,
            longitude: 101.695,
            transport: 'Walk',
            estimatedDuration: '90 minutes',
            durationMinutes: 90,
            reason: 'Matches heritage interests.',
            estimatedCostLocal: 10,
            estimatedCostUserCurrency: 10,
            currencyLocal: 'MYR',
            currencyUser: request.userCurrency,
            priceConfidence: 'KNOWN_PRICE',
            tips: [],
          },
        ],
        afternoon: [],
        evening: [],
        dailyTotalLocal: 10,
        dailyTotalUserCurrency: 10,
        notes: [],
      },
      {
        dayNumber: 2,
        theme: 'Departure',
        morning: [],
        afternoon: [],
        evening: [],
        dailyTotalLocal: 0,
        dailyTotalUserCurrency: 0,
        notes: [],
      },
    ],
    roadmap: [
      { dayNumber: 1, items: [{ label: 'Central Market', kind: 'activity', time: '09:00' }] },
    ],
    ...overrides,
  }
}

function createService(
  overrides: Partial<ConstructorParameters<typeof TripTravelPlanningService>[0]> = {}
) {
  const now = new Date('2026-08-05T00:00:00.000Z')
  const generateItinerary = vi.fn(async (request: GenerateItineraryRequest) => itinerary(request))
  const persistTrip = vi.fn().mockResolvedValue({
    ...trip,
    status: TripStatus.COMPLETE,
    itineraryJson: {},
  })
  const persistBudgetSnapshot = vi.fn().mockResolvedValue({
    id: 'budget-snapshot-1',
    tripId: 'trip-1',
    status: 'CURRENT',
    totalAmount: { amount: '2002.00', currency: 'MYR' },
    perPersonAmount: { amount: '1001.00', currency: 'MYR' },
  })

  return {
    generateItinerary,
    persistTrip,
    service: new TripTravelPlanningService({
      getTrip: vi.fn().mockResolvedValue(trip),
      getPreferenceSet: vi.fn().mockResolvedValue(preferences),
      getProfile: vi.fn().mockResolvedValue({
        profileComplete: true,
        preferredCurrency: 'MYR',
        travelInterests: ['culture'],
        preferredLanguage: 'en',
      }),
      resolveCity: vi.fn().mockResolvedValue({
        id: '11111111-1111-4111-8111-111111111111',
        name: 'Kuala Lumpur',
        slug: 'kuala-lumpur',
        countryName: 'Malaysia',
        countrySlug: 'malaysia',
        currencyCode: 'MYR',
      }),
      retrieveDestinations: vi.fn().mockResolvedValue(retrieval),
      resolveExchangeRate: vi.fn(async ({ baseCurrency, quoteCurrency }) => ({
        baseCurrency,
        quoteCurrency,
        rate: baseCurrency === quoteCurrency ? 1 : 4.7,
        source: baseCurrency === quoteCurrency ? 'same_currency' : 'test',
        fetchedAt: now,
        fromCache: false,
      })),
      getTravelProfile: vi.fn().mockResolvedValue(travelProfile),
      getCurrentFlightSelection: vi.fn().mockResolvedValue(null),
      getCurrentHotelSelection: vi.fn().mockResolvedValue(null),
      persistBudgetSnapshot,
      travelOfferService: new TravelOfferService({
        flightProvider: new MockFlightOfferProvider(() => now),
        hotelProvider: new MockHotelOfferProvider(() => now),
        now: () => now,
      }),
      generateItinerary,
      persistTrip,
      ...overrides,
    }),
  }
}

describe('TripTravelPlanningService', () => {
  it('builds a self-arrival preview without searching or selecting flights', async () => {
    const flightSearch = vi.spyOn(MockFlightOfferProvider.prototype, 'searchFlights')
    const { service, generateItinerary } = createService({
      getTravelProfile: vi.fn().mockResolvedValue({
        ...travelProfile,
        arrivalMode: 'SELF_ARRIVAL',
        originAirportCode: null,
        destinationAirportCode: null,
        departureDate: new Date('2026-09-01T00:00:00.000Z'),
        returnDate: new Date('2026-09-03T00:00:00.000Z'),
        expectedArrivalTime: '16:00',
        expectedDepartureTime: '12:00',
      }) as never,
    })

    const result = await service.previewBudget({
      tripId: 'trip-1',
      userId: 'user-1',
      input: { arrivalMode: 'self_arrival', persist: false },
    })

    expect(flightSearch).not.toHaveBeenCalled()
    expect(result.flightSearch).toBeNull()
    expect(result.selectedFlightOffer).toBeNull()
    expect(result.summary).toMatchObject({
      arrivalMode: 'self_arrival',
      flightOffersReturned: 0,
      flightSelectionSource: 'NOT_REQUIRED',
    })
    expect(result.budgetSummary.flight.status).toBe('NOT_INCLUDED')
    expect(result.itineraryTravelContext.arrivalMode).toBe('self_arrival')
    expect(generateItinerary).not.toHaveBeenCalled()
    flightSearch.mockRestore()
  })

  it('runs a full mocked orchestration and persists only validated output', async () => {
    const { service, persistTrip, generateItinerary } = createService()

    const result = await service.plan({
      tripId: 'trip-1',
      userId: 'user-1',
      input: {
        persist: true,
        simulationMode: 'NORMAL',
        maxCandidates: 1,
      },
    })

    expect(result.flightSearch?.offers).toHaveLength(9)
    expect(result.hotelSearch.offers).toHaveLength(6)
    expect(result.selectedFlightOffer?.mockFlightPair).toMatchObject({
      outbound: {
        originAirportCode: 'BKK',
        destinationAirportCode: 'KUL',
      },
      return: {
        originAirportCode: 'KUL',
        destinationAirportCode: 'BKK',
      },
    })
    expect(result.selectedHotelOffer.mockHotel).toMatchObject({
      area: expect.any(String),
      nights: 2,
    })
    expect(result.itineraryTravelContext).toMatchObject({
      dataStatus: 'mock',
      budget: expect.objectContaining({
        currency: 'MYR',
        attractions: expect.objectContaining({ status: 'mock_estimate' }),
      }),
      planningPreview: expect.objectContaining({
        status: 'planning_preview',
      }),
    })
    expect(result.summary).toMatchObject({
      flightOffersReturned: 9,
      hotelOffersReturned: 6,
      selectedFlightOfferId: result.selectedFlightOffer?.id,
      selectedHotelOfferId: result.selectedHotelOffer.id,
      flightSelectionSource: 'SYSTEM_RECOMMENDED',
      hotelSelectionSource: 'SYSTEM_RECOMMENDED',
      knownAttractionCost: { amount: '20.00', currency: 'MYR' },
      wholeTripTotal: { amount: '2680.70', currency: 'MYR' },
      perPersonTotal: { amount: '1340.35', currency: 'MYR' },
      candidatesSentToGemini: 1,
      validItineraryItems: 1,
      validationStatus: 'PASSED',
      persisted: true,
    })
    expect(result.itinerary.selectedFlightOfferId).toBe(result.selectedFlightOffer?.id)
    expect(result.itinerary.selectedHotelOfferId).toBe(result.selectedHotelOffer.id)
    expect(result.budgetSnapshot?.id).toBe('budget-snapshot-1')
    expect(generateItinerary).toHaveBeenCalledWith(
      expect.objectContaining({
        budget: 9_400,
        userCurrency: 'MYR',
        travelOffersContext: expect.objectContaining({
          selectedFlightOfferId: result.selectedFlightOffer?.id,
          selectedHotelOfferId: result.selectedHotelOffer.id,
        }),
        budgetSummary: expect.objectContaining({
          total: expect.objectContaining({
            amount: { amount: '2680.70', currency: 'MYR' },
          }),
        }),
      })
    )
    expect(JSON.stringify(generateItinerary.mock.calls[0][0].travelOffersContext)).not.toContain(
      'providerOfferId'
    )
    expect(persistTrip).toHaveBeenCalledTimes(1)
  })

  it('rejects unknown selected offer IDs before calling Gemini', async () => {
    const { service, persistTrip, generateItinerary } = createService()

    await expect(
      service.plan({
        tripId: 'trip-1',
        userId: 'user-1',
        input: {
          originAirportCode: 'BKK',
          departureDate: '2026-09-01',
          adults: 2,
          rooms: 1,
          currency: 'MYR',
          cabinClass: 'ECONOMY',
          selectedFlightOfferId: 'missing-flight-offer',
          persist: true,
        },
      })
    ).rejects.toMatchObject({
      code: 'UNKNOWN_FLIGHT_OFFER_ID',
      status: 422,
      details: expect.objectContaining({
        recoverable: true,
        category: 'INVALID_SELECTION',
      }),
    } satisfies Partial<TravelPlanningError>)

    expect(generateItinerary).not.toHaveBeenCalled()
    expect(persistTrip).not.toHaveBeenCalled()
  })

  it('rejects unknown selected hotel IDs before calling Gemini', async () => {
    const { service, persistTrip, generateItinerary } = createService()

    await expect(
      service.plan({
        tripId: 'trip-1',
        userId: 'user-1',
        input: {
          originAirportCode: 'BKK',
          departureDate: '2026-09-01',
          adults: 2,
          rooms: 1,
          currency: 'MYR',
          cabinClass: 'ECONOMY',
          selectedHotelOfferId: 'missing-hotel-offer',
          persist: true,
        },
      })
    ).rejects.toMatchObject({
      code: 'UNKNOWN_HOTEL_OFFER_ID',
      status: 422,
      details: expect.objectContaining({
        recoverable: true,
        category: 'INVALID_SELECTION',
      }),
    } satisfies Partial<TravelPlanningError>)

    expect(generateItinerary).not.toHaveBeenCalled()
    expect(persistTrip).not.toHaveBeenCalled()
  })

  it('rejects hotel searches when room capacity cannot support travellers', async () => {
    const { service, persistTrip, generateItinerary } = createService()

    await expect(
      service.plan({
        tripId: 'trip-1',
        userId: 'user-1',
        input: {
          originAirportCode: 'BKK',
          departureDate: '2026-09-01',
          adults: 5,
          rooms: 1,
          currency: 'MYR',
          cabinClass: 'ECONOMY',
          persist: true,
        },
      })
    ).rejects.toMatchObject({
      code: 'HOTEL_OFFERS_UNAVAILABLE',
      status: 404,
      details: expect.objectContaining({
        recoverable: true,
        category: 'NO_RESULTS',
      }),
    } satisfies Partial<TravelPlanningError>)

    expect(generateItinerary).not.toHaveBeenCalled()
    expect(persistTrip).not.toHaveBeenCalled()
  })

  it('categorizes provider rate limits and preserves previous itinerary state', async () => {
    const existingTrip = {
      ...trip,
      itineraryJson: { title: 'Existing plan' },
      status: TripStatus.COMPLETE,
    }
    const { service, persistTrip, generateItinerary } = createService({
      getTrip: vi.fn().mockResolvedValue(existingTrip),
    })

    await expect(
      service.plan({
        tripId: 'trip-1',
        userId: 'user-1',
        input: {
          originAirportCode: 'BKK',
          departureDate: '2026-09-01',
          adults: 2,
          rooms: 1,
          currency: 'MYR',
          cabinClass: 'ECONOMY',
          simulationMode: 'RATE_LIMITED',
          persist: true,
        },
      })
    ).rejects.toMatchObject({
      code: 'FLIGHT_OFFERS_UNAVAILABLE',
      status: 429,
      details: expect.objectContaining({
        category: 'RATE_LIMITED',
        previousItineraryPreserved: true,
      }),
    } satisfies Partial<TravelPlanningError>)

    expect(generateItinerary).not.toHaveBeenCalled()
    expect(persistTrip).not.toHaveBeenCalled()
  })

  it('rejects unsupported offer IDs returned by Gemini before persistence', async () => {
    const existingTrip = {
      ...trip,
      itineraryJson: { title: 'Existing plan' },
      status: TripStatus.COMPLETE,
    }
    const generateItinerary = vi.fn(async (request: GenerateItineraryRequest) =>
      itinerary(request, { selectedFlightOfferId: 'flight-offer-from-nowhere' })
    )
    const { service, persistTrip } = createService({
      getTrip: vi.fn().mockResolvedValue(existingTrip),
      generateItinerary,
    })

    await expect(
      service.plan({
        tripId: 'trip-1',
        userId: 'user-1',
        input: {
          originAirportCode: 'BKK',
          departureDate: '2026-09-01',
          adults: 2,
          rooms: 1,
          currency: 'MYR',
          cabinClass: 'ECONOMY',
          persist: true,
        },
      })
    ).rejects.toMatchObject({
      code: 'AI_TRAVEL_OFFER_CONTRACT_VIOLATION',
      status: 422,
      details: expect.objectContaining({
        category: 'AI_TRAVEL_OFFER_CONTRACT_VIOLATION',
        previousItineraryPreserved: true,
      }),
    } satisfies Partial<TravelPlanningError>)

    expect(persistTrip).not.toHaveBeenCalled()
  })
})
