import type { TravelTimingConstraints } from '@/services/travel/planning/travelTiming'

interface TravelTimingNoticeProps {
  timing: TravelTimingConstraints
  arrivalMode: 'flight' | 'self_arrival'
}

function recommendationLabel(value: string): string {
  return value
    .split('_')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ')
}

export function ArrivalDayNotice({ timing, arrivalMode }: TravelTimingNoticeProps) {
  return (
    <section className="rounded-card border border-atlas-100 bg-atlas-50 p-4">
      <h3 className="text-atlas-900 text-sm font-semibold">Arrival day planning</h3>
      <p className="text-atlas-800 mt-1 text-sm">
        Usable time starts around {timing.dayOne.usableStartTime ?? 'unavailable'}{' '}
        {arrivalMode === 'self_arrival'
          ? 'using your expected arrival time and accommodation buffer.'
          : 'based on sample flight timing and planning buffers.'}
      </p>
      <p className="text-atlas-900 mt-2 text-sm font-medium">
        {recommendationLabel(timing.dayOne.recommendation)}
      </p>
    </section>
  )
}

export function DepartureDayNotice({ timing, arrivalMode }: TravelTimingNoticeProps) {
  return (
    <section className="rounded-card border border-atlas-100 bg-atlas-50 p-4">
      <h3 className="text-sm font-semibold text-atlas-900">Departure day planning</h3>
      <p className="mt-1 text-sm text-atlas-800">
        {arrivalMode === 'self_arrival' ? 'Plan to leave by' : 'Leave the hotel by'}{' '}
        {timing.finalDay.latestHotelDepartureTime ?? 'unavailable'}{' '}
        {arrivalMode === 'self_arrival'
          ? 'using your expected departure time and departure buffer.'
          : 'using sample airport-transfer and check-in buffers.'}
      </p>
      <p className="mt-2 text-sm font-medium text-atlas-900">
        {recommendationLabel(timing.finalDay.recommendation)}
      </p>
    </section>
  )
}
