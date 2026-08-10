import { act, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { DestinationDiscoveryMap } from './DestinationDiscoveryMap'

import { validateDestinationMapPoints } from '@/lib/maps/destinationMapPoints'
import { SUPPORTED_DESTINATIONS } from '@/services/destinations/supportedDestinations'

const mocks = vi.hoisted(() => ({
  render: vi.fn(),
  focus: vi.fn(),
  fitBounds: vi.fn(),
  destroy: vi.fn(),
  tileFailure: null as (() => void) | null,
}))

vi.mock('./map/leafletDestinationMapAdapter', () => ({
  createLeafletDestinationMapAdapter: vi.fn(
    async (_container: HTMLElement, onTileFailure: () => void) => {
      mocks.tileFailure = onTileFailure
      return {
        render: mocks.render,
        focus: mocks.focus,
        fitBounds: mocks.fitBounds,
        destroy: mocks.destroy,
      }
    }
  ),
}))

afterEach(() => {
  vi.clearAllMocks()
  mocks.tileFailure = null
  vi.unstubAllGlobals()
})

describe('DestinationDiscoveryMap', () => {
  it('renders exactly the three validated supported destination markers', async () => {
    render(<DestinationDiscoveryMap selectedSlug={null} onSelect={vi.fn()} />)

    await waitFor(() => expect(mocks.render).toHaveBeenCalled())
    expect(mocks.render.mock.calls.at(-1)?.[0]).toHaveLength(3)
    expect(mocks.fitBounds).toHaveBeenCalled()
  })

  it('sends marker clicks back through the shared destination selection callback', async () => {
    const onSelect = vi.fn()
    render(<DestinationDiscoveryMap selectedSlug={null} onSelect={onSelect} />)
    await waitFor(() => expect(mocks.render).toHaveBeenCalled())

    const markerSelect = mocks.render.mock.calls.at(-1)?.[2] as (slug: 'phu-quoc') => void
    act(() => markerSelect('phu-quoc'))

    expect(onSelect).toHaveBeenCalledWith('phu-quoc')
  })

  it('disables focus animation when reduced motion is requested', async () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn().mockReturnValue({
        matches: true,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })
    )
    render(<DestinationDiscoveryMap selectedSlug="bangkok" onSelect={vi.fn()} />)

    await waitFor(() => expect(mocks.focus).toHaveBeenCalledWith('bangkok', false))
  })

  it('reports tile failure without removing the map surface', async () => {
    render(<DestinationDiscoveryMap selectedSlug={null} onSelect={vi.fn()} />)
    await waitFor(() => expect(mocks.tileFailure).toBeTypeOf('function'))

    act(() => mocks.tileFailure?.())

    expect(screen.getByText(/Map tiles are unavailable/i)).toBeVisible()
    expect(screen.getByLabelText('Supported destinations map')).toBeInTheDocument()
  })

  it('filters invalid coordinates and duplicate slugs before rendering', () => {
    const invalid = {
      ...SUPPORTED_DESTINATIONS[0],
      destinationId: 'destination:invalid',
      slug: 'bangkok' as const,
      latitude: 120,
    }
    const validation = validateDestinationMapPoints([...SUPPORTED_DESTINATIONS, invalid])

    expect(validation.validPoints).toHaveLength(3)
    expect(validation.skippedPointCount).toBe(1)
  })
})
