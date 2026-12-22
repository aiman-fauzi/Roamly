import type * as Leaflet from 'leaflet'

import type { DestinationMapAdapter } from './DestinationMapAdapter'

import type { SupportedDestination } from '@/services/destinations/supportedDestinations'

export async function createLeafletDestinationMapAdapter(
  container: HTMLElement,
  onTileFailure: () => void
): Promise<DestinationMapAdapter> {
  const L = await import('leaflet')
  const map = L.map(container, {
    zoomControl: true,
    attributionControl: true,
    preferCanvas: true,
    minZoom: 3,
  }).setView([8.2, 103], 5)
  let tileFailureReported = false
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  })
    .on('tileerror', () => {
      if (tileFailureReported) return
      tileFailureReported = true
      onTileFailure()
    })
    .addTo(map)

  const markers = new Map<SupportedDestination['slug'], Leaflet.Marker>()
  const points = new Map<SupportedDestination['slug'], SupportedDestination>()

  function icon(destination: SupportedDestination, selected: boolean) {
    return L.divIcon({
      className: `roamly-destination-marker-shell${selected ? ' is-selected' : ''}`,
      html: `<span class="roamly-destination-marker"><strong>${destination.airportCode}</strong></span>`,
      iconSize: [46, 52],
      iconAnchor: [23, 48],
      popupAnchor: [0, -44],
    })
  }

  // Leaflet produces NaN coordinates, and throws, when it moves a map that has no size.
  // The map is hidden on phones until opened; the size observer then positions it.
  function isHidden(): boolean {
    const size = map.getSize()
    return size.x === 0 || size.y === 0
  }

  const adapter: DestinationMapAdapter = {
    render(destinations, selectedSlug, onSelect) {
      for (const marker of markers.values()) marker.removeFrom(map)
      markers.clear()
      points.clear()
      destinations.forEach((destination) => {
        const marker = L.marker([destination.latitude, destination.longitude], {
          keyboard: true,
          title: `${destination.name}, ${destination.country}`,
          alt: destination.name,
          icon: icon(destination, destination.slug === selectedSlug),
        }).addTo(map)
        const tooltip = document.createElement('span')
        tooltip.textContent = `${destination.name}, ${destination.country}`
        marker.bindTooltip(tooltip, { direction: 'top', offset: [0, -38] })
        marker.on('click', () => onSelect(destination.slug))
        markers.set(destination.slug, marker)
        points.set(destination.slug, destination)
      })
    },
    focus(slug, animate) {
      const point = points.get(slug)
      if (!point || isHidden()) return
      const destination = L.latLng(point.latitude, point.longitude)
      if (animate) map.flyTo(destination, Math.max(map.getZoom(), 8), { duration: 0.65 })
      else map.setView(destination, Math.max(map.getZoom(), 8), { animate: false })
      markers.get(slug)?.openTooltip()
    },
    fitBounds() {
      const values = [...points.values()]
      if (values.length === 0 || isHidden()) return
      map.fitBounds(L.latLngBounds(values.map((point) => [point.latitude, point.longitude])), {
        padding: [38, 38],
        maxZoom: 6,
        animate: false,
      })
    },
    resize() {
      map.invalidateSize({ animate: false })
    },
    destroy() {
      for (const marker of markers.values()) marker.removeFrom(map)
      markers.clear()
      map.remove()
    },
  }

  window.setTimeout(() => map.invalidateSize(), 0)
  return adapter
}
