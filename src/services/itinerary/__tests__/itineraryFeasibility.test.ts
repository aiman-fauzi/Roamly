import { describe, expect, it } from 'vitest'

import {
  ItineraryCandidateValidationError,
  validateItineraryCandidateContract,
} from '@/services/destinations/itineraryValidation'
import type {
  GeminiDestinationCandidateContext,
  GeminiDestinationContext,
} from '@/services/destinations/types'
import { validateAndRepairItineraryFeasibility } from '@/services/itinerary/itineraryFeasibility'
import type { ItineraryTravelContext } from '@/services/travel/planning/liveTravelContext'
import type { Itinerary, ItineraryItem } from '@/types/itinerary'

const ids = {
  intense: 'ATTRACTION:11111111-1111-4111-8111-111111111111',
  light: 'ATTRACTION:22222222-2222-4222-8222-222222222222',
  culture: 'ATTRACTION:33333333-3333-4333-8333-333333333333',
}

function candidate(
  id: string,
  name: string,
  categories: string[]
): GeminiDestinationCandidateContext {
  return {
    id,
    type: 'ATTRACTION',
    name,
    latitude: 3.15,
    longitude: 101.71,
    address: 'KLCC',
    categories,
    tags: categories,
    openingHours: [],
    openingHoursStatus: 'UNKNOWN',
    ticketPrices: [],
    ticketPriceStatus: 'UNKNOWN',
    priceConfidence: 'PRICE_UNKNOWN',
    openingHoursKnown: false,
    officialUrlStatus: 'UNKNOWN',
    source: 'test',
    factualCompletenessScore: 0,
    staleFactCount: 0,
    factualStatus: 'UNKNOWN',
    factSourceSummary: [],
    rankScore: 100,
    rankReasons: [],
    enrichmentState: 'SOURCE_ONLY',
  }
}

const candidates = [
  candidate(ids.intense, 'Theme park', ['theme_park']),
  candidate(ids.light, 'Night market', ['night_market', 'food']),
  candidate(ids.culture, 'Culture walk', ['culture']),
]

function item(
  candidateId: string,
  time: string,
  durationMinutes = 90,
  locked = false
): ItineraryItem {
  const match = candidates.find((entry) => entry.id === candidateId)!
  return {
    itemId: candidateId,
    candidateId,
    time,
    title: match.name,
    description: 'Test activity',
    location: 'KLCC',
    latitude: match.latitude,
    longitude: match.longitude,
    transport: 'Walk',
    estimatedDuration: `${durationMinutes} min`,
    durationMinutes,
    reason: 'Test reason',
    estimatedCostLocal: 0,
    estimatedCostUserCurrency: 0,
    currencyLocal: 'MYR',
    currencyUser: 'MYR',
    priceConfidence: 'PRICE_UNKNOWN',
    category: match.categories[0],
    areaGroup: 'klcc',
    locked,
    tips: [],
  }
}

function itinerary(dayItems: ItineraryItem[][]): Itinerary {
  return {
    title: 'Feasibility test',
    summary: 'Test itinerary',
    currencyLocal: 'MYR',
    currencyUser: 'MYR',
    exchangeRate: {
      baseCurrency: 'MYR',
      quoteCurrency: 'MYR',
      rate: 1,
      source: 'same_currency',
      fetchedAt: '2026-08-10T00:00:00.000Z',
      fromCache: false,
    },
    budget: {
      totalBudgetUserCurrency: 1000,
      estimatedTotalLocal: 0,
      estimatedTotalUserCurrency: 0,
      remainingBudgetUserCurrency: 1000,
      isBudgetExceeded: false,
    },
    days: dayItems.map((items, index) => ({
      dayNumber: index + 1,
      theme: 'Test',
      morning: items.filter((entry) => entry.time < '12:00'),
      afternoon: items.filter((entry) => entry.time >= '12:00' && entry.time < '17:00'),
      evening: items.filter((entry) => entry.time >= '17:00'),
      dailyTotalLocal: 0,
      dailyTotalUserCurrency: 0,
      notes: [],
    })),
    roadmap: [],
  }
}

function context(
  input: {
    arrival?: ItineraryTravelContext['arrivalTiming']['recommendation']
    departure?: ItineraryTravelContext['departureTiming']['recommendation']
    usable?: string
    cutoff?: string
    areaGroups?: Partial<Record<string, ItineraryTravelContext['hotelArea']>>
  } = {}
): ItineraryTravelContext {
  return {
    arrivalMode: 'self_arrival',
    outboundFlight: null,
    returnFlight: null,
    hotel: {} as ItineraryTravelContext['hotel'],
    arrivalTiming: {
      arrivalAt: '2026-10-08T19:00:00.000Z',
      usableDayStart: input.usable ?? '2026-10-08T20:00:00.000Z',
      recommendation: input.arrival ?? 'light_evening',
    },
    departureTiming: {
      departureAt: '2026-10-10T12:00:00.000Z',
      latestHotelDeparture: input.cutoff ?? '2026-10-10T11:00:00.000Z',
      recommendation: input.departure ?? 'nearby_morning_activity',
    },
    hotelArea: 'klcc',
    hotelCoordinates: { latitude: 3.15, longitude: 101.71 },
    timing: {} as ItineraryTravelContext['timing'],
    budget: {} as ItineraryTravelContext['budget'],
    planningPreview: {
      status: 'planning_preview',
      strictCandidateIds: true,
      rankedRecommendations: candidates.map((entry) => ({
        candidateId: entry.id,
        name: entry.name,
        categories: entry.categories,
        areaGroup: input.areaGroups?.[entry.id] ?? 'klcc',
        adjustedRankScore: entry.rankScore,
      })),
      arrivalDayRecommendations: [],
      fullDayCandidateGroups: [],
      finalDayRecommendations: [],
    },
    dataStatus: 'mock',
  }
}

