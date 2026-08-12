import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import { QuestionnaireShell } from '@/components/features/questionnaire/QuestionnaireShell'
import { ROUTES } from '@/constants/routes'
import { getOptionalAuthenticatedUser } from '@/lib/auth/serverAuth'
import { getSupportedDestinationBySlug } from '@/services/destinations/supportedDestinations'
import { getCachedExchangeRate, resolveExchangeRate } from '@/services/exchangeRateService'
import { getProfile } from '@/services/profileService'
import { resolveTravelCurrency } from '@/services/travel/currencyPolicy'
import { createSurveyBudgetCurrencyConfig } from '@/services/travel/surveyBudget'
import { getTripById } from '@/services/tripService'
import { ensureUser } from '@/services/userService'

export const metadata: Metadata = {
  title: 'Plan Your Trip',
}

function TripUnavailable() {
  return (
    <div className="mx-auto max-w-xl rounded-card bg-white p-8 text-center shadow-card">
      <div
        aria-hidden="true"
        className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary-50 text-xl font-bold text-primary-700"
      >
        ?
      </div>
      <h1 className="mt-5 text-heading text-neutral-900">Trip unavailable</h1>
      <p className="mt-3 text-neutral-700">
        This trip could not be opened from the current session. It may have been deleted, or it may
        belong to another account.
      </p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href={ROUTES.DASHBOARD}
          className="transition-ui inline-flex min-h-11 items-center justify-center rounded-card bg-primary-500 px-5 py-2.5 text-base font-semibold text-white shadow-card hover:bg-primary-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          Back to dashboard
        </Link>
        <Link
          href={ROUTES.NEW_TRIP}
          className="transition-ui inline-flex min-h-11 items-center justify-center rounded-card border border-neutral-200 bg-white px-5 py-2.5 text-base font-semibold text-neutral-900 shadow-card hover:bg-neutral-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2"
        >
          Start a new trip
        </Link>
      </div>
    </div>
  )
}

export default async function QuestionnairePage({
  params,
  searchParams,
}: {
  params: Promise<{ tripId: string }>
  searchParams: Promise<{ destination?: string | string[] }>
}) {
  const { tripId } = await params
  const query = await searchParams
  const user = await getOptionalAuthenticatedUser()

  if (!user) {
    redirect(`${ROUTES.LOGIN}?next=${encodeURIComponent(ROUTES.tripQuestionnaire(tripId))}`)
  }

  await ensureUser(user.id, user.email)
  const trip = await getTripById(tripId, user.id)
  if (!trip) return <TripUnavailable />

  const profile = await getProfile(user.id)
  const currencyResolution = resolveTravelCurrency({
    tripCurrency: trip.travelProfile?.currency,
    userPreferredCurrency: profile?.preferredCurrency,
    originAirportCode: trip.travelProfile?.originAirportCode,
    originCountry: trip.travelProfile?.originCountry,
  })
  let surveyBudgetCurrency = createSurveyBudgetCurrencyConfig(currencyResolution)
  if (currencyResolution.currency !== 'USD') {
    try {
      const exchangeRate =
        (await getCachedExchangeRate({
          baseCurrency: 'USD',
          quoteCurrency: currencyResolution.currency,
        })) ??
        (await resolveExchangeRate({
          baseCurrency: 'USD',
          quoteCurrency: currencyResolution.currency,
        }))
      surveyBudgetCurrency = createSurveyBudgetCurrencyConfig(currencyResolution, exchangeRate.rate)
    } catch {
      surveyBudgetCurrency = createSurveyBudgetCurrencyConfig(currencyResolution)
    }
  }

  const requestedDestination = typeof query.destination === 'string' ? query.destination : null
  const destination = getSupportedDestinationBySlug(requestedDestination)

  return (
    <QuestionnaireShell
      tripId={tripId}
      initialDestination={destination?.name}
      surveyBudgetCurrency={surveyBudgetCurrency}
    />
  )
}
