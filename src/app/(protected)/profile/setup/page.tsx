import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { ProfileForm } from '@/components/features/profile/ProfileForm'
import { ROUTES } from '@/constants/routes'
import { getCurrentProfileSummary } from '@/services/profileCompletion'

export const metadata: Metadata = {
  title: 'Complete Profile',
}

export default async function ProfileSetupPage() {
  const summary = await getCurrentProfileSummary()
  if (!summary) redirect(ROUTES.LOGIN)
  if (summary.profile.profileComplete) redirect(ROUTES.DASHBOARD)

  return (
    <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:items-start">
      <section className="lg:sticky lg:pt-6 lg:top-28">
        <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900">Set up your profile once</h1>
        <p className="mt-4 leading-7 text-neutral-700">
          Add your location, preferred currency, and travel interests once. Roamly uses them to shape budgets and recommendations.
        </p>
      </section>
      <ProfileForm mode="setup" />
    </div>
  )
}
