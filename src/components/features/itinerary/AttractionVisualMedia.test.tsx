import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AttractionVisualMedia } from './AttractionVisualMedia'

vi.mock('next/image', () => ({
  default: ({ fill: _fill, ...props }: Record<string, unknown>) => <img {...props} />,
}))

const image = {
  curationKey: 'attraction-visual:kuala-lumpur:saloma-link:saloma-link-bridge-04-jpg',
  url: 'https://upload.wikimedia.org/wikipedia/commons/4/41/Saloma_Link_Bridge_04.jpg',
  altText: 'Saloma Link pedestrian bridge in Kuala Lumpur.',
  attribution: 'Photo by Renek78, CC BY-SA 4.0',
  licenseName: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  pageUrl: 'https://commons.wikimedia.org/wiki/File:Saloma_Link_Bridge_04.jpg',
}

describe('AttractionVisualMedia', () => {
  it('renders only an exact attraction visual with a safe, attributable source link', () => {
    render(<AttractionVisualMedia attractionName="Saloma Link" image={image} />)

    expect(screen.getByRole('img', { name: image.altText })).toHaveAttribute('src', image.url)
    const credit = screen.getByRole('link', {
      name: 'View photo credit for Saloma Link on Wikimedia Commons',
    })
    expect(credit).toHaveAttribute('href', image.pageUrl)
    expect(credit).toHaveAttribute('target', '_blank')
    expect(credit).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('does not render a destination-level visual as an attraction photo', () => {
    render(
      <AttractionVisualMedia
        attractionName="Saloma Link"
        image={{ ...image, curationKey: 'destination-visual:kuala-lumpur:skyline' }}
      />
    )

    expect(screen.queryByTestId('attraction-visual-image')).not.toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Saloma Link photo unavailable' })).toBeVisible()
  })

  it('uses a stable fallback if no reviewed visual exists or the image request fails', () => {
    const { rerender } = render(<AttractionVisualMedia attractionName="REXKL" image={null} />)
    expect(screen.getByRole('img', { name: 'REXKL photo unavailable' })).toBeVisible()

    rerender(<AttractionVisualMedia attractionName="Saloma Link" image={image} />)
    fireEvent.error(screen.getByRole('img', { name: image.altText }))

    expect(screen.getByRole('img', { name: 'Saloma Link photo unavailable' })).toBeVisible()
  })
})
