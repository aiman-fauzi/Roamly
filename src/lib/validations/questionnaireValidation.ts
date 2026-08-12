import { z } from 'zod'

import {
  BUDGET_MAX,
  BUDGET_MIN,
  BUDGET_STEP,
  DURATION_MAX,
  DURATION_MIN,
  GROUP_SIZE_MAX,
  GROUP_SIZE_MIN,
  TOTAL_STEPS,
} from '@/constants/questionnaire'
import {
  activeSurveyBudgetAmount,
  createSurveyBudgetCurrencyConfig,
  type SurveyBudgetCurrencyConfig,
} from '@/services/travel/surveyBudget'
import type { PreferenceSetInput } from '@/types/trip'

export interface QuestionnaireAnswers {
  destination: string
  budget: number
  durationDays: number
  groupSize: number
  travelStyles: string[]
  accommodationType: string[]
  transportationPreference: string
  foodPreferences: string[]
  activityPreferences: string[]
}

export interface ValidationResult {
  valid: boolean
  error?: string
}

export const DEFAULT_QUESTIONNAIRE_ANSWERS: QuestionnaireAnswers = {
  destination: '',
  budget: 1000,
  durationDays: 3,
  groupSize: 2,
  travelStyles: [],
  accommodationType: [],
  transportationPreference: '',
  foodPreferences: [],
  activityPreferences: [],
}

const destinationSchema = z
  .string()
  .transform((value) => value.trim())
  .refine((value) => value.length >= 2, 'Please enter your destination.')
  .refine((value) => value.length <= 100, 'Please keep the destination under 100 characters.')

const budgetSchema = z
  .number()
  .int('Please choose a whole-number budget.')
  .min(BUDGET_MIN, `Budget must be at least ${BUDGET_MIN}.`)
  .max(BUDGET_MAX, `Budget must be ${BUDGET_MAX} or less.`)
  .refine((value) => value % BUDGET_STEP === 0, `Budget must use ${BUDGET_STEP} increments.`)

const savedBudgetSchema = z.number().int('Please choose a whole-number budget.').positive()
const currencyCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Use a 3-letter currency code.')

const durationSchema = z
  .number()
  .int('Please choose a whole number of days.')
  .min(DURATION_MIN, `Trip duration must be at least ${DURATION_MIN} day.`)
  .max(DURATION_MAX, `Trip duration must be ${DURATION_MAX} days or fewer.`)

const groupSizeSchema = z
  .number()
  .int('Please choose a whole number of travelers.')
  .min(GROUP_SIZE_MIN, `Group size must be at least ${GROUP_SIZE_MIN}.`)
  .max(GROUP_SIZE_MAX, `Group size must be ${GROUP_SIZE_MAX} or fewer.`)

const selectionArraySchema = z.array(z.string().trim().min(1).max(80))

// This remains deliberately open to valid legacy preference values. The questionnaire
// supplies the canonical choices, including entertainment, without invalidating old trips.
export const activityPreferencesSchema = selectionArraySchema.max(12)

export const questionnaireAnswerSchema = z.object({
  destination: destinationSchema,
  budget: budgetSchema,
  durationDays: durationSchema,
  groupSize: groupSizeSchema,
  travelStyles: selectionArraySchema,
  accommodationType: selectionArraySchema,
  transportationPreference: z.string(),
  foodPreferences: selectionArraySchema,
  activityPreferences: activityPreferencesSchema,
})

function legacySelectionToArray(value: string | null | undefined): string[] {
  const trimmed = value?.trim() ?? ''
  return trimmed.length > 0 ? [trimmed] : []
}

export const preferenceSetInputSchema = z
  .object({
    destination: destinationSchema,
    budget: savedBudgetSchema,
    budgetCurrency: currencyCodeSchema.optional(),
    budgetBaseUsd: budgetSchema.optional(),
    durationDays: durationSchema,
    groupSize: groupSizeSchema,
    travelStyles: selectionArraySchema.optional(),
    travelStyle: z.string().nullable().optional(),
    accommodationType: z.string().nullable(),
    transportationPreference: z.string().nullable(),
    foodPreferences: selectionArraySchema,
    activityPreferences: activityPreferencesSchema,
  })
  .superRefine((value, ctx) => {
    const hasCurrency = value.budgetCurrency !== undefined
    const hasCanonicalBudget = value.budgetBaseUsd !== undefined
    if (hasCurrency !== hasCanonicalBudget) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: hasCurrency ? ['budgetBaseUsd'] : ['budgetCurrency'],
        message: 'Budget currency and canonical budget must be saved together.',
      })
    }
  })
  .transform(({ travelStyle, travelStyles, ...data }) => ({
    ...data,
    travelStyles: travelStyles ?? legacySelectionToArray(travelStyle),
  }))

function issueToResult(result: z.SafeParseReturnType<unknown, unknown>): ValidationResult {
  if (result.success) return { valid: true }
  return { valid: false, error: result.error.issues[0]?.message ?? 'Invalid answer.' }
}

export function validateQuestionnaireStep(
  step: number,
  answers: QuestionnaireAnswers
): ValidationResult {
  switch (step) {
    case 1:
      return issueToResult(destinationSchema.safeParse(answers.destination))
    case 2:
      return issueToResult(budgetSchema.safeParse(answers.budget))
    case 3:
      return issueToResult(durationSchema.safeParse(answers.durationDays))
    case 4:
      return issueToResult(groupSizeSchema.safeParse(answers.groupSize))
    case 5:
    case 6:
    case 7:
    case 8:
    case 9:
      return { valid: true }
    default:
      return { valid: false, error: `Step must be between 1 and ${TOTAL_STEPS}.` }
  }
}

export function validateAllQuestionnaireAnswers(answers: QuestionnaireAnswers): ValidationResult {
  const result = questionnaireAnswerSchema.safeParse(answers)
  return issueToResult(result)
}

function nullableSelection(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export function toPreferenceSetInput(
  answers: QuestionnaireAnswers,
  currencyConfig: SurveyBudgetCurrencyConfig = createSurveyBudgetCurrencyConfig(
    { currency: 'USD', source: 'APPLICATION_FALLBACK' },
    1
  )
): PreferenceSetInput {
  return {
    destination: destinationSchema.parse(answers.destination),
    budget: activeSurveyBudgetAmount(budgetSchema.parse(answers.budget), currencyConfig),
    budgetCurrency: currencyConfig.currency,
    budgetBaseUsd: answers.budget,
    durationDays: durationSchema.parse(answers.durationDays),
    groupSize: groupSizeSchema.parse(answers.groupSize),
    travelStyles: answers.travelStyles,
    accommodationType:
      answers.accommodationType.length > 0 ? answers.accommodationType.join(', ') : null,
    transportationPreference: nullableSelection(answers.transportationPreference),
    foodPreferences: answers.foodPreferences,
    activityPreferences: answers.activityPreferences,
  }
}
