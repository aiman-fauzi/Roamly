'use client'

import { ImageOff, MapPin } from 'lucide-react'
import Image from 'next/image'
import { useEffect, useState } from 'react'

import type { DestinationVisualImage } from '@/services/destinations/destinationVisualService'

type DestinationVisualVariant = 'hero' | 'card' | 'header'

interface DestinationVisualMediaProps {
  destinationName: string
  image: DestinationVisualImage | null | undefined
  variant?: DestinationVisualVariant
  preload?: boolean
  showAttribution?: boolean
  className?: string
}

const VARIANT_CLASS_NAMES: Record<DestinationVisualVariant, string> = {
  hero: 'aspect-video',
  card: 'aspect-[4/3]',
  header: 'aspect-video',
}

const VARIANT_SIZES: Record<DestinationVisualVariant, string> = {
  hero: '(max-width: 1023px) 100vw, 46vw',
  card: '(max-width: 639px) 88px, 144px',
  header: '(max-width: 1023px) 100vw, 420px',
}

export function DestinationVisualMedia({
  destinationName,
  image,
  variant = 'hero',
  preload = false,
  showAttribution = true,
  className = '',
}: DestinationVisualMediaProps) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [image?.id])

  const fallbackLabel = `${destinationName} destination photo unavailable`
  const canDisplayImage = Boolean(image && !failed)

  return (
    <figure
      className={`relative overflow-hidden bg-atlas-50 ${VARIANT_CLASS_NAMES[variant]} ${className}`}
    >
      {canDisplayImage && image ? (
        <Image
          fill
          src={image.url}
          alt={image.altText}
          sizes={VARIANT_SIZES[variant]}
          preload={preload}
          className="object-cover"
          onError={() => setFailed(true)}
          data-testid="destination-visual-image"
        />
      ) : (
        <div
          role="img"
          aria-label={fallbackLabel}
          data-testid="destination-visual-fallback"
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-atlas-50 px-4 text-center text-sm font-medium text-atlas-700"
        >
          {image ? (
            <ImageOff aria-hidden="true" className="h-5 w-5" />
          ) : (
            <MapPin aria-hidden="true" className="h-5 w-5" />
          )}
          <span>{image ? 'Photo unavailable' : 'Destination photo coming soon'}</span>
        </div>
      )}

      {canDisplayImage && image && showAttribution && (
        <figcaption className="absolute bottom-0 left-0 right-0 border-t border-white/20 bg-neutral-950/75 px-3 py-2 text-xs text-white">
          <a
            href={image.pageUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium hover:underline focus:outline-none focus:ring-2 focus:ring-white"
            aria-label={`View photo attribution for ${destinationName} on Wikimedia Commons`}
          >
            {image.attribution}
          </a>
        </figcaption>
      )}
    </figure>
  )
}
