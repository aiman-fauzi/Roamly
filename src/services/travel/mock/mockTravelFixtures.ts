import type { FlightDirection } from '@/services/travel/flights/types'
import type { MockHotelArea } from '@/services/travel/hotels/types'

export const MOCK_TRAVEL_NOTICE =
  'Sample travel options - live price and availability are not connected.'

export interface MockFlightFixture {
  id: string
  direction: FlightDirection
  departureHour: number
  departureMinute: number
  durationMinutes: number
  airlineCode: string
  airlineName: string
  flightNumberSeed: number
  baseFare: number
  refundable: boolean
  changeable: boolean
}

export interface MockHotelFixture {
  id: string
  name: string
  area: MockHotelArea
  latitude: number
  longitude: number
  starRating: number | null
  roomType: string
  maxGuests: number
  nightlyAmount: number
  breakfastIncluded: boolean
  refundable: boolean
  cancellationSummary: string
  amenities: string[]
}
