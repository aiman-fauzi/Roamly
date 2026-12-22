import { describe, expect, it, vi } from 'vitest'

import { createLeafletDestinationMapAdapter } from './leafletDestinationMapAdapter'

import { SUPPORTED_DESTINATIONS } from '@/services/destinations/supportedDestinations'

describe('destination map adapter', () => {
  it('does not move the map while it is hidden on small screens', async () => {
    // jsdom gives every element a size of 0 x 0, the same as a hidden map on a phone.
    const L = await import('leaflet')
    const flyTo = vi.spyOn(L.Map.prototype, 'flyTo')
    const setView = vi.spyOn(L.Map.prototype, 'setView')
    const container = document.createElement('div')
    document.body.append(container)
    const adapter = await createLeafletDestinationMapAdapter(container, vi.fn())
    adapter.render([...SUPPORTED_DESTINATIONS], 'bangkok', vi.fn())

    setView.mockClear()

    adapter.fitBounds()
    adapter.focus('bangkok', true)
    adapter.focus('bangkok', false)

    expect(flyTo).not.toHaveBeenCalled()
    expect(setView).not.toHaveBeenCalled()
    adapter.destroy()
  })
})
