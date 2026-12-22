import { cn } from '@/utils/cn'

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 36 36" className={cn('h-9 w-9', className)} aria-hidden="true">
      <rect width="36" height="36" rx="8" className="fill-primary-900" />
      <path
        d="M11 25V19L19 11H25"
        fill="none"
        strokeWidth="4"
        strokeLinejoin="round"
        className="stroke-sunrise-500"
      />
      <circle cx="11" cy="25.5" r="4" className="fill-white" />
      <circle cx="25.5" cy="11" r="4" className="fill-white" />
    </svg>
  )
}

export function Logo({ className, collapse = false }: { className?: string; collapse?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 text-xl font-extrabold', className)}>
      <LogoMark />
      <span className={collapse ? 'sr-only sm:not-sr-only' : undefined}>Roamly</span>
    </span>
  )
}
