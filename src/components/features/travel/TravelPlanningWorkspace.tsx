'use client'

import type { TripTravelProfile } from '@prisma/client'
import { useEffect, useMemo, useState } from 'react'

import { FlightOptionCard } from './FlightOptionCard'
import { HotelOptionCard } from './HotelOptionCard'
import { MockDataNotice } from './MockDataBadge'
import { TravelContextSummary } from './TravelContextSummary'
import { TripCostSummary } from './TripCostSummary'

import { DestinationVisualMedia } from '@/components/features/destinations/DestinationVisualMedia'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { API } from '@/constants/api'
import { invalidateClientCache } from '@/lib/cache/clientCache'
import type { TripBudgetSummary } from '@/services/travel/budget/types'
import type {
  FlightOffer,
  FlightSearchResult,
  HotelOffer,
  HotelSearchResult,
} from '@/services/travel/offers/types'
import type {
  DestinationPlanningPreviewResponse,
  TravelSelectionResponse,
  TravelSelectionSearchInputs,
  ValidTravelSelectionResponse,
} from '@/services/travel/persistence/tripTravelSelectionService'
import type { ItineraryTravelContext } from '@/services/travel/planning/liveTravelContext'
import type { ApiErrorResponse } from '@/types/api'
import type { TripWithPreferences } from '@/types/trip'

interface TravelPlanningWorkspaceProps {
  trip: TripWithPreferences & { travelProfile?: TripTravelProfile | null; resolvedCurrency?: string }
  onComplete: () => void
}

interface PlanResponse {
  itineraryStatus?: {
    status: 'generated' | 'not_generated' | 'planning_preview_due_to_ai_failure'
    code?: string
    message?: string
  }
  itineraryTravelContext?: ItineraryTravelContext
  flightSearch?: FlightSearchResult | null
  hotelSearch?: HotelSearchResult
  budgetSummary?: TripBudgetSummary
}

interface TravelForm {
  arrivalMode: 'flight' | 'self_arrival'
  originAirportCode: string
  destinationAirportCode: string
  departureDate: string
  returnDate: string
  expectedArrivalTime: string
  expectedDepartureTime: string
  adults: number
  rooms: number
  cabinClass: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST'
  currency: string
}

const DEFAULT_DEPARTURE_LEAD_DAYS = 30

function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00.000Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

function destinationAirport(destination?: string | null): string {
  const normalized = destination?.trim().toLowerCase() ?? ''
  if (normalized.includes('bangkok')) return 'BKK'
  if (normalized.includes('kuala lumpur')) return 'KUL'
  return 'PQC'
}

function initialForm(
  trip: TripWithPreferences & { travelProfile?: TripTravelProfile | null; resolvedCurrency?: string }
): TravelForm {
  const departureDate = addDays(
    new Date().toISOString().slice(0, 10),
    DEFAULT_DEPARTURE_LEAD_DAYS
  )
  const durationDays = Math.max(1, trip.preferenceSet?.durationDays ?? 4)
  return {
    arrivalMode: 'flight',
    originAirportCode: 'KUL',
    destinationAirportCode: destinationAirport(trip.preferenceSet?.destination),
    departureDate,
    returnDate: addDays(departureDate, Math.max(1, durationDays) - 1),
    expectedArrivalTime: '15:00',
    expectedDepartureTime: '12:00',
    adults: Math.max(1, trip.preferenceSet?.groupSize ?? 2),
    rooms: 1,
    cabinClass: 'ECONOMY',
    currency:
      trip.travelProfile?.currency ??
      trip.resolvedCurrency ??
      trip.preferenceSet?.budgetCurrency ??
      'USD',
  }
}

function formFromSearchInputs(input: TravelSelectionSearchInputs): TravelForm {
  if (input.arrivalMode === 'self_arrival') {
    return {
      arrivalMode: 'self_arrival',
      originAirportCode: 'KUL',
      destinationAirportCode: '',
      departureDate: input.tripStartDate,
      returnDate: input.tripEndDate,
      expectedArrivalTime: input.expectedArrivalTime ?? '15:00',
      expectedDepartureTime: input.expectedDepartureTime ?? '12:00',
      adults: input.travellers,
      rooms: input.rooms,
      cabinClass: 'ECONOMY',
      currency: input.currency,
    }
  }
  return {
    arrivalMode: 'flight',
    originAirportCode: input.originAirportCode,
    destinationAirportCode: input.destinationAirportCode,
    departureDate: input.outboundDate,
    returnDate: input.returnDate,
    expectedArrivalTime: '15:00',
    expectedDepartureTime: '12:00',
    adults: input.travellers,
    rooms: input.rooms,
    cabinClass: input.cabinClass,
    currency: input.currency,
  }
}

