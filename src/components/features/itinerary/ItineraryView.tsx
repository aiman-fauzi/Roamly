'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'

import { ItineraryEditor } from '@/components/features/itinerary/ItineraryEditor'
import { ItinerarySkeleton } from '@/components/features/skeletons/PageSkeletons'
import { TravelPlanningWorkspace } from '@/components/features/travel/TravelPlanningWorkspace'
import { Button } from '@/components/ui/Button'
import { API } from '@/constants/api'
import { ROUTES } from '@/constants/routes'
import {
  invalidateClientCache,
  loadWithClientCache,
  readClientCache,
} from '@/lib/cache/clientCache'
import type { ItineraryTravelContext } from '@/services/travel/planning/liveTravelContext'
import type { ApiErrorResponse } from '@/types/api'
import type { Itinerary } from '@/types/itinerary'
import type { TripWithTravelProfile } from '@/types/trip'

interface ItineraryViewProps {
  tripId: string
}

const TRIP_TTL_MS = 30_000

class TripRequestError extends Error {}

async function requestTrip(tripId: string): Promise<TripWithTravelProfile> {
  const response = await fetch(API.trip(tripId))
  if (!response.ok) {
    const data = (await response.json()) as ApiErrorResponse
    throw new TripRequestError(data.error ?? 'Failed to load itinerary.')
  }
  return (await response.json()) as TripWithTravelProfile
}

type ItineraryWithTravel = Itinerary & {
  itineraryTravelContext?: ItineraryTravelContext
}

function isRichItinerary(value: unknown): value is ItineraryWithTravel {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<Itinerary>
  return (
    typeof candidate.title === 'string' &&
    typeof candidate.summary === 'string' &&
    typeof candidate.currencyLocal === 'string' &&
    typeof candidate.currencyUser === 'string' &&
    Boolean(candidate.exchangeRate) &&
    Boolean(candidate.budget) &&
    Array.isArray(candidate.days) &&
    Array.isArray(candidate.roadmap)
  )
}

function isLegacyItinerary(value: unknown) {
  if (!value || typeof value !== 'object') return false
  const candidate = value as { title?: unknown; summary?: unknown; days?: unknown }
  return (
    typeof candidate.title === 'string' &&
    typeof candidate.summary === 'string' &&
    Array.isArray(candidate.days)
  )
}

export function ItineraryView({ tripId }: ItineraryViewProps) {
  const router = useRouter()
  const [trip, setTrip] = useState<TripWithTravelProfile | null>(() =>
    readClientCache<TripWithTravelProfile>(API.trip(tripId))
  )
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(trip === null)

  const fetchTrip = useCallback(async (force: boolean) => {
    if (force || readClientCache(API.trip(tripId)) === null) setIsLoading(true)
    setError(null)
    try {
      const data = await loadWithClientCache(API.trip(tripId), () => requestTrip(tripId), {
        ttlMs: TRIP_TTL_MS,
        force,
      })
      if (data.status === 'DRAFT' && !data.preferenceSet) {
        invalidateClientCache(API.trip(tripId))
        router.replace(ROUTES.tripQuestionnaire(tripId))
        return
      }

      setTrip(data)
    } catch (loadError) {
      setError(
        loadError instanceof TripRequestError
          ? loadError.message
          : 'Network error. Please try again.'
      )
    } finally {
      setIsLoading(false)
    }
  }, [router, tripId])

  useEffect(() => {
    void fetchTrip(false)
  }, [fetchTrip])

  const reloadTrip = useCallback(() => {
    void fetchTrip(true)
    // Home shows this trip's progress, so drop its cached copy too.
    router.refresh()
  }, [fetchTrip, router])

  const itinerary = trip && isRichItinerary(trip.itineraryJson) ? trip.itineraryJson : null
  const hasLegacyItinerary = trip && !itinerary && isLegacyItinerary(trip.itineraryJson)

  if (isLoading) {
    return <ItinerarySkeleton />
  }

  if (error) {
    return (
      <div className="surface-panel p-6">
        <h1 className="text-heading text-neutral-900">Itinerary unavailable</h1>
        <p role="alert" className="mt-3 text-neutral-700">
          {error}
        </p>
        <Button className="mt-6" onClick={() => void fetchTrip(true)} loadingLabel="Retrying...">
          Retry
        </Button>
      </div>
    )
  }

  if (hasLegacyItinerary) {
    return (
      <div className="surface-panel p-6">
        <p className="text-sm font-semibold text-atlas-700">Update available</p>
        <h1 className="mt-2 text-heading text-neutral-900">Regenerate this itinerary</h1>
        <p className="mt-3 text-neutral-700">
          This itinerary was generated with an older format. Regenerate it to see the timeline,
          daily totals, and currency conversion.
        </p>
        <Button className="mt-6" onClick={() => router.push(ROUTES.tripQuestionnaire(tripId))}>
          Return to questionnaire
        </Button>
      </div>
    )
  }

  if (!itinerary) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">Choose your travel</h1>
          <p className="mt-2 max-w-2xl text-neutral-700">
            Pick flights and a hotel first. Roamly then fits each day around your arrival and
            departure times.
          </p>
        </div>
        {trip ? (
          <TravelPlanningWorkspace trip={trip} onComplete={reloadTrip} />
        ) : (
          <Button className="mt-6" onClick={() => router.push(ROUTES.tripQuestionnaire(tripId))}>
            Continue questionnaire
          </Button>
        )}
      </div>
    )
  }

  return (
    <ItineraryEditor
      tripId={tripId}
      destination={trip?.preferenceSet?.destination}
      destinationVisual={trip?.destinationVisual}
    />
  )
}
