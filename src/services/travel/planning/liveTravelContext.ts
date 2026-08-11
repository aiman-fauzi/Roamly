import type { RankedDestinationCandidate } from '@/services/destinations/types'
import type { TripBudgetCostSummary, TripBudgetSummary } from '@/services/travel/budget/types'
import type { FlightOffer, HotelOffer } from '@/services/travel/offers/types'
import { rankCandidatesForHotelArea } from '@/services/travel/planning/hotelAreaInfluence'
import { createMockTripTravelSelection } from '@/services/travel/planning/mockTravelSelection'
import {
  buildSelfArrivalTimingConstraints,
  buildTravelTimingConstraints,
  type TravelTimingConstraints,
} from '@/services/travel/planning/travelTiming'

export type PhuQuocAreaGroup =
  | 'north_phu_quoc'
  | 'central_duong_dong'
  | 'long_beach'
  | 'south_phu_quoc'
  | 'hon_thom_island'
export type BangkokAreaGroup =
  | 'siam'
  | 'sukhumvit'
  | 'silom'
  | 'riverside'
  | 'old_town_rattanakosin'
  | 'pratunam'
export type KualaLumpurAreaGroup =
  | 'klcc'
  | 'bukit_bintang'
  | 'chinatown'
  | 'merdeka_old_kl'
  | 'kl_sentral_lake_gardens'
  | 'kampung_baru'
  | 'lake_gardens_titiwangsa'
  | 'sentul_arts'
  | 'bangsar_mid_valley'
  | 'mont_kiara_publika'
  | 'greater_kl_excursion'
export type PlanningAreaGroup = PhuQuocAreaGroup | BangkokAreaGroup | KualaLumpurAreaGroup

export interface PlanningPreviewCandidate {
  candidateId: string
  name: string
  categories: string[]
  areaGroup: PlanningAreaGroup
  adjustedRankScore: number
}

export interface ItineraryTravelContext {
  arrivalMode: 'flight' | 'self_arrival'
  outboundFlight: NonNullable<FlightOffer['mockFlightPair']>['outbound'] | null
  returnFlight: NonNullable<FlightOffer['mockFlightPair']>['return'] | null
  hotel: NonNullable<HotelOffer['mockHotel']>['option']
  arrivalTiming: {
    arrivalAt: string
    usableDayStart: string
    recommendation: 'arrival_only' | 'light_evening' | 'half_day' | 'normal_day'
  }
  departureTiming: {
    departureAt: string
    latestHotelDeparture: string
    recommendation: 'no_activity' | 'nearby_morning_activity' | 'half_day' | 'normal_day'
  }
  hotelArea: PlanningAreaGroup
  hotelCoordinates: {
    latitude: number
    longitude: number
  }
  timing: TravelTimingConstraints
  budget: TripBudgetCostSummary
  planningPreview: {
    status: 'planning_preview'
    strictCandidateIds: boolean
    rankedRecommendations: PlanningPreviewCandidate[]
    arrivalDayRecommendations: PlanningPreviewCandidate[]
    fullDayCandidateGroups: Array<{
      areaGroup: PlanningAreaGroup
      candidates: PlanningPreviewCandidate[]
    }>
    finalDayRecommendations: PlanningPreviewCandidate[]
  }
  dataStatus: 'mock'
}

const FULL_DAY_CATEGORIES = new Set([
  'cable_car',
  'island',
  'national_park',
  'safari',
  'theme_park',
])

const LIGHT_ARRIVAL_CATEGORIES = new Set([
  'beach',
  'culture',
  'food',
  'local_experience',
  'market',
  'night_market',
  'religious',
])

function uniqueCategories(candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags'>) {
  return [...new Set([...candidate.categories, ...candidate.tags])]
}

export function phuQuocAreaGroupForCandidate(
  candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags' | 'latitude' | 'longitude'>
): PhuQuocAreaGroup {
  const categories = uniqueCategories(candidate)
  if (categories.some((category) => category === 'cable_car' || category === 'island')) {
    return 'hon_thom_island'
  }
  if (candidate.latitude >= 10.28) return 'north_phu_quoc'
  if (candidate.latitude <= 10.07 || candidate.longitude >= 104.0) return 'south_phu_quoc'
  if (categories.includes('beach') && candidate.latitude >= 10.1 && candidate.latitude <= 10.22) {
    return 'long_beach'
  }
  return 'central_duong_dong'
}

