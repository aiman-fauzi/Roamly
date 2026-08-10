import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import {
  ArrivalDayNotice,
  DepartureDayNotice,
} from '@/components/features/travel/TravelTimingNotice'
import type { TravelTimingConstraints } from '@/services/travel/planning/travelTiming'

const timing = {
  dayOne: {
    arrivalAt: null,
    usableStartAt: '2026-09-12T16:00:00.000Z',
    usableStartTime: '16:00',
    lateArrival: false,
    recommendation: 'half_day_nearby',
    assumptions: [],
  },
  finalDay: {
    departureAt: null,
    latestHotelDepartureAt: '2026-09-14T11:00:00.000Z',
    latestHotelDepartureTime: '11:00',
    earlyDeparture: false,
    recommendation: 'nearby_morning_activity',
    assumptions: [],
  },
} satisfies TravelTimingConstraints

describe('TravelTimingNotice', () => {
  it('describes self-arrival windows without implying a flight schedule', () => {
    render(
      <>
        <ArrivalDayNotice timing={timing} arrivalMode="self_arrival" />
        <DepartureDayNotice timing={timing} arrivalMode="self_arrival" />
      </>
    )

    expect(screen.getByText(/expected arrival time and accommodation buffer/i)).toBeVisible()
    expect(screen.getByText(/expected departure time and departure buffer/i)).toBeVisible()
    expect(screen.queryByText(/flight timing|airport-transfer/i)).not.toBeInTheDocument()
  })
})
