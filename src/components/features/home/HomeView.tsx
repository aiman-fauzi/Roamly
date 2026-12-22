'use client'

import { ChevronDown, ChevronUp, Map as MapIcon, Search } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'

import { DestinationDiscoveryMap } from './DestinationDiscoveryMap'

import { DestinationVisualMedia } from '@/components/features/destinations/DestinationVisualMedia'
import { API } from '@/constants/api'
import { ROUTES } from '@/constants/routes'
import type { DestinationVisual } from '@/services/destinations/destinationVisualService'
import {
  SUPPORTED_DESTINATIONS,
  resolveSupportedDestination,
  searchSupportedDestinations,
  type SupportedDestination,
  type SupportedDestinationSlug,
} from '@/services/destinations/supportedDestinations'
import type { HomeData } from '@/services/home/homeService'
import { formatRelativeDate } from '@/utils/formatDate'

interface HomeViewProps {
  displayName: string
  initialData: HomeData
  destinationVisuals?: DestinationVisual[]
}

type HomeMetricOperation =
  | 'destination_search'
  | 'destination_select'
  | 'map_select'
  | 'resume_trip'

function emitHomeMetric(
  operation: HomeMetricOperation,
  destinationSlug?: SupportedDestinationSlug
) {
  void fetch(API.HOME_OBSERVABILITY, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ operation, destinationSlug }),
    keepalive: true,
  }).catch(() => undefined)
}

function tripContext(trip: HomeData['recentTrips'][number]): string {
  const parts = [
    trip.durationDays ? `${trip.durationDays} days` : null,
    trip.groupSize ? `${trip.groupSize} traveller${trip.groupSize === 1 ? '' : 's'}` : null,
  ].filter(Boolean)
  return parts.join(', ') || 'Trip details in progress'
}

