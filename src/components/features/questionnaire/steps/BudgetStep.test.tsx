import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { BudgetStep } from '@/components/features/questionnaire/steps/BudgetStep'
import { DEFAULT_QUESTIONNAIRE_ANSWERS } from '@/lib/validations/questionnaireValidation'
import { createSurveyBudgetCurrencyConfig } from '@/services/travel/surveyBudget'

describe('BudgetStep', () => {
  it('shows an exact MYR budget and maps the range selection back to the canonical tier', () => {
    const updateAnswer = vi.fn()
    render(
      <BudgetStep
        answers={DEFAULT_QUESTIONNAIRE_ANSWERS}
        updateAnswer={updateAnswer}
        surveyBudgetCurrency={createSurveyBudgetCurrencyConfig(
          { currency: 'MYR', source: 'USER_PREFERRED' },
          4.7
        )}
      />
    )

    const slider = screen.getByRole('slider', { name: 'Total trip budget' })
    expect(screen.getByText(/RM\s*4,700/)).toBeVisible()
    expect(slider).toHaveAttribute('aria-valuetext', expect.stringMatching(/RM\s*4,700/))

    fireEvent.change(slider, { target: { value: '9400' } })
    expect(updateAnswer).toHaveBeenCalledWith('budget', 2_000)
  })

  it('uses a clear THB currency code and an honest USD fallback when conversion is unavailable', () => {
    const { rerender } = render(
      <BudgetStep
        answers={DEFAULT_QUESTIONNAIRE_ANSWERS}
        updateAnswer={vi.fn()}
        surveyBudgetCurrency={createSurveyBudgetCurrencyConfig(
          { currency: 'THB', source: 'TRIP_SELECTED' },
          36.5
        )}
      />
    )
    expect(screen.getByText(/THB\s*36,500/)).toBeVisible()

    rerender(
      <BudgetStep
        answers={DEFAULT_QUESTIONNAIRE_ANSWERS}
        updateAnswer={vi.fn()}
        surveyBudgetCurrency={createSurveyBudgetCurrencyConfig({
          currency: 'MYR',
          source: 'USER_PREFERRED',
        })}
      />
    )
    expect(screen.getByRole('status')).toHaveTextContent(/saved in USD/i)
  })
})
