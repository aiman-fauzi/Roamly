import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { ActivitiesStep } from '@/components/features/questionnaire/steps/ActivitiesStep'
import { DEFAULT_QUESTIONNAIRE_ANSWERS } from '@/lib/validations/questionnaireValidation'

describe('ActivitiesStep', () => {
  it('renders Entertainment as an accessible, keyboard-selectable activity option', async () => {
    const user = userEvent.setup()
    const updateAnswer = vi.fn()

    render(
      <ActivitiesStep
        answers={DEFAULT_QUESTIONNAIRE_ANSWERS}
        updateAnswer={updateAnswer}
      />
    )

    const entertainment = screen.getByRole('button', { name: 'Entertainment' })
    expect(entertainment).toHaveAttribute('aria-pressed', 'false')
    expect(entertainment).toHaveClass('min-h-11')
    expect(entertainment.parentElement).toHaveClass('sm:grid-cols-2')

    entertainment.focus()
    await user.keyboard('{Enter}')

    expect(updateAnswer).toHaveBeenCalledWith('activityPreferences', ['entertainment'])
  })

  it('allows Entertainment to be toggled with another activity', async () => {
    const user = userEvent.setup()
    const updateAnswer = vi.fn()

    render(
      <ActivitiesStep
        answers={{ ...DEFAULT_QUESTIONNAIRE_ANSWERS, activityPreferences: ['museums'] }}
        updateAnswer={updateAnswer}
      />
    )

    await user.click(screen.getByRole('button', { name: 'Entertainment' }))
    expect(updateAnswer).toHaveBeenCalledWith('activityPreferences', ['museums', 'entertainment'])
  })
})