describe('itinerary feasibility validation and repair', () => {
  it('repairs a late-arrival normal schedule by moving unlocked items', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[item(ids.intense, '09:00', 300)], [], []]),
      travelContext: context(),
      candidates,
    })
    expect(result.status).toBe('repaired')
    expect(result.repairs).toContainEqual({ action: 'move', reason: 'ARRIVAL_BEFORE_USABLE_START' })
    expect(result.itinerary.days[0].morning).toHaveLength(0)
    expect(result.itinerary.days[1].morning).toHaveLength(1)
    expect(result.itinerary.roadmap[1]).toMatchObject({
      dayNumber: 2,
      items: [expect.objectContaining({ label: candidates[0].name, time: '09:00' })],
    })
  })

  it('removes all activities from an arrival-only day when no compatible day exists', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[item(ids.light, '21:00')]]),
      travelContext: context({ arrival: 'arrival_only', departure: 'no_activity' }),
      candidates,
    })
    expect(result.status).toBe('repaired')
    expect(result.repairs.some((repair) => repair.action === 'remove')).toBe(true)
    expect(result.itinerary.days[0].evening).toHaveLength(0)
  })

  it('accepts one light nearby evening item after the usable start', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[item(ids.light, '20:30')], [], []]),
      travelContext: context(),
      candidates,
    })
    expect(result.status).toBe('valid')
  })

  it('removes activity after an early final-day cutoff', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[], [item(ids.light, '10:30', 90)]]),
      travelContext: context({
        arrival: 'normal_day',
        departure: 'no_activity',
        cutoff: '2026-10-10T08:00:00.000Z',
      }),
      candidates,
    })
    expect(result.status).toBe('repaired')
    expect(result.itinerary.days[1].morning).toHaveLength(0)
  })

  it('accepts a normal final day before a late cutoff', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[], [item(ids.culture, '14:00', 120)]]),
      travelContext: context({
        arrival: 'normal_day',
        departure: 'normal_day',
        cutoff: '2026-10-10T19:00:00.000Z',
      }),
      candidates,
    })
    expect(result.status).toBe('valid')
  })

  it('removes a Greater KL excursion that is mixed with a central KL day', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([
        [item(ids.intense, '09:00', 90), item(ids.culture, '14:00', 90)],
        [],
      ]),
      travelContext: context({
        arrival: 'normal_day',
        departure: 'normal_day',
        usable: '2026-10-08T08:00:00.000Z',
        areaGroups: { [ids.intense]: 'greater_kl_excursion', [ids.culture]: 'klcc' },
      }),
      candidates,
    })

    expect(result.status).toBe('repaired')
    expect(result.repairs).toContainEqual({ action: 'remove', reason: 'EXCURSION_MIXED_WITH_OTHER_AREA' })
    expect(result.itinerary.days[0].morning).toEqual([])
    expect(result.itinerary.days[0].afternoon.map((entry) => entry.candidateId)).toEqual([ids.culture])
  })

  it('uses a strict unused candidate for deterministic replacement', () => {
    const result = validateAndRepairItineraryFeasibility({
      itinerary: itinerary([[item(ids.intense, '20:30', 300)], []]),
      travelContext: context({ departure: 'normal_day' }),
      candidates,
    })
    expect(result.status).toBe('repaired')
    expect(result.repairs.some((repair) => repair.action === 'replace')).toBe(true)
    expect(result.itinerary.days[0].evening[0].candidateId).toBe(ids.light)
  })

  it('preserves an infeasible locked item and reports the itinerary as unrepairable', () => {
    const original = itinerary([[item(ids.intense, '09:00', 300, true)], [], []])
    const result = validateAndRepairItineraryFeasibility({
      itinerary: original,
      travelContext: context(),
      candidates,
    })
    expect(result.status).toBe('unrepairable')
    expect(result.itinerary).toEqual(original)
    expect(result.repairs).toEqual([])
  })

  it('leaves the current itinerary unchanged when repair is impossible', () => {
    const original = itinerary([[item(ids.light, '09:00', 90, true)]])
    const result = validateAndRepairItineraryFeasibility({
      itinerary: original,
      travelContext: context({ arrival: 'arrival_only', departure: 'no_activity' }),
      candidates,
    })
    expect(result.status).toBe('unrepairable')
    expect(result.itinerary).toEqual(original)
  })

  it('still rejects unsupported candidate IDs before feasibility repair', () => {
    const document = itinerary([
      [
        {
          ...item(ids.light, '20:30'),
          candidateId: 'ATTRACTION:99999999-9999-4999-8999-999999999999',
        },
      ],
    ])
    const destinationContext = {
      candidates,
    } as GeminiDestinationContext
    expect(() =>
      validateItineraryCandidateContract(document, destinationContext, { durationDays: 1 })
    ).toThrow(ItineraryCandidateValidationError)
  })
})
