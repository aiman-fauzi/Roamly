'use client'

import { ImageOff, MapPin } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import type { ItineraryItem } from '@/types/itinerary'

interface AttractionVisualMediaProps {
  attractionName: string
  image: ItineraryItem['image'] | null | undefined
  className?: string
}

function hasExactAttractionMapping(image: ItineraryItem['image'] | null | undefined): boolean {
  return Boolean(
    image?.curationKey?.startsWith('attraction-visual:') &&
      image.url &&
      image.altText &&
      image.pageUrl &&
      image.attribution
  )
}

export function AttractionVisualMedia({
  attractionName,
  image,
  className = '',
}: AttractionVisualMediaProps) {
  const [failed, setFailed] = useState(false)
  const hasExactImage = hasExactAttractionMapping(image)

  useEffect(() => {
    setFailed(false)
  }, [image?.curationKey, image?.url])

  const canDisplayImage = hasExactImage && !failed && image
  const fallbackLabel = `${attractionName} photo unavailable`

  return (
    <figure
      className={`relative aspect-[3/2] overflow-hidden rounded-md bg-neutral-100 ${className}`}
      data-testid="attraction-visual-media"
    >
      {canDisplayImage ? (
        <Image
          fill
          src={image.url}
          alt={image.altText ?? attractionName}
          sizes="(max-width: 639px) calc(100vw - 4rem), 160px"
          className="object-cover"
          onError={() => setFailed(true)}
          data-testid="attraction-visual-image"
        />
      ) : (
        <div
          role="img"
          aria-label={fallbackLabel}
          data-testid="attraction-visual-fallback"
          className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-neutral-100 px-3 text-center text-xs font-medium text-neutral-500"
        >
          {image ? (
            <ImageOff aria-hidden="true" className="h-5 w-5" />
          ) : (
            <MapPin aria-hidden="true" className="h-5 w-5" />
          )}
          <span>Photo pending review</span>
        </div>
      )}

      {canDisplayImage && (
        <figcaption className="absolute bottom-0 left-0 right-0 bg-neutral-950/75 px-2 py-1.5 text-[11px] leading-4 text-white">
          <a
            href={image.pageUrl ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate font-medium hover:underline focus:outline-none focus:ring-2 focus:ring-white"
            aria-label={`View photo credit for ${attractionName} on Wikimedia Commons`}
            title={image.attribution}
          >
            {image.attribution}
          </a>
        </figcaption>
      )}
    </figure>
  )
}
