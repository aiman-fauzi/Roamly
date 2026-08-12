import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import QuestionnairePage from './page'

import { createClient } from '@/lib/supabase/server'
import { getCachedExchangeRate, resolveExchangeRate } from '@/services/exchangeRateService'
import { getProfile } from '@/services/profileService'
import { getTripById } from '@/services/tripService'
import { ensureUser } from '@/services/userService'

vi.mock('@/components/features/questionnaire/QuestionnaireShell', () => ({
  QuestionnaireShell: ({
    tripId,
    initialDestination,
    surveyBudgetCurrency,
  }: {
    tripId: string
    initialDestination?: string
    surveyBudgetCurrency?: { currency: string; conversionAvailable: boolean }
  }) => (
    <div
      data-testid="questionnaire-shell"
      data-trip-id={tripId}
      data-destination={initialDestination}
      data-currency={surveyBudgetCurrency?.currency}
    />
  ),
}))

vi.mock('@/lib/supabase/server', () => ({
  createClient: vi.fn(),
}))

vi.mock('@/services/tripService', () => ({
  getTripById: vi.fn(),
}))

vi.mock('@/services/profileService', () => ({
  getProfile: vi.fn(),
}))

vi.mock('@/services/exchangeRateService', () => ({
  getCachedExchangeRate: vi.fn(),
  resolveExchangeRate: vi.fn(),
}))

vi.mock('@/services/userService', () => ({
  ensureUser: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`)
  }),
}))

describe('QuestionnairePage', () => {
  const getUser = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(createClient).mockResolvedValue({ auth: { getUser } } as never)
    getUser.mockResolvedValue({
      data: {
        user: {
          id: 'owner-user-id',
          email: 'owner@example.com',
        },
      },
      error: null,
    })
    vi.mocked(ensureUser).mockResolvedValue({ id: 'owner-user-id' } as never)
    vi.mocked(getTripById).mockResolvedValue({ id: 'trip-id' } as never)
    vi.mocked(getProfile).mockResolvedValue({ preferredCurrency: 'MYR' } as never)
    vi.mocked(getCachedExchangeRate).mockResolvedValue(null)
    vi.mocked(resolveExchangeRate).mockResolvedValue({ rate: 4.7 } as never)
  })

  it('verifies authenticated ownership before rendering the questionnaire shell', async () => {
    const result = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })) as ReactElement<{ tripId: string; initialDestination?: string }>

    expect(ensureUser).toHaveBeenCalledWith('owner-user-id', 'owner@example.com')
    expect(getTripById).toHaveBeenCalledWith('trip-id', 'owner-user-id')
    expect(result.props.tripId).toBe('trip-id')
  })

  it('shows a recovery state when the trip is not owned by the session user', async () => {
    vi.mocked(getTripById).mockResolvedValue(null)

    const result = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })) as ReactElement

    expect(getTripById).toHaveBeenCalledWith('trip-id', 'owner-user-id')
    expect(typeof result.type).toBe('function')
    expect((result.type as { name?: string }).name).toBe('TripUnavailable')
  })

  it('redirects unauthenticated requests to login with next path', async () => {
    getUser.mockResolvedValue({
      data: { user: null },
      error: { name: 'AuthSessionMissingError', status: 400 },
    })

    await expect(
      QuestionnairePage({
        params: Promise.resolve({ tripId: 'trip-id' }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow('NEXT_REDIRECT:/login?next=%2Ftrips%2Ftrip-id%2Fquestionnaire')
  })

  it('passes only a server-validated destination preselection', async () => {
    const supported = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({ destination: 'bangkok' }),
    })) as ReactElement<{ initialDestination?: string }>
    const unsupported = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({ destination: 'singapore' }),
    })) as ReactElement<{ initialDestination?: string }>

    expect(supported.props.initialDestination).toBe('Bangkok')
    expect(unsupported.props.initialDestination).toBeUndefined()
  })

  it('resolves the profile currency on the server before rendering the budget step', async () => {
    const result = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })) as ReactElement<{ surveyBudgetCurrency?: { currency: string; rate: number } }>

    expect(resolveExchangeRate).toHaveBeenCalledWith({ baseCurrency: 'USD', quoteCurrency: 'MYR' })
    expect(result.props.surveyBudgetCurrency).toMatchObject({ currency: 'MYR', rate: 4.7 })
  })

  it('uses a verified cached rate before making another exchange-rate request', async () => {
    vi.mocked(getCachedExchangeRate).mockResolvedValue({ rate: 4.7 } as never)

    await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })

    expect(resolveExchangeRate).not.toHaveBeenCalled()
  })

  it('gives an explicit trip currency precedence over the profile currency', async () => {
    vi.mocked(getTripById).mockResolvedValue({
      id: 'trip-id',
      travelProfile: { currency: 'THB', originAirportCode: 'BKK', originCountry: 'Thailand' },
    } as never)
    vi.mocked(resolveExchangeRate).mockResolvedValue({ rate: 36.5 } as never)

    const result = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })) as ReactElement<{ surveyBudgetCurrency?: { currency: string } }>

    expect(result.props.surveyBudgetCurrency?.currency).toBe('THB')
  })

  it('falls back to USD instead of relabeling a budget when rate lookup is unavailable', async () => {
    vi.mocked(resolveExchangeRate).mockRejectedValue(new Error('rate unavailable'))

    const result = (await QuestionnairePage({
      params: Promise.resolve({ tripId: 'trip-id' }),
      searchParams: Promise.resolve({}),
    })) as ReactElement<{
      surveyBudgetCurrency?: { currency: string; conversionAvailable: boolean }
    }>

    expect(result.props.surveyBudgetCurrency).toMatchObject({
      currency: 'USD',
      conversionAvailable: false,
    })
  })
})
