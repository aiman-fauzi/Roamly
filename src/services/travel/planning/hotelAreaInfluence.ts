import type { RankedDestinationCandidate } from '@/services/destinations/types'
import type { MockHotelArea } from '@/services/travel/hotels/types'

const AREA_CATEGORY_WEIGHTS: Record<MockHotelArea, Record<string, number>> = {
  duong_dong: {
    night_market: 28,
    market: 24,
    food: 18,
    culture: 12,
    beach: 8,
  },
  long_beach: {
    beach: 28,
    nature: 14,
    market: 10,
    food: 10,
    cable_car: 6,
  },
  south_phu_quoc: {
    cable_car: 28,
    local_experience: 24,
    island: 20,
    viewpoint: 14,
    beach: 12,
  },
  north_phu_quoc: {
    theme_park: 28,
    safari: 28,
    family: 20,
    nature: 10,
  },
  siam: {
    family: 28,
    aquarium: 28,
    museum: 22,
    culture: 14,
    market: 10,
  },
  sukhumvit: {
    food: 26,
    nightlife: 24,
    local_experience: 16,
    market: 12,
  },
  silom: {
    food: 22,
    culture: 18,
    religious: 14,
    market: 12,
  },
  riverside: {
    religious: 24,
    culture: 22,
    historic: 20,
    museum: 12,
  },
  old_town: {
    historic: 28,
    religious: 26,
    culture: 22,
    museum: 14,
  },
  pratunam: {
    market: 26,
    food: 20,
    family: 14,
    local_experience: 12,
  },
  klcc: {
    landmark: 28,
    iconic: 28,
    park: 18,
    family: 14,
    museum: 10,
  },
  bukit_bintang: {
    food: 28,
    nightlife: 24,
    market: 20,
    local_experience: 16,
  },
  chinatown: {
    market: 28,
    food: 24,
    historic: 20,
    culture: 16,
  },
  kl_sentral: {
    museum: 26,
    park: 22,
    religious: 18,
    history: 16,
    culture: 14,
  },
  kampung_baru: {
    local_experience: 28,
    food: 26,
    culture: 20,
    market: 14,
  },
  chow_kit: {
    market: 28,
    food: 24,
    local_experience: 20,
    culture: 12,
  },
}

export function hotelAreaPreferenceScore(
  candidate: Pick<RankedDestinationCandidate, 'categories' | 'tags'>,
  area: MockHotelArea
): { score: number; reasons: string[] } {
  const weights = AREA_CATEGORY_WEIGHTS[area]
  const categories = [...new Set([...candidate.categories, ...candidate.tags])]
  const reasons: string[] = []
  const score = categories.reduce((total, category) => {
    const weight = weights[category] ?? 0
    if (weight > 0) reasons.push(`${area} preference: ${category}`)
    return total + weight
  }, 0)
  return { score, reasons }
}

export function rankCandidatesForHotelArea<
  T extends Pick<RankedDestinationCandidate, 'categories' | 'tags' | 'rankScore'>,
>(
  candidates: T[],
  area: MockHotelArea
): Array<T & { hotelAreaScore: number; hotelAreaReasons: string[]; adjustedRankScore: number }> {
  return candidates
    .map((candidate) => {
      const preference = hotelAreaPreferenceScore(candidate, area)
      return {
        ...candidate,
        hotelAreaScore: preference.score,
        hotelAreaReasons: preference.reasons,
        adjustedRankScore: candidate.rankScore + preference.score,
      }
    })
    .sort((first, second) => second.adjustedRankScore - first.adjustedRankScore)
}
