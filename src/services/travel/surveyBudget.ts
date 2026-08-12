import { BUDGET_MAX, BUDGET_MIN, BUDGET_STEP } from '@/constants/questionnaire'
import type { TravelCurrencyResolution } from '@/services/travel/currencyPolicy'
import { money } from '@/services/travel/offers/money'

/**
 * Questionnaire budget choices have historically represented whole-trip USD amounts.
 * Keep that normalized scale stable while displaying and persisting a verified equivalent
 * in the traveller's resolved currency.
 */
export const SURVEY_BUDGET_BASE_CURRENCY = 'USD'

export interface SurveyBudgetCurrencyConfig extends TravelCurrencyResolution {
  baseCurrency: typeof SURVEY_BUDGET_BASE_CURRENCY
  /** One base-currency unit expressed in the active survey currency. */
  rate: number
  conversionAvailable: boolean
}

function roundForRangeInput(value: number): number {
  return Number(value.toFixed(6))
}

function validRate(value: number | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
}

export function createSurveyBudgetCurrencyConfig(
  resolution: TravelCurrencyResolution,
  rate?: number
): SurveyBudgetCurrencyConfig {
  if (resolution.currency === SURVEY_BUDGET_BASE_CURRENCY) {
    return {
      ...resolution,
      baseCurrency: SURVEY_BUDGET_BASE_CURRENCY,
      rate: 1,
      conversionAvailable: true,
    }
  }

  if (validRate(rate)) {
    return {
      ...resolution,
      baseCurrency: SURVEY_BUDGET_BASE_CURRENCY,
      rate,
      conversionAvailable: true,
    }
  }

  // Never relabel a USD amount when a rate is unavailable. The page can render
  // safely in the canonical currency and persist an honest USD selection.
  return {
    currency: SURVEY_BUDGET_BASE_CURRENCY,
    source: 'APPLICATION_FALLBACK',
    baseCurrency: SURVEY_BUDGET_BASE_CURRENCY,
    rate: 1,
    conversionAvailable: false,
  }
}

export function surveyBudgetRange(config: Pick<SurveyBudgetCurrencyConfig, 'rate'>) {
  return {
    min: roundForRangeInput(BUDGET_MIN * config.rate),
    max: roundForRangeInput(BUDGET_MAX * config.rate),
    step: roundForRangeInput(BUDGET_STEP * config.rate),
  }
}

export function activeSurveyBudgetAmount(
  canonicalUsdAmount: number,
  config: Pick<SurveyBudgetCurrencyConfig, 'rate'>
): number {
  return Math.round(canonicalUsdAmount * config.rate)
}

export function canonicalSurveyBudgetAmount(
  activeAmount: number,
  config: Pick<SurveyBudgetCurrencyConfig, 'rate'>
): number {
  const unrounded = activeAmount / config.rate
  const stepped = Math.round(unrounded / BUDGET_STEP) * BUDGET_STEP
  return Math.min(BUDGET_MAX, Math.max(BUDGET_MIN, stepped))
}

/** Legacy PreferenceSet rows were collected as USD before a currency field existed. */
export function storedSurveyBudgetMoney(input: {
  budget: number
  budgetCurrency?: string | null
}) {
  return money(input.budget, input.budgetCurrency ?? SURVEY_BUDGET_BASE_CURRENCY)
}
