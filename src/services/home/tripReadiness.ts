import { ROUTES } from '@/constants/routes'

export type TripReadinessStage =
  | 'preferences'
  | 'travel_details'
  | 'travel_review'
  | 'itinerary'
  | 'ready'

export interface TripReadiness {
  stage: TripReadinessStage
  label: string
  detail: string
  progress: number
  href: string
}

export interface TripReadinessInput {
  id: string
  status: string
  itineraryJson: unknown | null
  preferenceSet: {
    destination: string | null
    durationDays: number | null
    budget: number | null
  } | null
  travelProfile: {
    arrivalMode: 'FLIGHT' | 'SELF_ARRIVAL'
    departureDate: Date | null
    returnDate: Date | null
    originAirportCode: string | null
    destinationAirportCode: string | null
    selectedOutboundFlightId: string | null
    selectedReturnFlightId: string | null
    selectedHotelId: string | null
    selectionReviewedAt: Date | null
  } | null
}

export function deriveTripReadiness(trip: TripReadinessInput): TripReadiness {
  const preferences = trip.preferenceSet
  if (!preferences?.destination || !preferences.durationDays || preferences.budget == null) {
    return {
      stage: 'preferences',
      label: 'Finish trip preferences',
      detail: 'Choose a destination and trip basics.',
      progress: 20,
      href: ROUTES.tripQuestionnaire(trip.id),
    }
  }

  const profile = trip.travelProfile
  const flightReady =
    profile?.arrivalMode === 'SELF_ARRIVAL' ||
    Boolean(profile?.originAirportCode && profile.destinationAirportCode)
  if (!profile?.departureDate || !profile.returnDate || !flightReady) {
    return {
      stage: 'travel_details',
      label: 'Add travel details',
      detail: 'Set dates and how you are arriving.',
      progress: 45,
      href: ROUTES.tripItinerary(trip.id),
    }
  }

  const reviewedFlight =
    profile.arrivalMode === 'SELF_ARRIVAL' ||
    Boolean(profile.selectedOutboundFlightId && profile.selectedReturnFlightId)
  if (!profile.selectionReviewedAt || !profile.selectedHotelId || !reviewedFlight) {
    return {
      stage: 'travel_review',
      label: 'Review travel options',
      detail:
        profile.arrivalMode === 'SELF_ARRIVAL'
          ? 'Choose a sample hotel and review the estimate.'
          : 'Choose sample flights and a hotel.',
      progress: 68,
      href: ROUTES.tripItinerary(trip.id),
    }
  }

  if (!trip.itineraryJson || trip.status !== 'COMPLETE') {
    return {
      stage: 'itinerary',
      label: 'Generate itinerary',
      detail: 'Travel context is ready for itinerary generation.',
      progress: 86,
      href: ROUTES.tripItinerary(trip.id),
    }
  }

  return {
    stage: 'ready',
    label: 'View itinerary',
    detail: 'Your itinerary is ready to review and revise.',
    progress: 100,
    href: ROUTES.tripItinerary(trip.id),
  }
}
