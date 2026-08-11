import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import DashboardPage from './page'

import { getCurrentProfileSummary } from '@/services/profileCompletion'

const mocks = vi.hoisted(() => ({ getForUser: vi.fn(), getAllDestinationVisuals: vi.fn() }))

vi.mock('@/components/features/home/HomeView', () => ({
  HomeView: ({ displayName }: { displayName: string }) => <div>{displayName}</div>,
}))

vi.mock('@/services/home/homeService', () => ({
  HomeService: class {
    getForUser = mocks.getForUser
  },
}))

vi.mock('@/services/destinations/destinationVisualService', () => ({
  DestinationVisualService: class {
    getAll = mocks.getAllDestinationVisuals
  },
}))

vi.mock('@/services/profileCompletion', () => ({
  getCurrentProfileSummary: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

describe('authenticated Home page', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getForUser.mockResolvedValue({ activeTrip: null, recentTrips: [] })
    mocks.getAllDestinationVisuals.mockResolvedValue([])
  })

  it('redirects a logged-out visitor before loading any trip data', async () => {
    vi.mocked(getCurrentProfileSummary).mockResolvedValue(null)

    await expect(DashboardPage()).rejects.toThrow('NEXT_REDIRECT:/login')
    expect(mocks.getForUser).not.toHaveBeenCalled()
  })

  it('loads Home data only for the authenticated profile owner', async () => {
    vi.mocked(getCurrentProfileSummary).mockResolvedValue({
      profile: {
        userId: 'owner-1',
        displayName: 'Aiman',
        profileComplete: true,
      },
    } as never)

    const result = (await DashboardPage()) as ReactElement<{ displayName: string }>

    expect(mocks.getForUser).toHaveBeenCalledWith('owner-1')
    expect(mocks.getAllDestinationVisuals).toHaveBeenCalledOnce()
    expect(result.props.displayName).toBe('Aiman')
  })
})
