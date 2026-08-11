import type { GeminiDestinationCandidateContext } from '@/services/destinations/types'
import type {
  ItineraryTravelContext,
  PlanningAreaGroup,
} from '@/services/travel/planning/liveTravelContext'
import type { DayPlan, Itinerary, ItineraryItem, ItineraryPeriod } from '@/types/itinerary'

export type ArrivalDayCapacity = 'arrival_only' | 'light_nearby_evening' | 'half_day' | 'normal_day'

export type DepartureDayCapacity =
  | 'no_activity'
  | 'nearby_morning_activity'
  | 'half_day'
  | 'normal_day'

export interface FeasibilityIssue {
  dayNumber: number
  code: string
  itemId?: string
}

export interface FeasibilityRepair {
  action: 'remove' | 'move' | 'replace'
  reason: string
}

export interface FeasibilityRepairResult {
  status: 'valid' | 'repaired' | 'unrepairable'
  issues: FeasibilityIssue[]
  repairs: FeasibilityRepair[]
}

export interface ItineraryFeasibilityOutcome extends FeasibilityRepairResult {
  itinerary: Itinerary
}

interface FeasibilityCandidate {
  id: string
  name: string
  categories: string[]
  areaGroup: PlanningAreaGroup | null
  latitude: number
  longitude: number
  address: string | null
}

interface ItemLocation {
  day: DayPlan
  period: ItineraryPeriod
  index: number
  item: ItineraryItem
}

const PERIODS: ItineraryPeriod[] = ['morning', 'afternoon', 'evening']
const FULL_DAY_CATEGORIES = new Set([
  'cable_car',
  'island',
  'national_park',
  'safari',
  'theme_park',
  'waterfall',
])
const LIGHT_CATEGORIES = new Set([
  'beach',
  'culture',
  'food',
  'local_experience',
  'market',
  'night_market',
  'religious',
  'shopping',
  'viewpoint',
  'waterfront',
])

function minutes(value: string | null | undefined): number | null {
  if (!value) return null
  const match = value.match(/(?:T|^)([01]\d|2[0-3]):([0-5]\d)/)
  return match ? Number(match[1]) * 60 + Number(match[2]) : null
}

function timeLabel(value: number): string {
  const bounded = Math.max(0, Math.min(23 * 60 + 59, value))
  return `${String(Math.floor(bounded / 60)).padStart(2, '0')}:${String(bounded % 60).padStart(2, '0')}`
}

function periodForTime(value: string): ItineraryPeriod {
  const start = minutes(value) ?? 0
  if (start < 12 * 60) return 'morning'
  if (start < 17 * 60) return 'afternoon'
  return 'evening'
}

function dayItems(day: DayPlan): ItemLocation[] {
  return PERIODS.flatMap((period) =>
    day[period].map((item, index) => ({ day, period, index, item }))
  ).sort((first, second) => first.item.time.localeCompare(second.item.time))
}

function allItems(itinerary: Itinerary): ItemLocation[] {
  return itinerary.days.flatMap(dayItems)
}

function normalizedCategories(values: string[]): string[] {
  return values.map((value) =>
    value
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, '_')
  )
}

function arrivalCapacity(context: ItineraryTravelContext): ArrivalDayCapacity {
  switch (context.arrivalTiming.recommendation) {
    case 'arrival_only':
      return 'arrival_only'
    case 'light_evening':
      return 'light_nearby_evening'
    case 'half_day':
      return 'half_day'
    default:
      return 'normal_day'
  }
}

function departureCapacity(context: ItineraryTravelContext): DepartureDayCapacity {
  return context.departureTiming.recommendation
}

function maximumItems(capacity: ArrivalDayCapacity | DepartureDayCapacity): number {
  if (capacity === 'arrival_only' || capacity === 'no_activity') return 0
  if (capacity === 'light_nearby_evening' || capacity === 'nearby_morning_activity') return 1
  if (capacity === 'half_day') return 2
  return 4
}

