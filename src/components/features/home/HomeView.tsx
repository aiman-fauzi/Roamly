'use client'

import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Compass,
  Map as MapIcon,
  MapPin,
  Search,
  Users,
} from 'lucide-react'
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
  return parts.join(' · ') || 'Trip details in progress'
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
    <div className="space-y-8">
      <section className="overflow-hidden border-y border-neutral-200/80 bg-white shadow-sm lg:grid lg:grid-cols-[minmax(0,0.95fr)_minmax(420px,1.05fr)]">
        <div className="p-5 sm:p-8 lg:p-10">
          <p className="text-sm font-semibold uppercase text-teal-700">Roamly home</p>
          <h1 className="mt-2 text-3xl font-bold text-neutral-950 sm:text-4xl">
            Where to next, {displayName.split(' ')[0]}?
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-neutral-600">
            Search the destinations with reviewed Roamly data, then start planning from the map.
          </p>

          <form className="relative mt-7" onSubmit={submitSearch} role="search">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-500"
            />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setUnsupportedQuery(null)
              }}
              className="h-14 w-full rounded-md border border-neutral-300 bg-white pl-12 pr-28 text-base text-neutral-950 shadow-sm placeholder:text-neutral-500 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
              placeholder="Search Kuala Lumpur, Bangkok, or Phu Quoc"
              aria-label="Search supported destinations"
              autoComplete="off"
            />
            <button
              type="submit"
              className="absolute bottom-2 right-2 top-2 inline-flex items-center justify-center rounded bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-teal-800"
            >
              Search
            </button>
          </form>

          <div className="mt-3 flex flex-wrap gap-2" aria-label="Supported destinations">
            {results.map((destination) => (
              <button
                key={destination.slug}
                type="button"
                className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-3 text-sm font-medium transition-colors ${
                  selectedSlug === destination.slug
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-teal-300 hover:bg-teal-50'
                }`}
                onClick={() => selectDestination(destination, 'destination_select')}
              >
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {destination.name}
              </button>
            ))}
          </div>

          {unsupportedQuery && (
            <p
              className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
              role="status"
            >
              {unsupportedQuery} is not supported yet. Roamly currently plans Kuala Lumpur, Bangkok,
              and Phu Quoc.
            </p>
          )}

          {selected && (
            <div className="mt-7 overflow-hidden border border-neutral-200 bg-white">
              <DestinationVisualMedia
                destinationName={selected.name}
                image={selectedVisual?.image}
                preload
              />
              <div className="border-l-4 border-teal-600 p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-xl font-semibold text-neutral-950">
                    {selected.name}, {selected.country}
                  </h2>
                  <span className="text-xs font-semibold uppercase text-neutral-500">
                    {selectedVisual?.attractionCount ?? selected.attractionCount} reviewed places
                  </span>
                </div>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{selected.descriptor}</p>
                <p className="mt-2 text-sm font-medium text-teal-800">
                  {selected.highlights.join(' · ')}
                </p>
                <Link
                  href={`${ROUTES.NEW_TRIP}?destination=${selected.slug}`}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-neutral-950 px-5 text-sm font-semibold text-white shadow-sm hover:bg-teal-800"
                >
                  Plan {selected.name}
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>
          )}

          <button
            type="button"
            className="mt-6 flex min-h-11 w-full items-center justify-between rounded-md border border-neutral-200 bg-neutral-50 px-4 text-sm font-semibold text-neutral-800 lg:hidden"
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
          className={`${mobileMapOpen ? 'block' : 'hidden'} min-h-[360px] border-t border-neutral-200 lg:block lg:min-h-[590px] lg:border-l lg:border-t-0`}
        />
      </section>

      {activeTrip && (
        <section className="border-y border-atlas-100 bg-atlas-50/70 px-5 py-6 sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold uppercase text-atlas-700">Continue planning</p>
              <h2 className="mt-1 truncate text-2xl font-semibold text-neutral-950">
                {activeTrip.destination ?? activeTrip.title}
              </h2>
              <p className="mt-1 text-sm text-neutral-700">
                {activeTrip.readiness.detail} {tripContext(activeTrip)}
              </p>
              <div className="mt-3 h-2 max-w-md overflow-hidden rounded-full bg-white">
                <div
                  className="h-full rounded-full bg-atlas-600"
                  style={{ width: `${activeTrip.readiness.progress}%` }}
                  aria-label={`Trip progress ${activeTrip.readiness.progress}%`}
                />
              </div>
            </div>
            <Link
              href={activeTrip.readiness.href}
              onClick={() => emitHomeMetric('resume_trip')}
              className="hover:bg-atlas-800 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-atlas-700 px-5 text-sm font-semibold text-white"
            >
              {activeTrip.readiness.label}
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      <section className="px-1 sm:px-0">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase text-neutral-500">Your workspace</p>
            <h2 className="mt-1 text-2xl font-semibold text-neutral-950">Recent trips</h2>
          </div>
          <Link
            href={ROUTES.NEW_TRIP}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 text-sm font-semibold text-neutral-900 hover:border-teal-400"
          >
            <Compass aria-hidden="true" className="h-4 w-4" />
            New trip
          </Link>
        </div>

        {initialData.recentTrips.length === 0 ? (
          <div className="mt-4 border-y border-neutral-200 bg-white px-5 py-8 text-center">
            <p className="font-medium text-neutral-900">No trips yet.</p>
            <p className="mt-1 text-sm text-neutral-600">Choose a destination above to begin.</p>
          </div>
        ) : (
          <div className="mt-4 divide-y divide-neutral-200 border-y border-neutral-200 bg-white">
            {initialData.recentTrips.map((trip) => {
              const tripDestination = resolveSupportedDestination(trip.destination)
              const tripVisual = tripDestination ? visualsBySlug.get(tripDestination.slug) : null
              return (
                <Link
                  key={trip.id}
                  href={trip.readiness.href}
                  className={`group grid gap-3 px-4 py-4 hover:bg-neutral-50 sm:items-center sm:px-5 ${
                    tripDestination
                      ? 'grid-cols-[96px_minmax(0,1fr)] sm:grid-cols-[112px_minmax(0,1fr)_auto_auto]'
                      : 'sm:grid-cols-[minmax(0,1fr)_auto_auto]'
                  }`}
                >
                  {tripDestination && (
                    <DestinationVisualMedia
                      destinationName={tripDestination.name}
                      image={tripVisual?.image}
                      variant="card"
                      showAttribution={false}
                      className="border border-neutral-200"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-neutral-950">
                      {trip.destination ?? trip.title}
                    </p>
                    <p className="mt-1 truncate text-sm text-neutral-600">{tripContext(trip)}</p>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs font-medium text-neutral-500">
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />
                      {formatRelativeDate(trip.updatedAt)}
                    </span>
                    {trip.groupSize && (
                      <span className="inline-flex items-center gap-1.5 sm:hidden">
                        <Users aria-hidden="true" className="h-3.5 w-3.5" />
                        {trip.groupSize}
                      </span>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-sm font-semibold text-atlas-700">
                    {trip.readiness.label}
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    />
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
