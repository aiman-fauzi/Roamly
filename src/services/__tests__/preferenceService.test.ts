import { beforeEach, describe, expect, it, vi } from 'vitest'

import { upsertPreferenceSet } from '@/services/preferenceService'

const { upsert } = vi.hoisted(() => ({ upsert: vi.fn() }))

vi.mock('@/db/client', () => ({
  prisma: {
    preferenceSet: { upsert },
  },
}))

const commonInput = {
  destination: 'Kuala Lumpur',
  budget: 4_700,
  durationDays: 4,
  groupSize: 2,
  travelStyles: ['cultural'],
  accommodationType: 'hotel',
  transportationPreference: 'rail',
  foodPreferences: ['local food'],
  activityPreferences: ['museums'],
}

describe('upsertPreferenceSet', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    upsert.mockResolvedValue({ id: 'preferences-1' })
  })

  it('uses one trip-keyed upsert and records both the active and canonical budget currency values', async () => {
    await upsertPreferenceSet('trip-1', {
      ...commonInput,
      budgetCurrency: 'MYR',
      budgetBaseUsd: 1_000,
    })

    expect(upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { tripId: 'trip-1' },
        update: expect.objectContaining({ budget: 4_700, budgetCurrency: 'MYR', budgetBaseUsd: 1_000 }),
        create: expect.objectContaining({ budget: 4_700, budgetCurrency: 'MYR', budgetBaseUsd: 1_000 }),
      })
    )
  })

  it('does not overwrite currency metadata when a legacy caller submits the existing payload shape', async () => {
    await upsertPreferenceSet('trip-1', commonInput)

    const args = upsert.mock.calls[0]?.[0]
    expect(args.where).toEqual({ tripId: 'trip-1' })
    expect(args.update).not.toHaveProperty('budgetCurrency')
    expect(args.update).not.toHaveProperty('budgetBaseUsd')
    expect(args.create).toMatchObject({ budgetCurrency: null, budgetBaseUsd: null })
  })
})
