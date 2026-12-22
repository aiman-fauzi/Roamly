import Link from 'next/link'

import { SampleRouteMap } from '@/components/features/landing/SampleRouteMap'
import { Logo } from '@/components/layout/Logo'
import { ROUTES } from '@/constants/routes'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      <aside className="hidden flex-col bg-neutral-100 p-10 lg:flex">
        <Link href={ROUTES.HOME} className="self-start rounded-md">
          <Logo />
        </Link>
        <div className="flex flex-1 items-center justify-center py-8">
          <SampleRouteMap className="max-h-[68vh] w-full max-w-[480px]" />
        </div>
        <p className="text-neutral-600">Sample trip: three days in Kuala Lumpur</p>
      </aside>
      <main className="flex min-h-screen flex-col px-4 py-6 sm:px-6 lg:justify-center">
        <Link href={ROUTES.HOME} className="mb-10 self-start rounded-md lg:hidden">
          <Logo />
        </Link>
        <div className="mx-auto w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
