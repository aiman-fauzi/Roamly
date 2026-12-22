'use client'

import { Plus } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import { LogoutButton } from '@/components/features/auth/LogoutButton'
import { Logo } from '@/components/layout/Logo'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/utils/cn'

const links = [
  { href: ROUTES.DASHBOARD, label: 'Home' },
  { href: ROUTES.PROFILE, label: 'Profile' },
]

export function Navbar() {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-[1100] border-b border-neutral-200 bg-white">
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8"
      >
        <div className="flex h-full items-center gap-2 sm:gap-8">
          <Link href={ROUTES.DASHBOARD} className="rounded-md text-neutral-900">
            <Logo collapse />
          </Link>
          <div className="flex h-full">
            {links.map((link) => {
              const active = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'transition-ui flex h-full items-center border-b-4 border-t-4 border-transparent px-2 text-base sm:px-3 font-semibold',
                    active
                      ? 'border-b-sunrise-500 text-neutral-900'
                      : 'text-neutral-600 hover:text-neutral-900'
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
          </div>
        </div>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href={ROUTES.NEW_TRIP}
            // Opening this page creates a draft, so it is never loaded ahead of the click.
            prefetch={false}
            className="transition-ui inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary-900 px-3 sm:px-4 text-base font-semibold text-white hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New trip
          </Link>
          <LogoutButton />
        </div>
      </nav>
    </header>
  )
}
