import { TOTAL_STEPS } from '@/constants/questionnaire'
import { cn } from '@/utils/cn'

interface ProgressBarProps {
  currentStep: number
}

export function ProgressBar({ currentStep }: ProgressBarProps) {
  const percent = Math.round((currentStep / TOTAL_STEPS) * 100)
  const travelled = ((currentStep - 1) / (TOTAL_STEPS - 1)) * 100

  return (
    <div aria-label="Questionnaire progress">
      <p className="mb-3 font-semibold text-neutral-700">
        Step {currentStep} of {TOTAL_STEPS}
      </p>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label="Questionnaire completion"
        className="relative flex h-6 items-center justify-between"
      >
        <div className="absolute inset-x-2 h-1.5 bg-neutral-200">
          <div className="transition-ui h-full bg-atlas-600" style={{ width: `${travelled}%` }} />
        </div>
        {Array.from({ length: TOTAL_STEPS }, (_, index) => {
          const step = index + 1
          return (
            <span
              key={step}
              aria-hidden="true"
              className={cn(
                'relative rounded-full border-4',
                step === currentStep
                  ? 'h-6 w-6 border-primary-900 bg-sunrise-500'
                  : step < currentStep
                    ? 'h-4 w-4 border-atlas-600 bg-white'
                    : 'h-4 w-4 border-neutral-300 bg-white'
              )}
            />
          )
        })}
      </div>
    </div>
  )
}
