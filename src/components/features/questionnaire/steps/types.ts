import type { QuestionnaireAnswers } from '@/lib/validations/questionnaireValidation'
import type { SurveyBudgetCurrencyConfig } from '@/services/travel/surveyBudget'

export interface QuestionnaireStepProps {
  answers: QuestionnaireAnswers
  error?: string
  updateAnswer: <K extends keyof QuestionnaireAnswers>(
    key: K,
    value: QuestionnaireAnswers[K]
  ) => void
  surveyBudgetCurrency?: SurveyBudgetCurrencyConfig
}