export function bangkokAreaGroupForCandidate(
  candidate: Pick<RankedDestinationCandidate, 'latitude' | 'longitude'>
): BangkokAreaGroup {
  if (candidate.longitude <= 100.515) {
    return candidate.latitude >= 13.745 ? 'old_town_rattanakosin' : 'riverside'
  }
  if (candidate.latitude <= 13.735) return 'silom'
  if (candidate.longitude >= 100.548) return 'sukhumvit'
  if (candidate.longitude <= 100.525) return 'riverside'
  if (candidate.latitude >= 13.75) return 'pratunam'
  return 'siam'
}

export function kualaLumpurAreaGroupForCandidate(
  candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags' | 'latitude' | 'longitude'>
): KualaLumpurAreaGroup {
  const structuredGroup = kualaLumpurStructuredAreaGroup(candidate)
  if (structuredGroup) return structuredGroup
  if (candidate.latitude >= 3.2) return 'greater_kl_excursion'
  if (candidate.latitude <= 3.14) return 'kl_sentral_lake_gardens'
  if (candidate.longitude <= 101.699) {
    return candidate.latitude >= 3.145 ? 'merdeka_old_kl' : 'chinatown'
  }
  if (candidate.latitude >= 3.159 && candidate.longitude <= 101.708) return 'kampung_baru'
  if (candidate.latitude <= 3.153) return 'bukit_bintang'
  return 'klcc'
}

const KUALA_LUMPUR_AREA_GROUPS: Record<string, KualaLumpurAreaGroup> = {
  klcc: 'klcc',
  'bukit-bintang': 'bukit_bintang',
  chinatown: 'chinatown',
  'merdeka-old-kl': 'merdeka_old_kl',
  'kl-sentral-lake-gardens': 'kl_sentral_lake_gardens',
  'kampung-baru': 'kampung_baru',
  'lake-gardens-titiwangsa': 'lake_gardens_titiwangsa',
  'sentul-arts': 'sentul_arts',
  'bangsar-mid-valley': 'bangsar_mid_valley',
  'mont-kiara-publika': 'mont_kiara_publika',
  'greater-kl-excursion': 'greater_kl_excursion',
  // Batu Caves is an established Roamly record but belongs in the same bounded excursion bucket.
  'batu-caves-north-kl': 'greater_kl_excursion',
}

function normalizedAreaTag(value: string): string {
  return value.trim().toLowerCase().replace(/_/g, '-').replace(/\s+/g, '-')
}

function kualaLumpurStructuredAreaGroup(
  candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags'>
): KualaLumpurAreaGroup | null {
  for (const value of uniqueCategories(candidate)) {
    const group = KUALA_LUMPUR_AREA_GROUPS[normalizedAreaTag(value)]
    if (group) return group
  }
  return null
}

const BANGKOK_HOTEL_AREAS = new Set([
  'siam',
  'sukhumvit',
  'silom',
  'riverside',
  'old_town',
  'pratunam',
])
const KUALA_LUMPUR_HOTEL_AREAS = new Set([
  'klcc',
  'bukit_bintang',
  'chinatown',
  'kl_sentral',
  'kampung_baru',
  'chow_kit',
])

function candidateAreaGroup(
  candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags' | 'latitude' | 'longitude'>,
  hotelArea: NonNullable<HotelOffer['mockHotel']>['area']
): PlanningAreaGroup {
  if (BANGKOK_HOTEL_AREAS.has(hotelArea)) return bangkokAreaGroupForCandidate(candidate)
  if (KUALA_LUMPUR_HOTEL_AREAS.has(hotelArea)) {
    return kualaLumpurAreaGroupForCandidate(candidate)
  }
  return phuQuocAreaGroupForCandidate(candidate)
}

function hotelAreaGroup(area: NonNullable<HotelOffer['mockHotel']>['area']): PlanningAreaGroup {
  if (area === 'north_phu_quoc') return 'north_phu_quoc'
  if (area === 'south_phu_quoc') return 'south_phu_quoc'
  if (area === 'long_beach') return 'long_beach'
  if (area === 'siam' || area === 'sukhumvit' || area === 'silom' || area === 'riverside') {
    return area
  }
  if (area === 'old_town') return 'old_town_rattanakosin'
  if (area === 'pratunam') return 'pratunam'
  if (area === 'klcc' || area === 'bukit_bintang' || area === 'chinatown') return area
  if (area === 'kl_sentral') return 'kl_sentral_lake_gardens'
  if (area === 'kampung_baru' || area === 'chow_kit') return 'kampung_baru'
  return 'central_duong_dong'
}

