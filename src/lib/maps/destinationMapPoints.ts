import type { SupportedDestination } from '@/services/destinations/supportedDestinations'

export interface DestinationMapPointValidation {
  validPoints: SupportedDestination[]
  skippedPointCount: number
}

function isValidCoordinate(latitude: number, longitude: number): boolean {
  return (
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180
  )
}

export function validateDestinationMapPoints(
  points: readonly SupportedDestination[]
): DestinationMapPointValidation {
  const seen = new Set<string>()
  const validPoints = points.filter((point) => {
    if (
      !point.destinationId ||
      !point.slug ||
      !point.name ||
      point.status !== 'supported' ||
      !isValidCoordinate(point.latitude, point.longitude) ||
      seen.has(point.slug)
    ) {
      return false
    }
    seen.add(point.slug)
    return true
  })
  return { validPoints, skippedPointCount: points.length - validPoints.length }
}
