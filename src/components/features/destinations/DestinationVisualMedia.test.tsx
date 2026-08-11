import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { DestinationVisualMedia } from './DestinationVisualMedia'

vi.mock('next/image', () => ({
  default: ({ fill: _fill, preload: _preload, ...props }: Record<string, unknown>) => (
    <img {...props} />
  ),
}))

const image = {
  id: 'visual-1',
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
}

describe('DestinationVisualMedia', () => {
  it('renders accurate alternative text with a safe attribution link', () => {
    render(<DestinationVisualMedia destinationName="Bangkok" image={image} preload />)

    expect(screen.getByRole('img', { name: image.altText })).toHaveAttribute('src', image.url)
    const attribution = screen.getByRole('link', {
      name: 'View photo attribution for Bangkok on Wikimedia Commons',
    })
    expect(attribution).toHaveAttribute('href', image.pageUrl)
    expect(attribution).toHaveAttribute('target', '_blank')
    expect(attribution).toHaveAttribute('rel', 'noreferrer')
  })

  it('uses a stable, usable fallback when the image is missing or fails', () => {
    const { rerender } = render(<DestinationVisualMedia destinationName="Bangkok" image={null} />)
    expect(screen.getByTestId('destination-visual-fallback')).toHaveClass('absolute', 'inset-0')

    rerender(<DestinationVisualMedia destinationName="Bangkok" image={image} />)
    fireEvent.error(screen.getByRole('img', { name: image.altText }))

    expect(screen.getByRole('img', { name: 'Bangkok destination photo unavailable' })).toBeVisible()
    expect(
      screen.queryByRole('link', {
        name: 'View photo attribution for Bangkok on Wikimedia Commons',
      })
    ).not.toBeInTheDocument()
  })
})