export function HomeView({ displayName, initialData, destinationVisuals = [] }: HomeViewProps) {
  const initialDestination = resolveSupportedDestination(initialData.activeTrip?.destination)
  const [query, setQuery] = useState(initialDestination?.name ?? '')
  const [selectedSlug, setSelectedSlug] = useState<SupportedDestinationSlug | null>(
    initialDestination?.slug ?? null
  )
  const [unsupportedQuery, setUnsupportedQuery] = useState<string | null>(null)
  const [mobileMapOpen, setMobileMapOpen] = useState(false)
  const results = useMemo(() => searchSupportedDestinations(query), [query])
  const selected = useMemo(
    () => SUPPORTED_DESTINATIONS.find((destination) => destination.slug === selectedSlug) ?? null,
    [selectedSlug]
  )
  // Once a destination is chosen, offer the others again so switching takes one tap.
  const suggestions = selected && query === selected.name ? SUPPORTED_DESTINATIONS : results
  const visualsBySlug = useMemo(
    () => new Map(destinationVisuals.map((visual) => [visual.slug, visual])),
    [destinationVisuals]
  )
  const selectedVisual = selected ? visualsBySlug.get(selected.slug) ?? null : null

  function selectDestination(destination: SupportedDestination, operation: HomeMetricOperation) {
    setSelectedSlug(destination.slug)
    setQuery(destination.name)
    setUnsupportedQuery(null)
    emitHomeMetric(operation, destination.slug)
  }

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const exact = resolveSupportedDestination(query)
    const destination = exact ?? (results.length === 1 ? results[0] : null)
    if (!destination) {
      setSelectedSlug(null)
      setUnsupportedQuery(query.trim() || 'That destination')
      emitHomeMetric('destination_search')
      return
    }
    selectDestination(destination, 'destination_search')
  }

  function selectFromMap(slug: SupportedDestinationSlug) {
    const destination = SUPPORTED_DESTINATIONS.find((item) => item.slug === slug)
    if (destination) selectDestination(destination, 'map_select')
  }

  const activeTrip = initialData.activeTrip

  return (
    <div className="space-y-10">
      <section className="surface-panel overflow-hidden lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <div className="p-5 sm:p-8 lg:p-10">
          <h1 className="text-balance text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl">
            Where to next, {displayName.split(' ')[0]}?
          </h1>

          <form className="relative mt-7" onSubmit={submitSearch} role="search">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-600"
            />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setUnsupportedQuery(null)
              }}
              className="h-14 w-full rounded-lg border-2 border-primary-900 bg-white pl-12 pr-28 text-lg text-neutral-900 placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-sunrise-500"
              placeholder="City or airport code"
              aria-label="Search supported destinations"
              autoComplete="off"
            />
            <button
              type="submit"
              className="transition-ui absolute bottom-2 right-2 top-2 inline-flex items-center justify-center rounded-md bg-primary-900 px-4 font-semibold text-white hover:bg-primary-700"
            >
              Search
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2" aria-label="Supported destinations">
            {suggestions.map((destination) => (
              <button
                key={destination.slug}
                type="button"
                aria-pressed={selectedSlug === destination.slug}
                className={`transition-ui inline-flex min-h-11 items-center gap-2 rounded-lg border px-3.5 font-semibold ${
                  selectedSlug === destination.slug
                    ? 'border-primary-900 bg-primary-900 text-white'
                    : 'border-neutral-300 bg-white text-neutral-800 hover:border-primary-900'
                }`}
                onClick={() => selectDestination(destination, 'destination_select')}
              >
                {destination.name}
              </button>
            ))}
          </div>

          {unsupportedQuery && (
            <p
              className="mt-4 rounded-lg bg-sunrise-100 px-4 py-3 text-neutral-900"
              role="status"
            >
              {unsupportedQuery} is not supported yet. Try Kuala Lumpur, Bangkok or Phu Quoc.
            </p>
          )}

          {selected && (
            <div className="mt-7">
              <DestinationVisualMedia
                destinationName={selected.name}
                image={selectedVisual?.image}
                preload
                className="rounded-lg"
              />
              <div className="mt-5">
                <h2 className="text-2xl font-bold text-neutral-900">
                  {selected.name}, {selected.country}
                </h2>
                <p className="mt-1 leading-7 text-neutral-700">{selected.descriptor}</p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link
                    href={`${ROUTES.NEW_TRIP}?destination=${selected.slug}`}
                    // Opening this page creates a draft, so it is never loaded ahead of the click.
                    prefetch={false}
                    className="transition-ui inline-flex min-h-12 items-center rounded-lg bg-sunrise-500 px-6 text-lg font-bold text-primary-900 hover:bg-sunrise-400"
                  >
                    Plan {selected.name}
                  </Link>
                  <span className="text-neutral-700">
                    {selectedVisual?.attractionCount ?? selected.attractionCount} reviewed places
                  </span>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            className="mt-6 flex min-h-11 w-full items-center justify-between rounded-lg border border-neutral-300 bg-white px-4 font-semibold text-neutral-800 lg:hidden"
            onClick={() => setMobileMapOpen((open) => !open)}
            aria-expanded={mobileMapOpen}
          >
            <span className="flex items-center gap-2">
              <MapIcon aria-hidden="true" className="h-4 w-4" />
              Destination map
            </span>
            {mobileMapOpen ? (
              <ChevronUp aria-hidden="true" className="h-4 w-4" />
            ) : (
              <ChevronDown aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>

        <DestinationDiscoveryMap
          selectedSlug={selectedSlug}
          onSelect={selectFromMap}
          className={`${mobileMapOpen ? 'block' : 'hidden'} min-h-[360px] border-t border-neutral-200 lg:block lg:min-h-[560px] lg:border-l lg:border-t-0`}
        />
      </section>

      {activeTrip && (
        <section className="rounded-card bg-primary-900 px-5 py-6 text-white sm:px-8 sm:py-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-2xl font-bold">
                Continue {activeTrip.destination ?? activeTrip.title}
              </h2>
              <p className="mt-1 text-neutral-200">
                {tripContext(activeTrip)}. {activeTrip.readiness.detail}
              </p>
              <div className="relative mt-5 h-1.5 max-w-md rounded-full bg-primary-600">
                <div
                  className="h-full rounded-full bg-sunrise-500"
                  style={{ width: `${activeTrip.readiness.progress}%` }}
                  role="img"
                  aria-label={`Trip progress ${activeTrip.readiness.progress}%`}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 border-sunrise-500 bg-white"
                  style={{ left: `${activeTrip.readiness.progress}%` }}
                />
              </div>
            </div>
            <Link
              href={activeTrip.readiness.href}
              onClick={() => emitHomeMetric('resume_trip')}
              className="transition-ui inline-flex min-h-12 shrink-0 items-center justify-center rounded-lg bg-white px-6 font-bold text-primary-900 hover:bg-neutral-100"
            >
              {activeTrip.readiness.label}
            </Link>
          </div>
        </section>
      )}

      <section>
        <h2 className="text-2xl font-bold text-neutral-900">Recent trips</h2>

        {initialData.recentTrips.length === 0 ? (
          <p className="surface-panel mt-4 px-5 py-8 text-neutral-700">
            No trips yet. Choose a destination above to start one.
          </p>
        ) : (
          <div className="surface-panel mt-4 divide-y divide-neutral-200 overflow-hidden">
            {initialData.recentTrips.map((trip) => {
              const tripDestination = resolveSupportedDestination(trip.destination)
              const tripVisual = tripDestination ? visualsBySlug.get(tripDestination.slug) : null
              return (
                <Link
                  key={trip.id}
                  href={trip.readiness.href}
                  className="transition-ui group flex flex-wrap items-center gap-x-5 gap-y-2 p-4 hover:bg-neutral-50 sm:flex-nowrap"
                >
                  {tripDestination && tripVisual?.image && (
                    <DestinationVisualMedia
                      destinationName={tripDestination.name}
                      image={tripVisual.image}
                      variant="card"
                      showAttribution={false}
                      className="w-24 shrink-0 rounded-md"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-lg font-bold text-neutral-900">
                      {trip.destination ?? trip.title}
                    </p>
                    <p className="truncate text-neutral-600">{tripContext(trip)}</p>
                  </div>
                  <span className="hidden text-neutral-600 md:inline">
                    {formatRelativeDate(trip.updatedAt)}
                  </span>
                  <span className="w-full font-semibold text-atlas-700 group-hover:underline sm:w-48 sm:text-right">
                    {trip.readiness.label}
                  </span>
                </Link>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
