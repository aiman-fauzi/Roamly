import { describe, expect, it, vi } from 'vitest'

import { TripTravelProfileService } from '@/services/travel/profile/tripTravelProfileService'

const baseProfile = {
  id: 'profile-1',
  tripId: 'trip-1',
  arrivalMode: 'FLIGHT',
  originCity: 'Kuala Lumpur',
  originCountry: 'Malaysia',
  originAirportCode: 'KUL',
  destinationAirportCode: 'KIX',
  departureDate: new Date('2026-09-01T00:00:00.000Z'),
  returnDate: new Date('2026-09-05T00:00:00.000Z'),
  expectedArrivalTime: null,
  expectedDepartureTime: null,
  adults: 2,
  children: 0,
  infants: 0,
  rooms: 1,
  cabinClass: 'ECONOMY',
  nonStopOnly: false,
  currency: 'MYR',
  flightSelectionStrategy: 'BEST_VALUE',
  hotelSelectionStrategy: 'BEST_VALUE',
  selectedOutboundFlightId: null,
  selectedReturnFlightId: null,
  selectedHotelId: null,
  selectionFingerprint: null,
  selectionFingerprintVersion: null,
  selectionProvider: null,
  selectionReviewedAt: null,
  selectionVersion: 0,
  createdAt: new Date('2026-08-05T00:00:00.000Z'),
  updatedAt: new Date('2026-08-05T00:00:00.000Z'),
}

describe('TripTravelProfileService', () => {
  it('serializes missing required fields and profile currency fallback', async () => {
    const db = {
      tripTravelProfile: {
        findUnique: vi
          .fn()
          .mockResolvedValue({ ...baseProfile, currency: null, originAirportCode: null }),
      },
      tripFlightSelection: { findFirst: vi.fn().mockResolvedValue(null) },
      tripHotelSelection: { findFirst: vi.fn().mockResolvedValue(null) },
    }
    const service = new TripTravelProfileService({
      db: db as never,
      getPreferredCurrency: vi.fn().mockResolvedValue('MYR'),
    })

    const result = await service.getForTrip({ tripId: 'trip-1', userId: 'user-1' })

    expect(result.travelProfile).toMatchObject({
      currency: 'MYR',
      currencySource: 'PROFILE',
      departureDate: '2026-09-01',
    })
    expect(result.readiness).toMatchObject({
      planningStatus: 'ACTION_REQUIRED',
      missingRequiredFields: ['originAirportCode'],
      canSearchOffers: false,
    })
  })

  it('invalidates incompatible current selections and current budget when critical fields change', async () => {
    const tx = {
      tripFlightSelection: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      tripHotelSelection: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      tripBudgetSnapshot: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      tripTravelProfile: {
        upsert: vi.fn().mockResolvedValue({
          ...baseProfile,
          originAirportCode: 'SIN',
          updatedAt: new Date('2026-08-05T00:01:00.000Z'),
        }),
      },
    }
    const db = {
      tripTravelProfile: { findUnique: vi.fn().mockResolvedValue(baseProfile) },
      tripFlightSelection: { findFirst: vi.fn().mockResolvedValue(null) },
      tripHotelSelection: { findFirst: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(async (callback) => callback(tx)),
    }
    const service = new TripTravelProfileService({
      db: db as never,
      getPreferredCurrency: vi.fn().mockResolvedValue('MYR'),
    })

    const result = await service.upsert({
      tripId: 'trip-1',
      userId: 'user-1',
      data: { originAirportCode: 'SIN' },
    })

    expect(tx.tripFlightSelection.updateMany).toHaveBeenCalledWith({
      where: { tripId: 'trip-1', status: 'SELECTED' },
      data: { status: 'INVALIDATED' },
    })
    expect(tx.tripHotelSelection.updateMany).not.toHaveBeenCalled()
    expect(tx.tripBudgetSnapshot.updateMany).toHaveBeenCalledWith({
      where: { tripId: 'trip-1', status: 'CURRENT' },
      data: { status: 'STALE' },
    })
    expect(result.invalidated).toEqual(['flightSelection', 'budgetSnapshot'])
    expect(result.travelProfile.originAirportCode).toBe('SIN')
  })

  it('invalidates flight state when changing from flight to self-arrival', async () => {
    const existing = {
      ...baseProfile,
      selectedOutboundFlightId: 'outbound-1',
      selectedReturnFlightId: 'return-1',
      selectedHotelId: 'hotel-1',
      selectionFingerprint: 'fingerprint-1',
      selectionFingerprintVersion: 1,
      selectionProvider: 'mock',
      selectionReviewedAt: new Date('2026-08-05T00:00:00.000Z'),
    }
    const tx = {
      tripFlightSelection: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      tripHotelSelection: { updateMany: vi.fn().mockResolvedValue({ count: 0 }) },
      tripBudgetSnapshot: { updateMany: vi.fn().mockResolvedValue({ count: 1 }) },
      tripTravelProfile: {
        upsert: vi.fn().mockResolvedValue({
          ...existing,
          arrivalMode: 'SELF_ARRIVAL',
          selectedOutboundFlightId: null,
          selectedReturnFlightId: null,
          selectionFingerprint: null,
        }),
      },
    }
    const db = {
      tripTravelProfile: { findUnique: vi.fn().mockResolvedValue(existing) },
      tripFlightSelection: { findFirst: vi.fn().mockResolvedValue(null) },
      tripHotelSelection: { findFirst: vi.fn().mockResolvedValue(null) },
      $transaction: vi.fn(async (callback) => callback(tx)),
    }
    const service = new TripTravelProfileService({
      db: db as never,
      getPreferredCurrency: vi.fn().mockResolvedValue('MYR'),
    })

    const result = await service.upsert({
      tripId: 'trip-1',
      userId: 'user-1',
      data: { arrivalMode: 'self_arrival' },
    })

    expect(tx.tripFlightSelection.updateMany).toHaveBeenCalled()
    expect(tx.tripTravelProfile.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: expect.objectContaining({
          arrivalMode: 'SELF_ARRIVAL',
          selectedOutboundFlightId: null,
          selectedReturnFlightId: null,
          selectionFingerprint: null,
        }),
      })
    )
    expect(result.invalidated).toEqual(
      expect.arrayContaining(['flightSelection', 'budgetSnapshot'])
    )
  })

  it('requires flight details when changing from self-arrival back to flight', async () => {
    const service = new TripTravelProfileService({
      db: {
        tripTravelProfile: {
          findUnique: vi.fn().mockResolvedValue({
            ...baseProfile,
            arrivalMode: 'SELF_ARRIVAL',
            originAirportCode: null,
            destinationAirportCode: null,
          }),
        },
      } as never,
      getPreferredCurrency: vi.fn().mockResolvedValue('MYR'),
    })

    await expect(
      service.upsert({
        tripId: 'trip-1',
        userId: 'user-1',
        data: { arrivalMode: 'flight' },
      })
    ).rejects.toMatchObject({
      code: 'INVALID_TRAVEL_PROFILE',
      details: {
        issues: expect.arrayContaining([
          'origin airport is required for flight arrival',
          'destination airport is required for flight arrival',
        ]),
      },
    })
  })
})
