/** One line colour per day, shared by the itinerary list and the map so they always match. */
export const DAY_COLORS = ['#c8195a', '#1b7f46', '#0b6bb0', '#b85400', '#6b45a8', '#0a7a80'] as const

export function dayColor(dayNumber: number): string {
  return DAY_COLORS[(Math.max(1, dayNumber) - 1) % DAY_COLORS.length]
}