function candidateMap(
  context: ItineraryTravelContext,
  candidates: GeminiDestinationCandidateContext[]
): Map<string, FeasibilityCandidate> {
  const areas = new Map(
    context.planningPreview.rankedRecommendations.map((candidate) => [
      candidate.candidateId,
      candidate.areaGroup,
    ])
  )
  return new Map(
    candidates.map((candidate) => [
      candidate.id,
      {
        id: candidate.id,
        name: candidate.name,
        categories: normalizedCategories(candidate.categories),
        areaGroup: areas.get(candidate.id) ?? null,
        latitude: candidate.latitude,
        longitude: candidate.longitude,
        address: candidate.address ?? null,
      },
    ])
  )
}

function itemCategories(item: ItineraryItem, candidates: Map<string, FeasibilityCandidate>) {
  const candidate = candidates.get(item.candidateId)
  return candidate?.categories ?? normalizedCategories(item.category ? [item.category] : [])
}

function isFullDay(item: ItineraryItem, candidates: Map<string, FeasibilityCandidate>): boolean {
  const candidate = candidates.get(item.candidateId)
  return (
    candidate?.areaGroup === 'greater_kl_excursion' ||
    item.durationMinutes > 240 ||
    itemCategories(item, candidates).some((category) => FULL_DAY_CATEGORIES.has(category))
  )
}

function isLight(item: ItineraryItem, candidates: Map<string, FeasibilityCandidate>): boolean {
  return (
    item.durationMinutes <= 120 &&
    itemCategories(item, candidates).some((category) => LIGHT_CATEGORIES.has(category))
  )
}

function isNearby(
  item: ItineraryItem,
  candidates: Map<string, FeasibilityCandidate>,
  hotelArea: PlanningAreaGroup
): boolean {
  return candidates.get(item.candidateId)?.areaGroup === hotelArea
}

function inspectBoundaryDay(input: {
  day: DayPlan
  kind: 'arrival' | 'departure'
  capacity: ArrivalDayCapacity | DepartureDayCapacity
  boundaryMinutes: number | null
  hotelArea: PlanningAreaGroup
  candidates: Map<string, FeasibilityCandidate>
}): FeasibilityIssue[] {
  const issues: FeasibilityIssue[] = []
  const items = dayItems(input.day)
  const maxItems = maximumItems(input.capacity)
  if (items.length > maxItems) {
    for (const location of items.slice(maxItems)) {
      issues.push({
        dayNumber: input.day.dayNumber,
        code: input.kind === 'arrival' ? 'ARRIVAL_ITEM_LIMIT' : 'DEPARTURE_ITEM_LIMIT',
        itemId: location.item.itemId ?? location.item.candidateId,
      })
    }
  }

  for (const { item } of items) {
    const itemId = item.itemId ?? item.candidateId
    const start = minutes(item.time)
    const end = start == null ? null : start + item.durationMinutes
    if (
      input.kind === 'arrival' &&
      input.boundaryMinutes != null &&
      (start == null || start < input.boundaryMinutes)
    ) {
      issues.push({ dayNumber: input.day.dayNumber, code: 'ARRIVAL_BEFORE_USABLE_START', itemId })
    }
    if (
      input.kind === 'departure' &&
      input.boundaryMinutes != null &&
      (start == null || end == null || end > input.boundaryMinutes)
    ) {
      issues.push({ dayNumber: input.day.dayNumber, code: 'DEPARTURE_AFTER_SAFE_CUTOFF', itemId })
    }
    if (input.capacity === 'arrival_only' || input.capacity === 'no_activity') {
      issues.push({
        dayNumber: input.day.dayNumber,
        code:
          input.kind === 'arrival'
            ? 'ARRIVAL_ACTIVITY_NOT_ALLOWED'
            : 'DEPARTURE_ACTIVITY_NOT_ALLOWED',
        itemId,
      })
      continue
    }
    if (input.capacity !== 'normal_day' && isFullDay(item, input.candidates)) {
      issues.push({
        dayNumber: input.day.dayNumber,
        code:
          input.kind === 'arrival'
            ? 'ARRIVAL_ACTIVITY_TOO_INTENSE'
            : 'DEPARTURE_ACTIVITY_TOO_INTENSE',
        itemId,
      })
    }
    if (
      (input.capacity === 'light_nearby_evening' || input.capacity === 'nearby_morning_activity') &&
      (!isNearby(item, input.candidates, input.hotelArea) || !isLight(item, input.candidates))
    ) {
      issues.push({
        dayNumber: input.day.dayNumber,
        code:
          input.kind === 'arrival'
            ? 'ARRIVAL_ACTIVITY_NOT_NEARBY_LIGHT'
            : 'DEPARTURE_ACTIVITY_NOT_NEARBY_LIGHT',
        itemId,
      })
    }
  }
  return issues
}