function arrivalRecommendation(
  timing: TravelTimingConstraints
): ItineraryTravelContext['arrivalTiming']['recommendation'] {
  if (!timing.dayOne.usableStartAt) return 'arrival_only'
  if (timing.dayOne.recommendation === 'arrival_only') return 'arrival_only'
  if (timing.dayOne.recommendation === 'light_nearby_evening') return 'light_evening'
  if (timing.dayOne.recommendation === 'half_day_nearby') return 'half_day'
  return 'normal_day'
}

function departureRecommendation(
  timing: TravelTimingConstraints
): ItineraryTravelContext['departureTiming']['recommendation'] {
  if (!timing.finalDay.latestHotelDepartureAt) return 'no_activity'
  if (timing.finalDay.recommendation === 'airport_transfer_only') return 'no_activity'
  if (timing.finalDay.recommendation === 'nearby_morning_activity') {
    return 'nearby_morning_activity'
  }
  if (timing.finalDay.recommendation === 'normal_day') return 'normal_day'
  return 'half_day'
}

function toPreviewCandidate(
  candidate: RankedDestinationCandidate & { adjustedRankScore: number },
  hotelArea: NonNullable<HotelOffer['mockHotel']>['area']
): PlanningPreviewCandidate {
  return {
    candidateId: candidate.candidateId,
    name: candidate.name,
    categories: candidate.categories,
    areaGroup: candidateAreaGroup(candidate, hotelArea),
    adjustedRankScore: candidate.adjustedRankScore,
  }
}

function groupCandidates(candidates: PlanningPreviewCandidate[]) {
  const groups = new Map<PlanningAreaGroup, PlanningPreviewCandidate[]>()
  for (const candidate of candidates) {
    const items = groups.get(candidate.areaGroup) ?? []
    items.push(candidate)
    groups.set(candidate.areaGroup, items)
  }
  return [...groups.entries()].map(([areaGroup, items]) => ({
    areaGroup,
    candidates: items.slice(0, 4),
  }))
}

function arrivalCandidates(
  candidates: PlanningPreviewCandidate[],
  timing: TravelTimingConstraints,
  hotelArea: PlanningAreaGroup
) {
  const limited = timing.dayOne.recommendation !== 'normal_day'
  return candidates
    .filter((candidate) => {
      const categories = new Set(candidate.categories)
      if (limited && candidate.areaGroup === 'greater_kl_excursion') return false
      if (limited && [...FULL_DAY_CATEGORIES].some((category) => categories.has(category))) {
        return false
      }
      if (!limited) return true
      return (
        candidate.areaGroup === hotelArea ||
        [...LIGHT_ARRIVAL_CATEGORIES].some((category) => categories.has(category))
      )
    })
    .slice(0, limited ? 4 : 6)
}

function finalDayCandidates(
  candidates: PlanningPreviewCandidate[],
  timing: TravelTimingConstraints,
  hotelArea: PlanningAreaGroup
) {
  const constrained = timing.finalDay.recommendation !== 'normal_day'
  return candidates
    .filter((candidate) => {
      const categories = new Set(candidate.categories)
      if (constrained && candidate.areaGroup === 'greater_kl_excursion') return false
      if (constrained && [...FULL_DAY_CATEGORIES].some((category) => categories.has(category))) {
        return false
      }
      return (
        !constrained ||
        candidate.areaGroup === hotelArea ||
        categories.has('market') ||
        categories.has('beach')
      )
    })
    .slice(0, constrained ? 4 : 6)
}

