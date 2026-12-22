import { dayColor } from '@/lib/maps/dayColors'
import type { RoadmapDay } from '@/types/itinerary'

interface ItineraryTimelineProps {
  roadmap: RoadmapDay[]
}

export function ItineraryTimeline({ roadmap }: ItineraryTimelineProps) {
  if (roadmap.length === 0) return null

  return (
    <section className="surface-panel p-card-pad">
      <div>
        <h2 className="text-xl font-semibold text-neutral-900">Trip at a glance</h2>
      </div>

      <div className="mt-5 grid gap-8 md:grid-cols-2">
        {roadmap.map((day) => (
          <div key={day.dayNumber}>
            <h3 className="text-sm font-semibold text-neutral-900">Day {day.dayNumber}</h3>
            <ol
              className="ml-2 mt-3 space-y-3 border-l-[5px] pl-5"
              style={{ borderColor: dayColor(day.dayNumber) }}
            >
              {day.items.map((item, index) => (
                <li
                  key={`${day.dayNumber}-${item.label}-${index}`}
                  className="relative flex items-baseline justify-between gap-4"
                >
                  <span
                    aria-hidden="true"
                    className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-4 bg-white"
                    style={{ borderColor: dayColor(day.dayNumber) }}
                  />
                  <span className="font-semibold text-neutral-900">{item.label}</span>
                  {item.time && <span className="shrink-0 text-neutral-600">{item.time}</span>}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}
