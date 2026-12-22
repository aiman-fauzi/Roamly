import type { QuestionnaireStepProps } from './types'

import { Slider } from '@/components/ui/Slider'
import {
  activeSurveyBudgetAmount,
  canonicalSurveyBudgetAmount,
  createSurveyBudgetCurrencyConfig,
  surveyBudgetRange,
} from '@/services/travel/surveyBudget'
import { formatCurrency } from '@/utils/formatCurrency'

export function BudgetStep({
  answers,
  error,
  updateAnswer,
  surveyBudgetCurrency,
}: QuestionnaireStepProps) {
  const currencyConfig =
    surveyBudgetCurrency ??
    createSurveyBudgetCurrencyConfig({ currency: 'USD', source: 'APPLICATION_FALLBACK' }, 1)
  const range = surveyBudgetRange(currencyConfig)
  const activeBudget = activeSurveyBudgetAmount(answers.budget, currencyConfig)
  const formatBudget = (value: number) =>
    formatCurrency(value, currencyConfig.currency, {
      currencyDisplay: currencyConfig.currency === 'MYR' ? 'narrowSymbol' : 'code',
      locale: currencyConfig.currency === 'MYR' ? 'en-MY' : 'en-US',
      maximumFractionDigits: 0,
    })

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-heading text-neutral-900">What budget should we plan around?</h1>
        <p className="mt-2 text-neutral-700">
          Set your total trip budget in {currencyConfig.currency}. This is for the full trip, not
          per traveller.
        </p>
      </div>
      <div className="rounded-md border border-atlas-100 bg-atlas-50/60 p-4">
        <Slider
          label="Total trip budget"
          value={activeBudget}
          min={range.min}
          max={range.max}
          step={range.step}
          formatValue={formatBudget}
          ariaValueText={`${formatBudget(activeBudget)} total trip budget`}
          onChange={(value) =>
            updateAnswer('budget', canonicalSurveyBudgetAmount(value, currencyConfig))
          }
        />
        <p className="mt-3 text-sm text-neutral-700">
          Saved in <span className="font-semibold text-neutral-900">{currencyConfig.currency}</span>{' '}
          using a verified currency conversion.
        </p>
      </div>
      {!currencyConfig.conversionAvailable && (
        <p role="status" className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          A verified conversion is temporarily unavailable, so this budget is shown and will be
          saved in USD.
        </p>
      )}
      {error && <p role="alert" className="text-sm text-error-500">{error}</p>}
    </div>
  )
}