export function buildItineraryTravelContext(input: {
  selectedFlightOffer: FlightOffer
  selectedHotelOffer: HotelOffer
  budgetSummary: TripBudgetSummary
  departureDate: string
  returnDate: string
  originAirportCode: string
  destinationAirportCode: string
  travellerCount: number
  roomCount: number
  generatedEstimateAt?: string
  destinationCandidates: RankedDestinationCandidate[]
}): ItineraryTravelContext {
  const flightPair = input.selectedFlightOffer.mockFlightPair
  const hotel = input.selectedHotelOffer.mockHotel
  if (!flightPair || !hotel) {
    throw new Error('Trusted mock flight and hotel metadata are required for travel planning.')
  }

  const selection = createMockTripTravelSelection({
    selectedOutboundFlight: flightPair.outbound,
    selectedReturnFlight: flightPair.return,
    selectedHotel: hotel.option,
    travellerCount: input.travellerCount,
    roomCount: input.roomCount,
    departureDate: input.departureDate,
    returnDate: input.returnDate,
    originAirportCode: input.originAirportCode,
    destinationAirportCode: input.destinationAirportCode,
    travelCurrency: input.budgetSummary.currency,
    generatedEstimateAt: input.generatedEstimateAt,
  })
  const timing = buildTravelTimingConstraints(selection)
  const hotelArea = hotelAreaGroup(hotel.area)
  const rankedRecommendations = rankCandidatesForHotelArea(
    input.destinationCandidates.filter((candidate) => candidate.entityType === 'ATTRACTION'),
    hotel.area
  )
    .map((candidate) => toPreviewCandidate(candidate, hotel.area))
    .slice(0, 12)

  return {
    arrivalMode: 'flight',
    outboundFlight: flightPair.outbound,
    returnFlight: flightPair.return,
    hotel: hotel.option,
    arrivalTiming: {
      arrivalAt: flightPair.outbound.arrivalAt,
      usableDayStart: timing.dayOne.usableStartAt ?? flightPair.outbound.arrivalAt,
      recommendation: arrivalRecommendation(timing),
    },
    departureTiming: {
      departureAt: flightPair.return.departureAt,
      latestHotelDeparture: timing.finalDay.latestHotelDepartureAt ?? flightPair.return.departureAt,
      recommendation: departureRecommendation(timing),
    },
    hotelArea,
    hotelCoordinates: {
      latitude: hotel.option.latitude,
      longitude: hotel.option.longitude,
    },
    timing,
    budget: requireCostSummary(input.budgetSummary),
    planningPreview: {
      status: 'planning_preview',
      strictCandidateIds: rankedRecommendations.every((candidate) =>
        /^ATTRACTION:[0-9a-f-]{36}$/i.test(candidate.candidateId)
      ),
      rankedRecommendations,
      arrivalDayRecommendations: arrivalCandidates(rankedRecommendations, timing, hotelArea),
      fullDayCandidateGroups: groupCandidates(rankedRecommendations),
      finalDayRecommendations: finalDayCandidates(rankedRecommendations, timing, hotelArea),
    },
    dataStatus: 'mock',
  }
}

export function buildSelfArrivalTravelContext(input: {
  selectedHotelOffer: HotelOffer
  budgetSummary: TripBudgetSummary
  tripStartDate: string
  tripEndDate: string
  expectedArrivalTime?: string | null
  expectedDepartureTime?: string | null
  destinationCandidates: RankedDestinationCandidate[]
}): ItineraryTravelContext {
  const hotel = input.selectedHotelOffer.mockHotel
  if (!hotel) throw new Error('Trusted mock hotel metadata is required for self-arrival planning.')
  const timing = buildSelfArrivalTimingConstraints(input)
  const hotelArea = hotelAreaGroup(hotel.area)
  const rankedRecommendations = rankCandidatesForHotelArea(
    input.destinationCandidates.filter((candidate) => candidate.entityType === 'ATTRACTION'),
    hotel.area
  )
    .map((candidate) => toPreviewCandidate(candidate, hotel.area))
    .slice(0, 12)

  return {
    arrivalMode: 'self_arrival',
    outboundFlight: null,
    returnFlight: null,
    hotel: hotel.option,
    arrivalTiming: {
      arrivalAt: timing.dayOne.arrivalAt!,
      usableDayStart: timing.dayOne.usableStartAt!,
      recommendation: arrivalRecommendation(timing),
    },
    departureTiming: {
      departureAt: timing.finalDay.departureAt!,
      latestHotelDeparture: timing.finalDay.latestHotelDepartureAt!,
      recommendation: departureRecommendation(timing),
    },
    hotelArea,
    hotelCoordinates: {
      latitude: hotel.option.latitude,
      longitude: hotel.option.longitude,
    },
    timing,
    budget: requireCostSummary(input.budgetSummary),
    planningPreview: {
      status: 'planning_preview',
      strictCandidateIds: rankedRecommendations.every((candidate) =>
        /^ATTRACTION:[0-9a-f-]{36}$/i.test(candidate.candidateId)
      ),
      rankedRecommendations,
      arrivalDayRecommendations: arrivalCandidates(rankedRecommendations, timing, hotelArea),
      fullDayCandidateGroups: groupCandidates(rankedRecommendations),
      finalDayRecommendations: finalDayCandidates(rankedRecommendations, timing, hotelArea),
    },
    dataStatus: 'mock',
  }
}

function requireCostSummary(summary: TripBudgetSummary): TripBudgetCostSummary {
  if (!summary.costSummary) {
    throw new Error('Trusted budget cost summary is required for travel planning.')
  }
  return summary.costSummary
}
