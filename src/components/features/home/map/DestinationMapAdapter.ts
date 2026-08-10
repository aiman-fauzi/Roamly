import type { SupportedDestination } from '@/services/destinations/supportedDestinations'

export interface DestinationMapAdapter {
  render(
    destinations: readonly SupportedDestination[],
    selectedSlug: string | null,
    onSelect: (slug: SupportedDestination['slug']) => void
  ): void
  focus(slug: SupportedDestination['slug'], animate: boolean): void
  fitBounds(): void
  resize(): void
  destroy(): void
}
