import type { Metadata } from 'next'

import { ProfileCard } from '@/components/features/profile/ProfileCard'

export const metadata: Metadata = { title: 'Profile' }

export default function ProfilePage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <section>
        <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900">Profile</h1>
        <p className="mt-3 max-w-2xl text-neutral-700">
          Roamly uses these details for currency, language and place suggestions.
        </p>
      </section>
      <ProfileCard />
    </div>
  )
}