function inspectExcursionMix(
  day: DayPlan,
  candidates: Map<string, FeasibilityCandidate>
): FeasibilityIssue[] {
  const items = dayItems(day)
  const areaGroups = new Set(
    items
      .map(({ item }) => candidates.get(item.candidateId)?.areaGroup)
      .filter((areaGroup): areaGroup is PlanningAreaGroup => Boolean(areaGroup))
  )
  if (!areaGroups.has('greater_kl_excursion') || areaGroups.size <= 1) return []

  return items
    .filter(({ item }) => candidates.get(item.candidateId)?.areaGroup === 'greater_kl_excursion')
    .map(({ item }) => ({
      dayNumber: day.dayNumber,
      code: 'EXCURSION_MIXED_WITH_OTHER_AREA',
      itemId: item.itemId ?? item.candidateId,
    }))
}

function inspect(input: {
  itinerary: Itinerary
  context: ItineraryTravelContext
  candidates: Map<string, FeasibilityCandidate>
}): FeasibilityIssue[] {
  const firstDay = input.itinerary.days[0]
  const finalDay = input.itinerary.days.at(-1)
  if (!firstDay || !finalDay) return []
  const issues = [
    ...inspectBoundaryDay({
      day: firstDay,
      kind: 'arrival',
      capacity: arrivalCapacity(input.context),
      boundaryMinutes: minutes(input.context.arrivalTiming.usableDayStart),
      hotelArea: input.context.hotelArea,
      candidates: input.candidates,
    }),
    ...inspectBoundaryDay({
      day: finalDay,
      kind: 'departure',
      capacity: departureCapacity(input.context),
      boundaryMinutes: minutes(input.context.departureTiming.latestHotelDeparture),
      hotelArea: input.context.hotelArea,
      candidates: input.candidates,
    }),
    ...input.itinerary.days.flatMap((day) => inspectExcursionMix(day, input.candidates)),
  ]
  const seen = new Set<string>()
  for (const { day, item } of allItems(input.itinerary)) {
    if (seen.has(item.candidateId)) {
      issues.push({
        dayNumber: day.dayNumber,
        code: 'DUPLICATE_ATTRACTION',
        itemId: item.itemId ?? item.candidateId,
      })
    }
    seen.add(item.candidateId)
  }
  return issues
}

function findItem(itinerary: Itinerary, itemId: string): ItemLocation | null {
  return (
    allItems(itinerary).find(({ item }) => (item.itemId ?? item.candidateId) === itemId) ?? null
  )
}

function removeItem(location: ItemLocation) {
  location.day[location.period].splice(location.index, 1)
}

function roadmapKind(item: ItineraryItem) {
  const type = item.sourceEntityType?.toLowerCase()
  if (type === 'attraction' || type === 'restaurant' || type === 'hotel' || type === 'activity') {
    return type
  }
  return 'other' as const
}

