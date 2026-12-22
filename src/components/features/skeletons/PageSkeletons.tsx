import { Skeleton } from '@/components/ui/Skeleton'

function LoadingRegion({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}

export function HomeSkeleton() {
  return (
    <LoadingRegion label="Loading your trips">
      <div className="surface-panel grid overflow-hidden lg:grid-cols-2">
        <div className="space-y-4 p-5 sm:p-8 lg:p-10">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-5 w-full max-w-md" />
          <Skeleton className="!mt-8 h-14 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-28" />
          </div>
        </div>
        <Skeleton className="hidden min-h-[520px] rounded-none lg:block" />
      </div>
      <Skeleton className="mt-10 h-8 w-40" />
      <div className="surface-panel mt-4 space-y-4 p-5">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    </LoadingRegion>
  )
}

export function ItinerarySkeleton() {
  return (
    <LoadingRegion label="Opening your itinerary">
      <Skeleton className="h-5 w-32" />
      <Skeleton className="mt-3 h-11 w-full max-w-lg" />
      <Skeleton className="mt-4 h-5 w-full max-w-2xl" />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-28" />
        <Skeleton className="h-28" />
        <Skeleton className="hidden h-28 sm:block" />
      </div>
      <Skeleton className="mt-8 h-72 w-full" />
    </LoadingRegion>
  )
}

export function QuestionnaireSkeleton() {
  return (
    <LoadingRegion label="Opening your trip questions">
      <div className="mx-auto max-w-3xl">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-8 h-6 w-full" />
        <Skeleton className="mt-8 h-80 w-full" />
      </div>
    </LoadingRegion>
  )
}

export function PageSkeleton() {
  return (
    <LoadingRegion label="Loading page">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="mt-4 h-5 w-full max-w-lg" />
      <Skeleton className="mt-8 h-80 w-full" />
    </LoadingRegion>
  )
}
