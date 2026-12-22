'use client'

import 'leaflet/dist/leaflet.css'

import { Map, WifiOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import type { DestinationMapAdapter } from './map/DestinationMapAdapter'

import { validateDestinationMapPoints } from '@/lib/maps/destinationMapPoints'
import {
  SUPPORTED_DESTINATIONS,
  type SupportedDestinationSlug,
} from '@/services/destinations/supportedDestinations'

interface DestinationDiscoveryMapProps {
  selectedSlug: SupportedDestinationSlug | null
  onSelect: (slug: SupportedDestinationSlug) => void
  className?: string
}

const VALID_MAP_POINTS = validateDestinationMapPoints(SUPPORTED_DESTINATIONS).validPoints

export function DestinationDiscoveryMap({
  selectedSlug,
  onSelect,
  className = '',
}: DestinationDiscoveryMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const adapterRef = useRef<DestinationMapAdapter | null>(null)
  const onSelectRef = useRef(onSelect)
  const [ready, setReady] = useState(false)
  const [providerFailed, setProviderFailed] = useState(false)
  const [reducedMotion, setReducedMotion] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    let active = true
    void import('./map/leafletDestinationMapAdapter')
      .then(({ createLeafletDestinationMapAdapter }) =>
        createLeafletDestinationMapAdapter(container, () => setProviderFailed(true))
      )
      .then((adapter) => {
        if (!active) {
          adapter.destroy()
          return
        }
        adapterRef.current = adapter
        adapter.render(VALID_MAP_POINTS, selectedSlug, (slug) => onSelectRef.current(slug))
        adapter.fitBounds()
        setReady(true)
      })
      .catch(() => setProviderFailed(true))

    return () => {
      active = false
      adapterRef.current?.destroy()
      adapterRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!ready) return
    adapterRef.current?.render(VALID_MAP_POINTS, selectedSlug, (slug) => onSelectRef.current(slug))
    if (selectedSlug) adapterRef.current?.focus(selectedSlug, !reducedMotion)
    else adapterRef.current?.fitBounds()
  }, [ready, reducedMotion, selectedSlug])

  useEffect(() => {
    const container = containerRef.current
    const adapter = adapterRef.current
    if (!ready || !container || !adapter || typeof ResizeObserver === 'undefined') return

    const syncVisibleSize = () => {
      const { width, height } = container.getBoundingClientRect()
      if (width <= 0 || height <= 0) return
      adapter.resize()
      if (selectedSlug) adapter.focus(selectedSlug, !reducedMotion)
      else adapter.fitBounds()
    }
    const observer = new ResizeObserver(syncVisibleSize)
    observer.observe(container)
    syncVisibleSize()
    return () => observer.disconnect()
  }, [ready, reducedMotion, selectedSlug])

  return (
    <div className={`relative min-h-[320px] overflow-hidden bg-neutral-100 ${className}`}>
      <div
        ref={containerRef}
        className="absolute inset-0"
        aria-label="Supported destinations map"
      />
      {!ready && !providerFailed && (
        <div className="absolute inset-0 grid place-items-center text-sm font-medium text-neutral-600">
          <span className="flex items-center gap-2">
            <Map aria-hidden="true" className="h-4 w-4" />
            Loading map
          </span>
        </div>
      )}
      {providerFailed && (
        <div className="absolute bottom-3 left-3 right-3 z-[500] flex items-center gap-2 rounded-md bg-white/95 px-3 py-2 text-xs font-medium text-neutral-700 shadow-card">
          <WifiOff aria-hidden="true" className="h-4 w-4 shrink-0" />
          Map tiles are unavailable. Destination search is still available.
        </div>
      )}
    </div>
  )
}
