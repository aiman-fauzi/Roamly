import { describe, expect, it } from 'vitest'

import { travelSelectionSaveSchema } from '@/lib/validations/travelOfferValidation'
import { buildSelfArrivalTimingConstraints } from '@/services/travel/planning/travelTiming'

const selfArrivalSelection = {
  arrivalMode: 'self_arrival' as const,
  tripStartDate: '2026-09-12',
  tripEndDate: '2026-09-15',
  expectedArrivalTime: '18:30',
  expectedDepartureTime: '11:00',
  travellers: 2,
  rooms: 1,
  currency: 'MYR',
  selectedHotelId: 'hotel-1',
  expectedVersion: 0,
}

describe('self-arrival travel contract', () => {
  it('rejects flight identifiers in a self-arrival selection', () => {
    const result = travelSelectionSaveSchema.safeParse({
      ...selfArrivalSelection,
      selectedOutboundFlightId: 'outbound-1',
      selectedReturnFlightId: 'return-1',
    })

    expect(result.success).toBe(false)
  })

  it('uses conservative timing defaults without claiming a transport schedule', () => {
    const timing = buildSelfArrivalTimingConstraints({
      tripStartDate: '2026-09-12',
      tripEndDate: '2026-09-15',
    })

    expect(timing.dayOne).toMatchObject({
      arrivalAt: '2026-09-12T15:00:00.000Z',
      usableStartAt: '2026-09-12T16:00:00.000Z',
      recommendation: 'half_day_nearby',
    })
    expect(timing.finalDay).toMatchObject({
      departureAt: '2026-09-15T12:00:00.000Z',
      latestHotelDepartureAt: '2026-09-15T11:00:00.000Z',
      recommendation: 'nearby_morning_activity',
    })
    expect(timing.dayOne.assumptions).toContain('Conservative self-arrival default of 15:00')
    expect(timing.finalDay.assumptions).toContain('Conservative self-departure default of 12:00')
  })
})
