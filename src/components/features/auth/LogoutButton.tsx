'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'

import { Button } from '@/components/ui/Button'
import { ROUTES } from '@/constants/routes'
import { clearClientCache } from '@/lib/cache/clientCache'
import { createClient } from '@/lib/supabase/client'

export function LogoutButton() {
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    clearClientCache()
    router.push(ROUTES.HOME)
    router.refresh()
  }

  return (
    <Button variant="ghost" size="sm" className="min-h-11" onClick={handleLogout}>
      <LogOut className="h-5 w-5 sm:hidden" aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">Sign out</span>
    </Button>
  )
}
