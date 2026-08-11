import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { HomeView } from './HomeView'

import type { HomeData } from '@/services/home/homeService'

vi.mock('@/components/features/destinations/DestinationVisualMedia', () => ({
  DestinationVisualMedia: ({
    destinationName,
    image,
  }: {
    destinationName: string
    image: { altText: string; url: string } | null | undefined
  }) =>
    image ? (
      <img src={image.url} alt={image.altText} />
    ) : (
      <div role="img" aria-label={`${destinationName} destination photo unavailable`} />
    ),
}))

vi.mock('./DestinationDiscoveryMap', () => ({
  DestinationDiscoveryMap: ({
    selectedSlug,
    onSelect,
  }: {
    selectedSlug: string | null
    onSelect: (slug: 'bangkok') => void
  }) => (
    <div data-testid="destination-map" data-selected={selectedSlug ?? ''}>
      <button type="button" onClick={() => onSelect('bangkok')}>
        Select Bangkok on map
      </button>
    </div>
  ),
}))

const emptyHome: HomeData = { activeTrip: null, recentTrips: [] }

const bangkokVisual = {
  cityId: 'city-bangkok',
  slug: 'bangkok' as const,
  attractionCount: 42,
  images: [
    {
      id: 'visual-bangkok',
      curationKey: 'destination-visual:bangkok:skytrain-sunset',
      url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Bangkok_skytrain_sunset.jpg',
      altText: 'Bangkok skyline and Skytrain at sunset.',
      attribution: 'Photo by Diliff, CC BY-SA 3.0',
      sourceProvider: 'wikimedia-commons',
      sourceRecordId: 'File:Bangkok skytrain sunset.jpg',
      pageUrl: 'https://commons.wikimedia.org/wiki/File:Bangkok_skytrain_sunset.jpg',
      author: 'Diliff',
      authorUrl: 'https://commons.wikimedia.org/wiki/User:Diliff',
      licenseName: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
      width: 3072,
      height: 2048,
      sortOrder: 0,
      isPrimary: true,
    },
  ],
  image: {
    id: 'visual-bangkok',
    curationKey: 'destination-visual:bangkok:skytrain-sunset',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Bangkok_skytrain_sunset.jpg',
    altText: 'Bangkok skyline and Skytrain at sunset.',
    attribution: 'Photo by Diliff, CC BY-SA 3.0',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Bangkok skytrain sunset.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bangkok_skytrain_sunset.jpg',
    author: 'Diliff',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Diliff',
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    width: 3072,
    height: 2048,
    sortOrder: 0,
    isPrimary: true,
  },
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('HomeView', () => {
  it('shows a bounded unsupported-destination state without a planning link', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 202 })))
    render(<HomeView displayName="Aiman" initialData={emptyHome} />)

    const search = screen.getByRole('textbox', { name: 'Search supported destinations' })
    fireEvent.change(search, { target: { value: 'Singapore' } })
    fireEvent.submit(screen.getByRole('search'))

    expect(screen.getByText(/Singapore is not supported yet/i)).toBeVisible()
    expect(screen.queryByRole('link', { name: /Plan Singapore/i })).not.toBeInTheDocument()
  })

  it('keeps search results and map selection synchronized', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 202 })))
    render(<HomeView displayName="Aiman" initialData={emptyHome} />)

    fireEvent.click(screen.getByRole('button', { name: 'Select Bangkok on map' }))

    expect(screen.getByRole('textbox', { name: 'Search supported destinations' })).toHaveValue(
      'Bangkok'
    )
    expect(screen.getAllByTestId('destination-map')[0]).toHaveAttribute('data-selected', 'bangkok')
    expect(screen.getByRole('link', { name: 'Plan Bangkok' })).toHaveAttribute(
      'href',
      '/trips/new?destination=bangkok'
    )
  })

  it('shows the same reviewed visual when destination selection comes from search or the map', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 202 })))
    render(
      <HomeView displayName="Aiman" initialData={emptyHome} destinationVisuals={[bangkokVisual]} />
    )

    const search = screen.getByRole('textbox', { name: 'Search supported destinations' })
    fireEvent.change(search, { target: { value: 'BKK' } })
    fireEvent.submit(screen.getByRole('search'))
    expect(screen.getByRole('img', { name: bangkokVisual.image.altText })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Select Bangkok on map' }))
    expect(screen.getByRole('img', { name: bangkokVisual.image.altText })).toBeVisible()
  })

  it('uses an expandable map control on mobile layouts', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 202 })))
    render(<HomeView displayName="Aiman" initialData={emptyHome} />)

    const mapToggle = screen.getByRole('button', { name: 'Destination map' })
    expect(mapToggle).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(mapToggle)
    expect(mapToggle).toHaveAttribute('aria-expanded', 'true')
  })

  it('renders a readiness-specific resume action for the active trip', () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 202 })))
    const trip = {
      id: 'trip-1',
      title: 'Bangkok trip',
      destination: 'Bangkok',
      durationDays: 4,
      groupSize: 2,
      status: 'DRAFT',
      updatedAt: '2026-08-10T00:00:00.000Z',
      readiness: {
        stage: 'travel_review' as const,
        label: 'Review travel options',
        detail: 'Choose sample flights and a hotel.',
        progress: 68,
        href: '/trips/trip-1/itinerary',
      },
    }

    render(<HomeView displayName="Aiman" initialData={{ activeTrip: trip, recentTrips: [trip] }} />)

    expect(screen.getAllByRole('link', { name: /Review travel options/i })[0]).toHaveAttribute(
      'href',
      '/trips/trip-1/itinerary'
    )
    expect(screen.getByLabelText('Trip progress 68%')).toBeInTheDocument()
  })
})