function recalculateRepairedItinerary(previous: Itinerary, next: Itinerary): Itinerary {
  const previousItemLocal = allItems(previous).reduce(
    (total, { item }) => total + item.estimatedCostLocal,
    0
  )
  const previousItemUser = allItems(previous).reduce(
    (total, { item }) => total + item.estimatedCostUserCurrency,
    0
  )
  const days = next.days.map((day) => {
    const items = PERIODS.flatMap((period) => day[period])
    return {
      ...day,
      dailyTotalLocal: items.reduce((total, item) => total + item.estimatedCostLocal, 0),
      dailyTotalUserCurrency: items.reduce(
        (total, item) => total + item.estimatedCostUserCurrency,
        0
      ),
    }
  })
  const nextItemLocal = days.reduce((total, day) => total + day.dailyTotalLocal, 0)
  const nextItemUser = days.reduce((total, day) => total + day.dailyTotalUserCurrency, 0)
  const fixedLocal = Math.max(0, previous.budget.estimatedTotalLocal - previousItemLocal)
  const fixedUser = Math.max(0, previous.budget.estimatedTotalUserCurrency - previousItemUser)
  const estimatedTotalLocal = fixedLocal + nextItemLocal
  const estimatedTotalUserCurrency = fixedUser + nextItemUser

  return {
    ...next,
    days,
    roadmap: days.map((day) => ({
      dayNumber: day.dayNumber,
      items: PERIODS.flatMap((period) =>
        day[period].map((item) => ({
          label: item.title,
          kind: roadmapKind(item),
          time: item.time,
        }))
      ),
    })),
    budget: {
      ...next.budget,
      estimatedTotalLocal,
      estimatedTotalUserCurrency,
      remainingBudgetUserCurrency: next.budget.totalBudgetUserCurrency - estimatedTotalUserCurrency,
      isBudgetExceeded: estimatedTotalUserCurrency > next.budget.totalBudgetUserCurrency,
    },
  }
}

function tryMove(itinerary: Itinerary, location: ItemLocation): boolean {
  const lastDay = itinerary.days.at(-1)?.dayNumber
  const target = itinerary.days
    .filter((day) => day.dayNumber !== 1 && day.dayNumber !== lastDay)
    .sort((first, second) => dayItems(first).length - dayItems(second).length)
    .find((day) => dayItems(day).length < 4)
  if (!target) return false
  removeItem(location)
  target[periodForTime(location.item.time)].push(location.item)
  target[periodForTime(location.item.time)].sort((a, b) => a.time.localeCompare(b.time))
  return true
}

function candidateAllowedForBoundary(input: {
  candidate: FeasibilityCandidate
  capacity: ArrivalDayCapacity | DepartureDayCapacity
  hotelArea: PlanningAreaGroup
}): boolean {
  if (input.capacity === 'arrival_only' || input.capacity === 'no_activity') return false
  const fullDay =
    input.candidate.areaGroup === 'greater_kl_excursion' ||
    input.candidate.categories.some((category) => FULL_DAY_CATEGORIES.has(category))
  if (input.capacity !== 'normal_day' && fullDay) return false
  if (input.capacity === 'light_nearby_evening' || input.capacity === 'nearby_morning_activity') {
    return (
      input.candidate.areaGroup === input.hotelArea &&
      input.candidate.categories.some((category) => LIGHT_CATEGORIES.has(category))
    )
  }
  return true
}

