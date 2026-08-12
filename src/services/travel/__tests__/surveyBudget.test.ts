import { describe, expect, it } from 'vitest'

import {
  activeSurveyBudgetAmount,
  canonicalSurveyBudgetAmount,
  createSurveyBudgetCurrencyConfig,
  storedSurveyBudgetMoney,
  surveyBudgetRange,
} from '@/services/travel/surveyBudget'

describe('survey budget currency', () => {
  it('converts the canonical survey level into MYR and round-trips it without changing its tier', () => {
    const config = createSurveyBudgetCurrencyConfig(
      { currency: 'MYR', source: 'USER_PREFERRED' },
      4.7
    )

    expect(activeSurveyBudgetAmount(1_000, config)).toBe(4_700)
    expect(canonicalSurveyBudgetAmount(4_700, config)).toBe(1_000)
    expect(surveyBudgetRange(config)).toEqual({ min: 470, max: 235_000, step: 470 })
  })

  it('supports THB and keeps increasing canonical levels in the same order after conversion', () => {
    const config = createSurveyBudgetCurrencyConfig(
      { currency: 'THB', source: 'TRIP_SELECTED' },
      36.5
    )

    expect(activeSurveyBudgetAmount(1_000, config)).toBe(36_500)
    expect(activeSurveyBudgetAmount(1_100, config)).toBeGreaterThan(
      activeSurveyBudgetAmount(1_000, config)
    )
    expect(canonicalSurveyBudgetAmount(36_501, config)).toBe(1_000)
  })

  it('retains USD values without conversion and falls back honestly when no rate is available', () => {
    const usd = createSurveyBudgetCurrencyConfig({ currency: 'USD', source: 'USER_PREFERRED' })
    const unavailable = createSurveyBudgetCurrencyConfig(
      { currency: 'MYR', source: 'USER_PREFERRED' }
    )

    expect(activeSurveyBudgetAmount(1_000, usd)).toBe(1_000)
    expect(unavailable).toMatchObject({
      currency: 'USD',
      source: 'APPLICATION_FALLBACK',
      conversionAvailable: false,
    })
  })

  it('uses the stored survey currency and treats legacy records as USD', () => {
    expect(storedSurveyBudgetMoney({ budget: 4_700, budgetCurrency: 'MYR' })).toEqual({
      amount: '4700.00',
      currency: 'MYR',
    })
    expect(storedSurveyBudgetMoney({ budget: 1_000 })).toEqual({
      amount: '1000.00',
      currency: 'USD',
    })
  })
})
