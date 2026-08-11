import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { HomeView } from '@/components/features/home/HomeView'
import { ROUTES } from '@/constants/routes'
import { DestinationVisualService } from '@/services/destinations/destinationVisualService'
import { HomeService } from '@/services/home/homeService'
import { getCurrentProfileSummary } from '@/services/profileCompletion'

export const metadata: Metadata = {
  title: 'Home',
}

export default async function DashboardPage() {
  const summary = await getCurrentProfileSummary()
  if (!summary) redirect(ROUTES.LOGIN)
  if (!summary.profile.profileComplete) redirect(ROUTES.PROFILE_SETUP)
  const [homeData, destinationVisuals] = await Promise.all([
    new HomeService().getForUser(summary.profile.userId),
    new DestinationVisualService().getAll(),
  ])

  return (
    <HomeView
      displayName={summary.profile.displayName || 'traveller'}
      initialData={homeData}
      destinationVisuals={destinationVisuals}
    />
  )
}