function tryReplace(input: {
  itinerary: Itinerary
  location: ItemLocation
  candidates: Map<string, FeasibilityCandidate>
  capacity: ArrivalDayCapacity | DepartureDayCapacity
  hotelArea: PlanningAreaGroup
  boundaryMinutes: number | null
  kind: 'arrival' | 'departure'
}): boolean {
  const used = new Set(allItems(input.itinerary).map(({ item }) => item.candidateId))
  const replacement = [...input.candidates.values()].find(
    (candidate) =>
      !used.has(candidate.id) &&
      candidateAllowedForBoundary({
        candidate,
        capacity: input.capacity,
        hotelArea: input.hotelArea,
      })
  )
  if (!replacement) return false
  const previous = input.location.item
  let start = minutes(previous.time) ?? 9 * 60
  let duration = Math.min(previous.durationMinutes, 90)
  if (input.kind === 'arrival' && input.boundaryMinutes != null) {
    start = Math.max(start, input.boundaryMinutes)
  }
  if (input.kind === 'departure' && input.boundaryMinutes != null) {
    duration = Math.min(duration, Math.max(30, input.boundaryMinutes - start))
    if (start + duration > input.boundaryMinutes)
      start = Math.max(0, input.boundaryMinutes - duration)
  }
  const next: ItineraryItem = {
    ...previous,
    itemId: replacement.id,
    candidateId: replacement.id,
    title: replacement.name,
    location: replacement.address ?? previous.location,
    latitude: replacement.latitude,
    longitude: replacement.longitude,
    category: replacement.categories[0]?.replace(/_/g, ' '),
    areaGroup: replacement.areaGroup ?? undefined,
    time: timeLabel(start),
    durationMinutes: duration,
    estimatedDuration: `${duration} min`,
    reason: 'Deterministic timing-feasibility replacement from the allowed candidate set.',
    source: 'fallback',
    replacedFromCandidateId: previous.candidateId,
  }
  removeItem(input.location)
  const period = periodForTime(next.time)
  input.location.day[period].push(next)
  input.location.day[period].sort((a, b) => a.time.localeCompare(b.time))
  return true
}

export function validateAndRepairItineraryFeasibility(input: {
  itinerary: Itinerary
  travelContext?: ItineraryTravelContext | null
  candidates: GeminiDestinationCandidateContext[]
}): ItineraryFeasibilityOutcome {
  const itinerary = structuredClone(input.itinerary)
  if (!input.travelContext) {
    return { itinerary, status: 'valid', issues: [], repairs: [] }
  }
  const candidates = candidateMap(input.travelContext, input.candidates)
  const initialIssues = inspect({ itinerary, context: input.travelContext, candidates })
  if (initialIssues.length === 0) {
    return { itinerary, status: 'valid', issues: [], repairs: [] }
  }

  const repairs: FeasibilityRepair[] = []
  const handledItemIds = new Set<string>()
  const firstDayNumber = itinerary.days[0]?.dayNumber
  for (const issue of initialIssues) {
    if (
      !issue.itemId ||
      issue.code === 'DUPLICATE_ATTRACTION' ||
      handledItemIds.has(issue.itemId)
    ) {
      continue
    }
    const location = findItem(itinerary, issue.itemId)
    if (!location) continue
    if (location.item.locked) continue
    handledItemIds.add(issue.itemId)
    if (issue.code === 'EXCURSION_MIXED_WITH_OTHER_AREA') {
      removeItem(location)
      repairs.push({ action: 'remove', reason: issue.code })
      continue
    }
    if (tryMove(itinerary, location)) {
      repairs.push({ action: 'move', reason: issue.code })
      continue
    }
    const isArrival = issue.dayNumber === firstDayNumber
    const capacity = isArrival
      ? arrivalCapacity(input.travelContext)
      : departureCapacity(input.travelContext)
    const replaced = tryReplace({
      itinerary,
      location,
      candidates,
      capacity,
      hotelArea: input.travelContext.hotelArea,
      boundaryMinutes: minutes(
        isArrival
          ? input.travelContext.arrivalTiming.usableDayStart
          : input.travelContext.departureTiming.latestHotelDeparture
      ),
      kind: isArrival ? 'arrival' : 'departure',
    })
    if (replaced) {
      repairs.push({ action: 'replace', reason: issue.code })
      continue
    }
    removeItem(location)
    repairs.push({ action: 'remove', reason: issue.code })
  }

  const remainingIssues = inspect({ itinerary, context: input.travelContext, candidates })
  if (remainingIssues.length > 0) {
    return {
      itinerary: input.itinerary,
      status: 'unrepairable',
      issues: remainingIssues,
      repairs: [],
    }
  }
  return {
    itinerary: recalculateRepairedItinerary(input.itinerary, itinerary),
    status: 'repaired',
    issues: initialIssues,
    repairs,
  }
}