function uniqueById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>()
  return items.filter((item) => {
    if (seen.has(item.id)) return false
    seen.add(item.id)
    return true
  })
}

function parseError(data: unknown, fallback: string): string {
  if (!data || typeof data !== 'object') return fallback
  return (data as ApiErrorResponse).error ?? fallback
}

function isValidSelection(
  response: TravelSelectionResponse
): response is ValidTravelSelectionResponse {
  return response.state === 'valid'
}

export function TravelPlanningWorkspace({ trip, onComplete }: TravelPlanningWorkspaceProps) {
  const [form, setForm] = useState<TravelForm>(() => initialForm(trip))
  const [flightSearch, setFlightSearch] = useState<FlightSearchResult | null>(null)
  const [hotelSearch, setHotelSearch] = useState<HotelSearchResult | null>(null)
  const [selectedOutboundFlightId, setSelectedOutboundFlightId] = useState<string | null>(null)
  const [selectedReturnFlightId, setSelectedReturnFlightId] = useState<string | null>(null)
  const [selectedHotelId, setSelectedHotelId] = useState<string | null>(null)
  const [budgetSummary, setBudgetSummary] = useState<TripBudgetSummary | null>(null)
  const [travelContext, setTravelContext] = useState<ItineraryTravelContext | null>(null)
  const [generationStatus, setGenerationStatus] = useState<PlanResponse['itineraryStatus'] | null>(
    null
  )
  const [selectionState, setSelectionState] = useState<
    'loading' | TravelSelectionResponse['state']
  >('loading')
  const [selectionVersion, setSelectionVersion] = useState(0)
  const [selectionMessage, setSelectionMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [isEstimating, setIsEstimating] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isClearing, setIsClearing] = useState(false)
  const [planningPreviewState, setPlanningPreviewState] = useState<
    'idle' | 'loading' | 'ready' | 'error'
  >('idle')
  const [planningPreviewError, setPlanningPreviewError] = useState<string | null>(null)

  async function loadPlanningPreview() {
    setPlanningPreviewState('loading')
    setPlanningPreviewError(null)
    try {
      const response = await fetch(API.tripPlanningPreview(trip.id))
      const data = (await readResponseJson(response)) as
        | DestinationPlanningPreviewResponse
        | ApiErrorResponse
        | null
      if (!response.ok) {
        const fallback =
          response.status === 401
            ? 'Your session expired. Sign in again to load destination recommendations.'
            : response.status === 408 || response.status === 504
              ? 'Destination recommendations timed out. Your reviewed travel selection is still saved.'
              : 'Destination recommendations are temporarily unavailable. Your reviewed travel selection is unchanged.'
        setPlanningPreviewError(parseError(data, fallback))
        setPlanningPreviewState('error')
        return
      }

      const preview = data as DestinationPlanningPreviewResponse
      setTravelContext((current) =>
        current ? { ...current, planningPreview: preview.planningPreview } : current
      )
      setPlanningPreviewState('ready')
    } catch {
      setPlanningPreviewError(
        'Destination recommendations are temporarily unavailable. Your reviewed travel selection is unchanged.'
      )
      setPlanningPreviewState('error')
    }
  }

  useEffect(() => {
    let cancelled = false

    async function restoreSelection() {
      setSelectionState('loading')
      setError(null)
      try {
        const response = await fetch(API.tripTravelSelection(trip.id))
        const data = (await readResponseJson(response)) as
          | TravelSelectionResponse
          | ApiErrorResponse
          | null
        if (cancelled) return
        if (!response.ok) {
          setSelectionState('invalid')
          setError(parseError(data, 'Unable to restore reviewed sample travel options.'))
          return
        }

        const selection = data as TravelSelectionResponse
        setSelectionVersion(selection.version)
        setSelectionState(selection.state)
        setSelectionMessage(selection.message ?? null)
        if (selection.searchInputs) setForm(formFromSearchInputs(selection.searchInputs))

        if (isValidSelection(selection)) {
          setFlightSearch(selection.flightSearch)
          setHotelSearch(selection.hotelSearch)
          setSelectedOutboundFlightId(selection.selectedOutboundFlightId ?? null)
          setSelectedReturnFlightId(selection.selectedReturnFlightId ?? null)
          setSelectedHotelId(selection.selectedHotelId)
          setBudgetSummary(selection.budgetSummary)
          setTravelContext(selection.itineraryTravelContext)
          void loadPlanningPreview()
        }
      } catch {
        if (!cancelled) {
          setSelectionState('invalid')
          setError('Unable to restore reviewed sample travel options.')
        }
      }
    }

    void restoreSelection()
    return () => {
      cancelled = true
    }
  }, [trip.id])

  const outboundOptions = useMemo(
    () =>
      uniqueById(
        flightSearch?.offers
          .map((offer) => offer.mockFlightPair?.outbound)
          .filter((option): option is NonNullable<FlightOffer['mockFlightPair']>['outbound'] =>
            Boolean(option)
          ) ?? []
      ),
    [flightSearch]
  )
  const returnOptions = useMemo(
    () =>
      uniqueById(
        flightSearch?.offers
          .map((offer) => offer.mockFlightPair?.return)
          .filter((option): option is NonNullable<FlightOffer['mockFlightPair']>['return'] =>
            Boolean(option)
          ) ?? []
      ),
    [flightSearch]
  )
  const hotelOptions = useMemo(
    () =>
      hotelSearch?.offers
        .map((offer) => offer.mockHotel?.option)
        .filter((option): option is NonNullable<HotelOffer['mockHotel']>['option'] =>
          Boolean(option)
        ) ?? [],
    [hotelSearch]
  )
  const selectedFlightOfferId = useMemo(
    () =>
      flightSearch?.offers.find(
        (offer) =>
          offer.mockFlightPair?.outboundFlightId === selectedOutboundFlightId &&
          offer.mockFlightPair?.returnFlightId === selectedReturnFlightId
      )?.id ?? null,
    [flightSearch, selectedOutboundFlightId, selectedReturnFlightId]
  )
  const selectedHotelOfferId = useMemo(
    () =>
      hotelSearch?.offers.find((offer) => offer.mockHotel?.hotelId === selectedHotelId)?.id ?? null,
    [hotelSearch, selectedHotelId]
  )

  function updateForm<Key extends keyof TravelForm>(key: Key, value: TravelForm[Key]) {
    setForm((current) => ({ ...current, [key]: value }))
    setFlightSearch(null)
    setHotelSearch(null)
    setSelectedOutboundFlightId(null)
    setSelectedReturnFlightId(null)
    setSelectedHotelId(null)
    invalidateReviewedPlan(true)
  }

  function invalidateReviewedPlan(tripDetailsChanged = false) {
    setBudgetSummary(null)
    setTravelContext(null)
    setPlanningPreviewState('idle')
    setPlanningPreviewError(null)
    setGenerationStatus(null)
    if (selectionVersion > 0) {
      setSelectionState('stale')
      setSelectionMessage(
        tripDetailsChanged
          ? 'Your trip details changed, so please review the latest sample travel options.'
          : 'Your sample travel selection changed, so please review the updated estimate.'
      )
    }
  }

  function selectOutboundFlight(id: string) {
    setSelectedOutboundFlightId(id)
    invalidateReviewedPlan()
  }

  function selectReturnFlight(id: string) {
    setSelectedReturnFlightId(id)
    invalidateReviewedPlan()
  }

  function selectHotel(id: string) {
    setSelectedHotelId(id)
    invalidateReviewedPlan()
  }

  async function readResponseJson(response: Response) {
    try {
      return await response.json()
    } catch {
      return null
    }
  }

  // Editing the form clears the results, so results on screen mean the user is asking for
  // newer prices for the same trip. A first search can use the server's 15-minute offer cache.
  const hasCurrentResults = hotelSearch !== null

  async function searchTravel() {
    const refreshOffers = hasCurrentResults
    setIsSearching(true)
    setError(null)
    setGenerationStatus(null)
    try {
      const commonProfile = {
        arrivalMode: form.arrivalMode,
        departureDate: form.departureDate,
        returnDate: form.returnDate,
        tripStartDate: form.departureDate,
        tripEndDate: form.returnDate,
        expectedArrivalTime: form.arrivalMode === 'self_arrival' ? form.expectedArrivalTime : null,
        expectedDepartureTime:
          form.arrivalMode === 'self_arrival' ? form.expectedDepartureTime : null,
        adults: form.adults,
        rooms: form.rooms,
        currency: form.currency,
        children: 0,
        infants: 0,
      }
      const profileBody =
        form.arrivalMode === 'self_arrival'
          ? commonProfile
          : {
              ...commonProfile,
              originAirportCode: form.originAirportCode,
              destinationAirportCode: form.destinationAirportCode,
              cabinClass: form.cabinClass,
            }
      const profileResponse = await fetch(API.tripTravelProfile(trip.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileBody),
      })
      const profileData = await readResponseJson(profileResponse)
      invalidateClientCache(API.trip(trip.id))
      if (!profileResponse.ok) {
        setError(parseError(profileData, 'Unable to update trip travel details.'))
        return
      }

      const hotelPromise = fetch(API.tripHotels(trip.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshOffers }),
      })
      const flightPromise =
        form.arrivalMode === 'flight'
          ? fetch(API.tripFlights(trip.id), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refreshOffers }),
            })
          : Promise.resolve(null)
      const [flightResponse, hotelResponse] = await Promise.all([flightPromise, hotelPromise])
      const [flightData, hotelData] = await Promise.all([
        flightResponse ? readResponseJson(flightResponse) : Promise.resolve(null),
        readResponseJson(hotelResponse),
      ])
      if (flightResponse && !flightResponse.ok) {
        setError(parseError(flightData, 'Unable to search sample flights.'))
        return
      }
      if (!hotelResponse.ok) {
        setError(parseError(hotelData, 'Unable to search sample hotels.'))
        return
      }

      const flights = flightResponse ? (flightData as FlightSearchResult) : null
      const hotels = hotelData as HotelSearchResult
      setFlightSearch(flights)
      setHotelSearch(hotels)
      setSelectedOutboundFlightId(flights?.offers[0]?.mockFlightPair?.outboundFlightId ?? null)
      setSelectedReturnFlightId(flights?.offers[0]?.mockFlightPair?.returnFlightId ?? null)
      setSelectedHotelId(hotels.offers[0]?.mockHotel?.hotelId ?? null)
      invalidateReviewedPlan(selectionVersion > 0)
    } finally {
      setIsSearching(false)
    }
  }

  async function reviewBudget() {
    if (!selectedHotelId) {
      setError('Select one hotel first.')
      return
    }
    if (form.arrivalMode === 'flight' && (!selectedOutboundFlightId || !selectedReturnFlightId)) {
      setError('Select one outbound flight, one return flight, and one hotel first.')
      return
    }

    setIsEstimating(true)
    setError(null)
    try {
      const requestBody =
        form.arrivalMode === 'self_arrival'
          ? {
              arrivalMode: 'self_arrival' as const,
              tripStartDate: form.departureDate,
              tripEndDate: form.returnDate,
              expectedArrivalTime: form.expectedArrivalTime,
              expectedDepartureTime: form.expectedDepartureTime,
              travellers: form.adults,
              rooms: form.rooms,
              currency: form.currency,
              selectedHotelId,
              expectedVersion: selectionVersion,
            }
          : {
              arrivalMode: 'flight' as const,
              originAirportCode: form.originAirportCode,
              destinationAirportCode: form.destinationAirportCode,
              outboundDate: form.departureDate,
              returnDate: form.returnDate,
              travellers: form.adults,
              rooms: form.rooms,
              cabinClass: form.cabinClass,
              currency: form.currency,
              selectedOutboundFlightId,
              selectedReturnFlightId,
              selectedHotelId,
              expectedVersion: selectionVersion,
            }
      const response = await fetch(API.tripTravelSelection(trip.id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      })
      const data = (await readResponseJson(response)) as
        | TravelSelectionResponse
        | ApiErrorResponse
        | null
      if (!response.ok) {
        setError(parseError(data, 'Unable to estimate the sample trip budget.'))
        return
      }

      const reviewed = data as TravelSelectionResponse
      if (!isValidSelection(reviewed)) {
        setSelectionState(reviewed.state)
        setSelectionMessage(reviewed.message ?? null)
        setError('The selected sample travel options could not be verified.')
        return
      }
      setSelectionVersion(reviewed.version)
      setSelectionState('valid')
      setSelectionMessage('Your reviewed sample travel options have been saved.')
      setFlightSearch(reviewed.flightSearch)
      setHotelSearch(reviewed.hotelSearch)
      setBudgetSummary(reviewed.budgetSummary)
      setTravelContext(reviewed.itineraryTravelContext)
      void loadPlanningPreview()
      setGenerationStatus(null)
    } finally {
      setIsEstimating(false)
    }
  }

  async function clearSelection() {
    setIsClearing(true)
    setError(null)
    try {
      const response = await fetch(
        `${API.tripTravelSelection(trip.id)}?expectedVersion=${selectionVersion}`,
        { method: 'DELETE' }
      )
      const data = (await readResponseJson(response)) as
        | TravelSelectionResponse
        | ApiErrorResponse
        | null
      if (!response.ok) {
        setError(parseError(data, 'Unable to clear the reviewed sample travel selection.'))
        return
      }

      const cleared = data as TravelSelectionResponse
      setSelectionVersion(cleared.version)
      setSelectionState('none')
      setSelectionMessage('Reviewed sample travel selection cleared.')
      setFlightSearch(null)
      setHotelSearch(null)
      setSelectedOutboundFlightId(null)
      setSelectedReturnFlightId(null)
      setSelectedHotelId(null)
      setBudgetSummary(null)
      setTravelContext(null)
      setPlanningPreviewState('idle')
      setPlanningPreviewError(null)
      setGenerationStatus(null)
    } finally {
      setIsClearing(false)
    }
  }

  async function generatePlan() {
    if (!selectedHotelOfferId || (form.arrivalMode === 'flight' && !selectedFlightOfferId)) {
      setError(
        form.arrivalMode === 'self_arrival'
          ? 'Select one hotel first.'
          : 'Select one outbound flight, one return flight, and one hotel first.'
      )
      return
    }
    if (!budgetSummary) {
      setError('Review the estimated trip budget before generating the itinerary.')
      return
    }

    setIsGenerating(true)
    setError(null)
    try {
      const response = await fetch(API.tripPlan(trip.id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          arrivalMode: form.arrivalMode,
          originAirportCode: form.arrivalMode === 'flight' ? form.originAirportCode : undefined,
          destinationAirportCode:
            form.arrivalMode === 'flight' ? form.destinationAirportCode : undefined,
          departureDate: form.departureDate,
          returnDate: form.returnDate,
          tripStartDate: form.departureDate,
          tripEndDate: form.returnDate,
          expectedArrivalTime:
            form.arrivalMode === 'self_arrival' ? form.expectedArrivalTime : undefined,
          expectedDepartureTime:
            form.arrivalMode === 'self_arrival' ? form.expectedDepartureTime : undefined,
          adults: form.adults,
          rooms: form.rooms,
          cabinClass: form.arrivalMode === 'flight' ? form.cabinClass : undefined,
          currency: form.currency,
          children: 0,
          infants: 0,
          checkInDate: form.departureDate,
          checkOutDate: form.returnDate,
          selectedFlightOfferId: form.arrivalMode === 'flight' ? selectedFlightOfferId : undefined,
          selectedHotelOfferId,
          persist: true,
          maxCandidates: 12,
        }),
      })
      const data = (await readResponseJson(response)) as PlanResponse | ApiErrorResponse | null
      if (!response.ok) {
        setError(parseError(data, 'Unable to generate itinerary.'))
        return
      }

      const plan = data as PlanResponse
      setBudgetSummary(plan.budgetSummary ?? budgetSummary)
      setTravelContext(plan.itineraryTravelContext ?? null)
      setGenerationStatus(plan.itineraryStatus ?? null)
      if (plan.itineraryStatus?.status === 'generated') {
        onComplete()
      }
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <section className="space-y-5" aria-label="Sample travel planning">
      {trip.destinationVisual && (
        <div className="grid overflow-hidden border-y border-neutral-200 bg-white sm:grid-cols-[minmax(220px,0.8fr)_minmax(0,1.2fr)]">
          <DestinationVisualMedia
            destinationName={trip.preferenceSet?.destination ?? 'Your destination'}
            image={trip.destinationVisual.image}
            variant="header"
          />
          <div className="flex min-w-0 flex-col justify-center p-5 sm:p-6">
            <p className="text-sm font-semibold text-atlas-700">Planning for</p>
            <p className="mt-1 text-2xl font-semibold text-neutral-950">
              {trip.preferenceSet?.destination ?? 'Your destination'}
            </p>
            <p className="mt-2 text-sm leading-6 text-neutral-600">
              Your reviewed destination data stays available while you compare sample travel
              options.
            </p>
          </div>
        </div>
      )}
      {selectionState === 'loading' && (
        <Card className="space-y-3" aria-live="polite">
          <p className="text-sm font-medium text-neutral-700">
            Restoring reviewed sample travel options...
          </p>
          <div className="h-2 w-full animate-pulse rounded bg-neutral-100" />
          <div className="h-2 w-2/3 animate-pulse rounded bg-neutral-100" />
        </Card>
      )}
      <Card className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">
              Your travel details
            </h2>
          </div>
          <p className="max-w-sm text-sm text-neutral-700">
            {trip.preferenceSet?.destination ?? 'Destination'}, {form.adults}{' '}
            {form.adults === 1 ? 'traveller' : 'travellers'}
          </p>
        </div>
        <MockDataNotice />

        <div>
          <span className="block text-sm font-medium text-neutral-800">How are you arriving?</span>
          <div
            className="mt-2 inline-flex w-full rounded-md border border-neutral-200 bg-neutral-50 p-1 sm:w-auto"
            role="group"
            aria-label="Arrival mode"
          >
            <button
              type="button"
              className={`min-h-10 flex-1 rounded px-4 text-sm font-semibold transition-colors sm:flex-none ${
                form.arrivalMode === 'flight'
                  ? 'text-atlas-800 bg-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
              aria-pressed={form.arrivalMode === 'flight'}
              onClick={() => updateForm('arrivalMode', 'flight')}
            >
              Flight
            </button>
            <button
              type="button"
              className={`min-h-10 flex-1 rounded px-4 text-sm font-semibold transition-colors sm:flex-none ${
                form.arrivalMode === 'self_arrival'
                  ? 'text-atlas-800 bg-white shadow-sm'
                  : 'text-neutral-600 hover:text-neutral-900'
              }`}
              aria-pressed={form.arrivalMode === 'self_arrival'}
              onClick={() => updateForm('arrivalMode', 'self_arrival')}
            >
              I&apos;m arranging my own transport
            </button>
          </div>
        </div>

        {form.arrivalMode === 'self_arrival' && (
          <p className="text-atlas-900 rounded-md border border-atlas-100 bg-atlas-50 px-3 py-2 text-sm">
            You&apos;re arranging your own transport. Flights will not be searched or included in
            the estimate.
          </p>
        )}

        <div className="grid gap-3 md:grid-cols-4">
          {form.arrivalMode === 'flight' && (
            <>
              <label className="text-sm font-medium text-neutral-800">
                Origin airport
                <input
                  className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2 uppercase"
                  value={form.originAirportCode}
                  maxLength={3}
                  onChange={(event) =>
                    updateForm('originAirportCode', event.target.value.toUpperCase())
                  }
                />
              </label>
              <label className="text-sm font-medium text-neutral-800">
                Destination airport
                <input
                  className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2 uppercase"
                  value={form.destinationAirportCode}
                  maxLength={3}
                  onChange={(event) =>
                    updateForm('destinationAirportCode', event.target.value.toUpperCase())
                  }
                />
              </label>
            </>
          )}
          <label className="text-sm font-medium text-neutral-800">
            Trip starts
            <input
              type="date"
              className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
              value={form.departureDate}
              onChange={(event) => updateForm('departureDate', event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-neutral-800">
            Trip ends
            <input
              type="date"
              className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
              value={form.returnDate}
              onChange={(event) => updateForm('returnDate', event.target.value)}
            />
          </label>
          <label className="text-sm font-medium text-neutral-800">
            Travellers
            <input
              type="number"
              min={1}
              max={18}
              className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
              value={form.adults}
              onChange={(event) => updateForm('adults', Number(event.target.value))}
            />
          </label>
          <label className="text-sm font-medium text-neutral-800">
            Rooms
            <input
              type="number"
              min={1}
              max={8}
              className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
              value={form.rooms}
              onChange={(event) => updateForm('rooms', Number(event.target.value))}
            />
          </label>
          {form.arrivalMode === 'flight' ? (
            <label className="text-sm font-medium text-neutral-800">
              Cabin
              <select
                className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
                value={form.cabinClass}
                onChange={(event) =>
                  updateForm('cabinClass', event.target.value as TravelForm['cabinClass'])
                }
              >
                <option value="ECONOMY">Economy</option>
                <option value="PREMIUM_ECONOMY">Premium economy</option>
                <option value="BUSINESS">Business</option>
                <option value="FIRST">First</option>
              </select>
            </label>
          ) : (
            <>
              <label className="text-sm font-medium text-neutral-800">
                Expected arrival
                <input
                  type="time"
                  className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
                  value={form.expectedArrivalTime}
                  onChange={(event) => updateForm('expectedArrivalTime', event.target.value)}
                />
              </label>
              <label className="text-sm font-medium text-neutral-800">
                Expected departure
                <input
                  type="time"
                  className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2"
                  value={form.expectedDepartureTime}
                  onChange={(event) => updateForm('expectedDepartureTime', event.target.value)}
                />
              </label>
            </>
          )}
          <label className="text-sm font-medium text-neutral-800">
            Currency
            <input
              className="mt-1 w-full rounded-md border border-neutral-200 px-3 py-2 uppercase"
              value={form.currency}
              maxLength={3}
              onChange={(event) => updateForm('currency', event.target.value.toUpperCase())}
            />
          </label>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <Button onClick={searchTravel} isLoading={isSearching} loadingLabel="Searching...">
            {hasCurrentResults
              ? 'Refresh sample prices'
              : form.arrivalMode === 'self_arrival'
                ? 'Search sample hotels'
                : 'Search sample travel'}
          </Button>
          <Button
            variant="outline"
            onClick={reviewBudget}
            isLoading={isEstimating}
            loadingLabel="Estimating..."
            disabled={
              !selectedHotelOfferId || (form.arrivalMode === 'flight' && !selectedFlightOfferId)
            }
          >
            Review estimated budget
          </Button>
          <Button
            variant="outline"
            onClick={generatePlan}
            isLoading={isGenerating}
            loadingLabel="Generating..."
            disabled={!budgetSummary}
          >
            Generate itinerary
          </Button>
          {selectionState !== 'none' && selectionState !== 'loading' && (
            <Button
              variant="ghost"
              onClick={clearSelection}
              isLoading={isClearing}
              loadingLabel="Clearing..."
            >
              Clear reviewed selection
            </Button>
          )}
        </div>
        {selectionMessage && (
          <p
            role="status"
            className={
              selectionState === 'valid'
                ? 'rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800'
                : 'rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800'
            }
          >
            {selectionMessage}
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-error-500">
            {error}
          </p>
        )}
        {generationStatus?.status === 'planning_preview_due_to_ai_failure' && (
          <p role="status" className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
            {generationStatus.message}
          </p>
        )}
      </Card>

      {outboundOptions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-neutral-900">Outbound flight</h2>
          <div className="grid gap-3">
            {outboundOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="text-left"
                onClick={() => selectOutboundFlight(option.id)}
              >
                <FlightOptionCard
                  option={option}
                  title="Outbound"
                  selected={selectedOutboundFlightId === option.id}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {returnOptions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-neutral-900">Return flight</h2>
          <div className="grid gap-3">
            {returnOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="text-left"
                onClick={() => selectReturnFlight(option.id)}
              >
                <FlightOptionCard
                  option={option}
                  title="Return"
                  selected={selectedReturnFlightId === option.id}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      {hotelOptions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-neutral-900">Sample hotel</h2>
          <div className="grid gap-3">
            {hotelOptions.map((option) => (
              <button
                key={option.id}
                type="button"
                className="text-left"
                onClick={() => selectHotel(option.id)}
              >
                <HotelOptionCard option={option} selected={selectedHotelId === option.id} />
              </button>
            ))}
          </div>
        </div>
      )}

      {budgetSummary && !travelContext && <TripCostSummary budgetSummary={budgetSummary} />}

      {travelContext && (
        <TravelContextSummary
          context={travelContext}
          planningPreviewState={planningPreviewState}
          planningPreviewError={planningPreviewError}
          onRetryPlanningPreview={loadPlanningPreview}
        />
      )}
    </section>
  )
}
