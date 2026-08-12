import type { PreferenceSet, TripTravelProfile } from '@prisma/client'

import { prisma } from '@/db/client'
import type { RequestTiming } from '@/lib/observability/requestTiming'
import type { TravelSelectionSaveInput } from '@/lib/validations/travelOfferValidation'
import {
  DestinationRetrievalService,
  resolveDestinationCity,
  type DestinationCityResolution,
} from '@/services/destinations/destinationRetrievalService'
import type { DestinationRetrievalResult } from '@/services/destinations/types'
import { getPreferenceSet } from '@/services/preferenceService'
import { getProfileSummary } from '@/services/profileService'
import { TripBudgetService } from '@/services/travel/budget/tripBudgetService'
import {
  isSupportedMockFlightRoute,
  mockDestinationForAirport,
  resolveMockTravelDestination,
} from '@/services/travel/mock/mockTravelDestinations'
import { createDefaultTravelOfferService } from '@/services/travel/offers/travelOfferService'
import type {
  FlightSearchResult,
  HotelSearchRequest,
  HotelSearchResult,
} from '@/services/travel/offers/types'
import {
  buildSelfArrivalSelectionFingerprint,
  buildTravelSelectionFingerprint,
  TRAVEL_SELECTION_FINGERPRINT_VERSION,
  TRAVEL_SELECTION_PROVIDER,
} from '@/services/travel/persistence/travelSelectionFingerprint'
import type { ItineraryTravelContext } from '@/services/travel/planning/liveTravelContext'
import { buildSelfArrivalTravelContext } from '@/services/travel/planning/liveTravelContext'
import {
  buildDestinationPlanningPreview,
  buildTrustedTravelBudgetContext,
  buildTrustedTravelSelectionContext,
  TrustedTravelContextError,
  TrustedTravelRequestScope,
  type TrustedTravelBudgetContext,
  type TrustedTravelSearchInputs,
} from '@/services/travel/planning/trustedTravelSelectionContext'
import { dateToDateOnly } from '@/services/travel/profile/tripTravelProfileService'
import { storedSurveyBudgetMoney } from '@/services/travel/surveyBudget'
import { getTripById } from '@/services/tripService'
import type { TripWithPreferences } from '@/types/trip'

export type TravelSelectionState = 'none' | 'valid' | 'stale' | 'invalid'
export type FlightTravelSelectionSearchInputs = TrustedTravelSearchInputs & {
  arrivalMode?: 'flight'
}

export interface SelfArrivalTravelSelectionSearchInputs {
  arrivalMode: 'self_arrival'
  tripStartDate: string
  tripEndDate: string
  expectedArrivalTime?: string | null
  expectedDepartureTime?: string | null
  travellers: number
  rooms: number
  currency: string
}

export type TravelSelectionSearchInputs =
  | FlightTravelSelectionSearchInputs
  | SelfArrivalTravelSelectionSearchInputs

export type SaveTravelSelectionInput = TravelSelectionSaveInput

export interface TravelSelectionBaseResponse {
  state: TravelSelectionState
  version: number
  searchInputs?: TravelSelectionSearchInputs
  message?: string
  reasonCode?:
    | 'FINGERPRINT_MISMATCH'
    | 'FINGERPRINT_VERSION_UNSUPPORTED'
    | 'PROVIDER_UNSUPPORTED'
    | 'OFFER_IDS_UNSUPPORTED'
    | 'REGENERATION_FAILED'
    | 'PROFILE_INCOMPLETE'
}

export interface ValidTravelSelectionResponse extends TravelSelectionBaseResponse {
  state: 'valid'
  arrivalMode: 'flight' | 'self_arrival'
  reviewedAt: string
  selectedOutboundFlightId?: string
  selectedReturnFlightId?: string
  selectedHotelId: string
  flightSearch: FlightSearchResult | null
  hotelSearch: HotelSearchResult
  budgetSummary: TrustedTravelBudgetContext['budgetSummary']
  itineraryTravelContext: TrustedTravelBudgetContext['itineraryTravelContext']
  planningPreview: TrustedTravelBudgetContext['itineraryTravelContext']['planningPreview']
}

export interface DestinationPlanningPreviewResponse {
  planningPreview: ItineraryTravelContext['planningPreview']
  eligibleCandidates: number
  message: string
}

export type TravelSelectionResponse = TravelSelectionBaseResponse | ValidTravelSelectionResponse

type SelectionOwnedTrip = TripWithPreferences & {
  travelProfile?: TripTravelProfile | null
}

interface TripTravelSelectionDependencies {
  db?: typeof prisma
  getTrip?: (tripId: string, userId: string) => Promise<SelectionOwnedTrip | null>
  getPreferenceSet?: (tripId: string) => Promise<PreferenceSet | null>
  getTravelInterests?: (userId: string) => Promise<string[]>
  resolveCity?: (destination: string) => Promise<DestinationCityResolution | null>
  retrieveDestinations?: (query: {
    cityId: string
    travelStyles: string[]
    interests: string[]
    budgetLevel?: string
    limitPerType: number
    includeTypes?: ['ATTRACTION']
  }) => Promise<DestinationRetrievalResult>
  buildPlanningPreview?: typeof buildDestinationPlanningPreview
  buildSelfArrivalContext?: (input: {
    destination: string
    durationDays: number
    userBudget: number
    userBudgetCurrency: string
    searchInputs: SelfArrivalTravelSelectionSearchInputs
    selectedHotelId: string
    destinationCandidates?: DestinationRetrievalResult['candidates']
    timing?: RequestTiming
  }) => Promise<SelfArrivalTrustedContext>
  buildTrustedContext?: (input: {
    destination: string
    durationDays: number
    userBudget: number
    userBudgetCurrency: string
    searchInputs: FlightTravelSelectionSearchInputs
    selectedOutboundFlightId: string
    selectedReturnFlightId: string
    selectedHotelId: string
    fingerprint?: string
    timing?: RequestTiming
  }) => Promise<TrustedTravelBudgetContext>
  now?: () => Date
}

interface OwnedSelectionContext {
  trip: SelectionOwnedTrip
  profile: TripTravelProfile | null
  preferences: PreferenceSet
}

interface RestoredSelection {
  response: TravelSelectionResponse
  trustedContext?: TrustedTravelBudgetContext | SelfArrivalTrustedContext
}

interface SelfArrivalTrustedContext {
  fingerprint: string
  searchInputs: SelfArrivalTravelSelectionSearchInputs
  flightSearch: null
  hotelSearch: HotelSearchResult
  selectedHotelOffer: HotelSearchResult['offers'][number]
  budgetSummary: TrustedTravelBudgetContext['budgetSummary']
  itineraryTravelContext: ItineraryTravelContext
}

export class TravelSelectionError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
    public readonly details?: unknown
  ) {
    super(message)
    this.name = 'TravelSelectionError'
  }
}

function profileSearchInputs(profile: TripTravelProfile): TravelSelectionSearchInputs | null {
  const outboundDate = dateToDateOnly(profile.departureDate)
  const returnDate = dateToDateOnly(profile.returnDate)
  if (profile.arrivalMode === 'SELF_ARRIVAL') {
    if (!outboundDate || !returnDate || !profile.currency) return null
    return {
      arrivalMode: 'self_arrival',
      tripStartDate: outboundDate,
      tripEndDate: returnDate,
      expectedArrivalTime: profile.expectedArrivalTime,
      expectedDepartureTime: profile.expectedDepartureTime,
      travellers: profile.adults + profile.children,
      rooms: profile.rooms,
      currency: profile.currency,
    }
  }
  if (
    !profile.originAirportCode ||
    !profile.destinationAirportCode ||
    !outboundDate ||
    !returnDate ||
    !profile.currency
  ) {
    return null
  }

  return {
    originAirportCode: profile.originAirportCode,
    destinationAirportCode: profile.destinationAirportCode,
    outboundDate,
    returnDate,
    travellers: profile.adults + profile.children,
    rooms: profile.rooms,
    cabinClass: profile.cabinClass,
    currency: profile.currency,
  }
}

function normalizedSearchInputs(input: TravelSelectionSearchInputs): TravelSelectionSearchInputs {
  if (input.arrivalMode === 'self_arrival') {
    return { ...input, currency: input.currency.toUpperCase() }
  }
  return {
    ...input,
    originAirportCode: input.originAirportCode.toUpperCase(),
    destinationAirportCode: input.destinationAirportCode.toUpperCase(),
    cabinClass: input.cabinClass.toUpperCase() as FlightTravelSelectionSearchInputs['cabinClass'],
    currency: input.currency.toUpperCase(),
  }
}

function assertSupportedScenario(destination: string, input: TravelSelectionSearchInputs) {
  if (input.arrivalMode === 'self_arrival') {
    if (!resolveMockTravelDestination(destination)) {
      throw new TravelSelectionError(
        'TRAVEL_SELECTION_DESTINATION_UNSUPPORTED',
        'Reviewed sample travel selections are not available for this destination.',
        422
      )
    }
    return
  }
  const resolvedDestination = resolveMockTravelDestination(destination)
  if (!resolvedDestination) {
    throw new TravelSelectionError(
      'TRAVEL_SELECTION_DESTINATION_UNSUPPORTED',
      'Reviewed sample travel selections are not available for this destination.',
      422
    )
  }
  const airportDestination = mockDestinationForAirport(input.destinationAirportCode)
  if (
    airportDestination?.id !== resolvedDestination.id ||
    !isSupportedMockFlightRoute(input.originAirportCode, input.destinationAirportCode)
  ) {
    throw new TravelSelectionError(
      'TRAVEL_SELECTION_ROUTE_UNSUPPORTED',
      'Reviewed sample travel selections are not available for this airport route.',
      422
    )
  }
}

function requirePlanningFields(preferences: PreferenceSet) {
  if (!preferences.destination || preferences.durationDays == null || preferences.budget == null) {
    throw new TravelSelectionError(
      'PREFERENCES_NOT_FOUND',
      'Trip destination, duration, and budget preferences are required.',
      400
    )
  }
  return {
    destination: preferences.destination,
    durationDays: preferences.durationDays,
    userBudget: preferences.budget,
    userBudgetCurrency: preferences.budgetCurrency ?? 'USD',
  }
}

function readBudgetLevel(travelStyles: string[]): string | undefined {
  if (travelStyles.includes('luxury')) return 'luxury'
  if (travelStyles.includes('budget')) return 'budget'
  return undefined
}

function hasPersistedSelection(profile: TripTravelProfile): boolean {
  if (profile.arrivalMode === 'SELF_ARRIVAL') {
    return Boolean(profile.selectedHotelId || profile.selectionFingerprint)
  }
  return Boolean(
    profile.selectedOutboundFlightId ||
      profile.selectedReturnFlightId ||
      profile.selectedHotelId ||
      profile.selectionFingerprint
  )
}

export class TripTravelSelectionService {
  private readonly db: typeof prisma
  private readonly getTrip: NonNullable<TripTravelSelectionDependencies['getTrip']>
  private readonly getPreferenceSet: NonNullable<
    TripTravelSelectionDependencies['getPreferenceSet']
  >
  private readonly getTravelInterests: NonNullable<
    TripTravelSelectionDependencies['getTravelInterests']
  >
  private readonly resolveCity: NonNullable<TripTravelSelectionDependencies['resolveCity']>
  private readonly retrieveDestinations: NonNullable<
    TripTravelSelectionDependencies['retrieveDestinations']
  >
  private readonly buildTrustedContext: NonNullable<
    TripTravelSelectionDependencies['buildTrustedContext']
  >
  private readonly buildPlanningPreview: typeof buildDestinationPlanningPreview
  private readonly buildSelfArrivalContext: NonNullable<
    TripTravelSelectionDependencies['buildSelfArrivalContext']
  >
  private readonly now: () => Date

  constructor(dependencies: TripTravelSelectionDependencies = {}) {
    this.db = dependencies.db ?? prisma
    this.getTrip = dependencies.getTrip ?? getTripById
    this.getPreferenceSet = dependencies.getPreferenceSet ?? getPreferenceSet
    this.getTravelInterests =
      dependencies.getTravelInterests ??
      (async (userId) => (await getProfileSummary(userId)).profile.travelInterests)
    this.resolveCity = dependencies.resolveCity ?? resolveDestinationCity
    this.retrieveDestinations =
      dependencies.retrieveDestinations ??
      ((query) => new DestinationRetrievalService().retrieve(query))
    this.buildTrustedContext =
      dependencies.buildTrustedContext ??
      (async (input) => {
        const scope = new TrustedTravelRequestScope(
          {
            destination: input.destination,
            durationDays: input.durationDays,
            userBudget: input.userBudget,
            userBudgetCurrency: input.userBudgetCurrency,
            searchInputs: input.searchInputs,
            fingerprint: input.fingerprint,
          },
          {},
          input.timing
        )
        const selection = await buildTrustedTravelSelectionContext(scope, input)
        return buildTrustedTravelBudgetContext(scope, selection)
      })
    this.buildPlanningPreview = dependencies.buildPlanningPreview ?? buildDestinationPlanningPreview
    this.buildSelfArrivalContext =
      dependencies.buildSelfArrivalContext ??
      (async (input) => {
        const city = await this.resolveCity(input.destination)
        if (!city) {
          throw new TravelSelectionError(
            'DESTINATION_CITY_NOT_FOUND',
            'Destination city is not available in the destination database.',
            400
          )
        }
        const hotelRequest: HotelSearchRequest = {
          cityId: city.id,
          destinationSlug: city.slug,
          checkInDate: input.searchInputs.tripStartDate,
          checkOutDate: input.searchInputs.tripEndDate,
          adults: input.searchInputs.travellers,
          children: 0,
          rooms: input.searchInputs.rooms,
          currency: input.searchInputs.currency,
        }
        const offerService = createDefaultTravelOfferService()
        const searchHotels = () => offerService.searchHotels(hotelRequest)
        const hotelSearch = input.timing
          ? await input.timing.measure('deterministic_hotel_generation', searchHotels)
          : await searchHotels()
        if (hotelSearch.status !== 'SUCCESS') {
          throw new TravelSelectionError(
            'HOTEL_OFFERS_UNAVAILABLE',
            'Hotel offers are unavailable for this self-arrival trip.',
            503
          )
        }
        const selectedHotelOffer = hotelSearch.offers.find(
          (offer) => offer.mockHotel?.hotelId === input.selectedHotelId
        )
        if (!selectedHotelOffer || selectedHotelOffer.dataStatus !== 'mock') {
          throw new TravelSelectionError(
            'OFFER_IDS_UNSUPPORTED',
            'The selected sample hotel is no longer available.',
            422
          )
        }
        const destinations =
          input.destinationCandidates ??
          (
            await this.retrieveDestinations({
              cityId: city.id,
              travelStyles: [],
              interests: [],
              limitPerType: 8,
              includeTypes: ['ATTRACTION'],
            })
          ).candidates
        const calculate = () =>
          new TripBudgetService().calculate({
            currency: input.searchInputs.currency,
            destinationCurrency: city.currencyCode ?? input.searchInputs.currency,
            travelerCount: input.searchInputs.travellers,
            durationDays: input.durationDays,
            userBudget: storedSurveyBudgetMoney({
              budget: input.userBudget,
              budgetCurrency: input.userBudgetCurrency,
            }),
            selectedFlightOffer: null,
            flightNotRequired: true,
            selectedHotelOffer,
            destinationCandidates: destinations,
          })
        const budgetSummary = input.timing
          ? await input.timing.measure('budget_calculation', calculate)
          : await calculate()
        return {
          fingerprint: buildSelfArrivalSelectionFingerprint({
            destination: input.destination,
            ...input.searchInputs,
          }),
          searchInputs: input.searchInputs,
          flightSearch: null,
          hotelSearch,
          selectedHotelOffer,
          budgetSummary,
          itineraryTravelContext: buildSelfArrivalTravelContext({
            selectedHotelOffer,
            budgetSummary,
            tripStartDate: input.searchInputs.tripStartDate,
            tripEndDate: input.searchInputs.tripEndDate,
            expectedArrivalTime: input.searchInputs.expectedArrivalTime,
            expectedDepartureTime: input.searchInputs.expectedDepartureTime,
            destinationCandidates: destinations,
          }),
        }
      })
    this.now = dependencies.now ?? (() => new Date())
  }

  async get(input: {
    tripId: string
    userId: string
    ownedTrip?: SelectionOwnedTrip
    timing?: RequestTiming
  }): Promise<TravelSelectionResponse> {
    input.timing?.record('destination_retrieval', 0)
    const context = await this.loadOwnedContext(input)
    return (await this.restoreFromContext(context, input.timing)).response
  }

  async save(input: {
    tripId: string
    userId: string
    ownedTrip?: SelectionOwnedTrip
    selection: SaveTravelSelectionInput
    timing?: RequestTiming
  }): Promise<ValidTravelSelectionResponse> {
    input.timing?.record('destination_retrieval', 0)
    const { profile, preferences } = await this.loadOwnedContext(input)
    if (!profile) {
      throw new TravelSelectionError(
        'TRAVEL_PROFILE_NOT_FOUND',
        'Search for sample travel options before reviewing a selection.',
        400
      )
    }

    const planning = requirePlanningFields(preferences)
    if (input.selection.arrivalMode === 'self_arrival') {
      const searchInputs = normalizedSearchInputs(
        input.selection
      ) as SelfArrivalTravelSelectionSearchInputs
      assertSupportedScenario(planning.destination, searchInputs)
      const trustedContext = await this.buildSelfArrivalContext({
        ...planning,
        searchInputs,
        selectedHotelId: input.selection.selectedHotelId,
        timing: input.timing,
      })
      const reviewedAt = this.now()
      const write = () =>
        this.db.tripTravelProfile.updateMany({
          where: {
            tripId: input.tripId,
            selectionVersion: input.selection.expectedVersion,
          },
          data: {
            arrivalMode: 'SELF_ARRIVAL',
            originAirportCode: null,
            destinationAirportCode: null,
            departureDate: new Date(`${searchInputs.tripStartDate}T00:00:00.000Z`),
            returnDate: new Date(`${searchInputs.tripEndDate}T00:00:00.000Z`),
            expectedArrivalTime: searchInputs.expectedArrivalTime ?? null,
            expectedDepartureTime: searchInputs.expectedDepartureTime ?? null,
            adults: searchInputs.travellers,
            children: 0,
            infants: 0,
            rooms: searchInputs.rooms,
            currency: searchInputs.currency,
            selectedOutboundFlightId: null,
            selectedReturnFlightId: null,
            selectedHotelId: input.selection.selectedHotelId,
            selectionFingerprint: trustedContext.fingerprint,
            selectionFingerprintVersion: TRAVEL_SELECTION_FINGERPRINT_VERSION,
            selectionProvider: TRAVEL_SELECTION_PROVIDER,
            selectionReviewedAt: reviewedAt,
            selectionVersion: { increment: 1 },
          },
        })
      const updated = input.timing
        ? await input.timing.measure('database_write', write)
        : await write()
      if (updated.count !== 1) {
        throw new TravelSelectionError(
          'TRAVEL_SELECTION_VERSION_CONFLICT',
          'This trip was reviewed in another browser session. Reload before saving again.',
          409
        )
      }

      return this.validResponse({
        profile: {
          ...profile,
          arrivalMode: 'SELF_ARRIVAL',
          selectionVersion: input.selection.expectedVersion + 1,
        },
        searchInputs,
        trustedContext,
        reviewedAt,
        selectedHotelId: input.selection.selectedHotelId,
      })
    }

    const flightSelection = input.selection as Extract<
      SaveTravelSelectionInput,
      { arrivalMode?: 'flight' }
    >
    const searchInputs = normalizedSearchInputs(
      flightSelection
    ) as FlightTravelSelectionSearchInputs
    assertSupportedScenario(planning.destination, searchInputs)
    const trustedContext = await this.regenerate({
      ...planning,
      searchInputs,
      selectedOutboundFlightId: flightSelection.selectedOutboundFlightId,
      selectedReturnFlightId: flightSelection.selectedReturnFlightId,
      selectedHotelId: flightSelection.selectedHotelId,
      timing: input.timing,
    })
    const reviewedAt = this.now()
    const write = () =>
      this.db.tripTravelProfile.updateMany({
        where: {
          tripId: input.tripId,
          selectionVersion: input.selection.expectedVersion,
        },
        data: {
          originAirportCode: searchInputs.originAirportCode,
          destinationAirportCode: searchInputs.destinationAirportCode,
          arrivalMode: 'FLIGHT',
          departureDate: new Date(`${searchInputs.outboundDate}T00:00:00.000Z`),
          returnDate: new Date(`${searchInputs.returnDate}T00:00:00.000Z`),
          expectedArrivalTime: null,
          expectedDepartureTime: null,
          adults: searchInputs.travellers,
          children: 0,
          infants: 0,
          rooms: searchInputs.rooms,
          cabinClass: searchInputs.cabinClass,
          currency: searchInputs.currency,
          selectedOutboundFlightId: flightSelection.selectedOutboundFlightId,
          selectedReturnFlightId: flightSelection.selectedReturnFlightId,
          selectedHotelId: flightSelection.selectedHotelId,
          selectionFingerprint: trustedContext.fingerprint,
          selectionFingerprintVersion: TRAVEL_SELECTION_FINGERPRINT_VERSION,
          selectionProvider: TRAVEL_SELECTION_PROVIDER,
          selectionReviewedAt: reviewedAt,
          selectionVersion: { increment: 1 },
        },
      })
    const updated = input.timing
      ? await input.timing.measure('database_write', write)
      : await write()
    if (updated.count !== 1) {
      throw new TravelSelectionError(
        'TRAVEL_SELECTION_VERSION_CONFLICT',
        'This trip was reviewed in another browser session. Reload before saving again.',
        409
      )
    }

    return this.validResponse({
      profile: { ...profile, selectionVersion: input.selection.expectedVersion + 1 },
      searchInputs,
      trustedContext,
      reviewedAt,
      selectedOutboundFlightId: flightSelection.selectedOutboundFlightId,
      selectedReturnFlightId: flightSelection.selectedReturnFlightId,
      selectedHotelId: flightSelection.selectedHotelId,
    })
  }

  async clear(input: {
    tripId: string
    userId: string
    ownedTrip?: SelectionOwnedTrip
    expectedVersion: number
    timing?: RequestTiming
  }): Promise<TravelSelectionResponse> {
    input.timing?.record('destination_retrieval', 0)
    input.timing?.record('gemini_invocation', 0)
    const { profile } = await this.loadOwnedContext(input)
    if (!profile || !hasPersistedSelection(profile)) {
      return { state: 'none', version: profile?.selectionVersion ?? 0 }
    }

    const write = () =>
      this.db.tripTravelProfile.updateMany({
        where: { tripId: input.tripId, selectionVersion: input.expectedVersion },
        data: {
          selectedOutboundFlightId: null,
          selectedReturnFlightId: null,
          selectedHotelId: null,
          selectionFingerprint: null,
          selectionFingerprintVersion: null,
          selectionProvider: null,
          selectionReviewedAt: null,
          selectionVersion: { increment: 1 },
        },
      })
    const updated = input.timing
      ? await input.timing.measure('database_write', write)
      : await write()
    if (updated.count !== 1) {
      throw new TravelSelectionError(
        'TRAVEL_SELECTION_VERSION_CONFLICT',
        'This trip was updated in another browser session. Reload before clearing it.',
        409
      )
    }

    return {
      state: 'none',
      version: input.expectedVersion + 1,
      searchInputs: profileSearchInputs(profile) ?? undefined,
    }
  }

  async getPlanningPreview(input: {
    tripId: string
    userId: string
    ownedTrip?: SelectionOwnedTrip
    timing?: RequestTiming
  }): Promise<DestinationPlanningPreviewResponse> {
    const context = await this.loadOwnedContext(input)
    const restored = await this.restoreFromContext(context, input.timing)
    if (restored.response.state !== 'valid' || !restored.trustedContext) {
      throw new TravelSelectionError(
        'TRAVEL_SELECTION_NOT_REVIEWED',
        'Review the current sample travel options before loading planning recommendations.',
        409
      )
    }

    const planning = requirePlanningFields(context.preferences)
    const metadata = () =>
      Promise.all([
        this.resolveCity(planning.destination),
        this.getTravelInterests(context.trip.userId),
      ])
    const [city, travelInterests] = input.timing
      ? await input.timing.measure('destination_metadata', metadata)
      : await metadata()
    if (!city) {
      throw new TravelSelectionError(
        'DESTINATION_CITY_NOT_FOUND',
        'Destination city is not available in the destination database.',
        400
      )
    }

    const retrieve = () =>
      this.retrieveDestinations({
        cityId: city.id,
        travelStyles: context.preferences.travelStyles,
        interests: [
          ...context.preferences.activityPreferences,
          ...context.preferences.foodPreferences,
          ...travelInterests,
        ],
        budgetLevel: readBudgetLevel(context.preferences.travelStyles),
        limitPerType: 8,
        includeTypes: ['ATTRACTION'],
      })
    const destinations = input.timing
      ? await input.timing.measure('destination_retrieval', retrieve)
      : await retrieve()
    const planningPreview =
      restored.trustedContext.flightSearch === null
        ? buildSelfArrivalTravelContext({
            selectedHotelOffer: restored.trustedContext.selectedHotelOffer,
            budgetSummary: restored.trustedContext.budgetSummary,
            tripStartDate: restored.trustedContext.searchInputs.tripStartDate,
            tripEndDate: restored.trustedContext.searchInputs.tripEndDate,
            expectedArrivalTime: restored.trustedContext.searchInputs.expectedArrivalTime,
            expectedDepartureTime: restored.trustedContext.searchInputs.expectedDepartureTime,
            destinationCandidates: destinations.candidates,
          }).planningPreview
        : this.buildPlanningPreview({
            context: restored.trustedContext,
            destinationCandidates: destinations.candidates,
            timing: input.timing,
          })
    if (!planningPreview.strictCandidateIds) {
      throw new TravelSelectionError(
        'DESTINATION_CANDIDATE_CONTRACT_VIOLATION',
        'Planning recommendations contained unsupported destination records.',
        422
      )
    }

    return {
      planningPreview,
      eligibleCandidates: destinations.candidates.length,
      message: 'Destination planning recommendations are ready.',
    }
  }

  private async loadOwnedContext(input: {
    tripId: string
    userId: string
    ownedTrip?: SelectionOwnedTrip
    timing?: RequestTiming
  }): Promise<OwnedSelectionContext> {
    const tripWork = () => this.getTrip(input.tripId, input.userId)
    const trip = input.ownedTrip
      ? input.ownedTrip
      : input.timing
        ? await input.timing.measure('trip_ownership_lookup', tripWork)
        : await tripWork()
    if (!trip || trip.id !== input.tripId || trip.userId !== input.userId) {
      throw new TravelSelectionError('TRIP_NOT_FOUND', 'Trip not found.', 404)
    }

    const load = () =>
      Promise.all([
        trip.travelProfile !== undefined
          ? Promise.resolve(trip.travelProfile)
          : this.db.tripTravelProfile.findUnique({ where: { tripId: input.tripId } }),
        trip.preferenceSet
          ? Promise.resolve(trip.preferenceSet)
          : this.getPreferenceSet(input.tripId),
      ])
    const [profile, preferences] = input.timing
      ? await input.timing.measure('trip_profile_loading', load)
      : await load()
    if (!preferences?.destination) {
      throw new TravelSelectionError(
        'PREFERENCES_NOT_FOUND',
        'Trip destination preferences are missing.',
        400
      )
    }
    return { trip, profile, preferences }
  }

  private async restoreFromContext(
    context: OwnedSelectionContext,
    timing?: RequestTiming
  ): Promise<RestoredSelection> {
    const { profile, preferences } = context
    const searchInputs = profile ? profileSearchInputs(profile) : null
    if (!profile || !hasPersistedSelection(profile)) {
      return {
        response: {
          state: 'none',
          version: profile?.selectionVersion ?? 0,
          searchInputs: searchInputs ?? undefined,
        },
      }
    }
    if (!searchInputs) {
      return { response: this.untrustedState(profile, 'invalid', 'PROFILE_INCOMPLETE') }
    }
    if (profile.selectionProvider !== TRAVEL_SELECTION_PROVIDER) {
      return {
        response: this.untrustedState(profile, 'invalid', 'PROVIDER_UNSUPPORTED', searchInputs),
      }
    }
    if (profile.selectionFingerprintVersion !== TRAVEL_SELECTION_FINGERPRINT_VERSION) {
      return {
        response: this.untrustedState(
          profile,
          'stale',
          'FINGERPRINT_VERSION_UNSUPPORTED',
          searchInputs
        ),
      }
    }
    if (!profile.selectedHotelId || !profile.selectionReviewedAt) {
      return {
        response: this.untrustedState(profile, 'invalid', 'OFFER_IDS_UNSUPPORTED', searchInputs),
      }
    }

    const planning = requirePlanningFields(preferences)
    if (searchInputs.arrivalMode === 'self_arrival') {
      const fingerprint = timing
        ? timing.measureSync('fingerprint_generation', () =>
            buildSelfArrivalSelectionFingerprint({
              destination: planning.destination,
              ...searchInputs,
            })
          )
        : buildSelfArrivalSelectionFingerprint({
            destination: planning.destination,
            ...searchInputs,
          })
      if (fingerprint !== profile.selectionFingerprint) {
        return {
          response: this.untrustedState(profile, 'stale', 'FINGERPRINT_MISMATCH', searchInputs),
        }
      }

      try {
        const trustedContext = await this.buildSelfArrivalContext({
          ...planning,
          searchInputs,
          selectedHotelId: profile.selectedHotelId,
          timing,
        })
        return {
          trustedContext,
          response: this.validResponse({
            profile,
            searchInputs,
            trustedContext,
            reviewedAt: profile.selectionReviewedAt,
          }),
        }
      } catch (error) {
        if (error instanceof TravelSelectionError && error.code === 'OFFER_IDS_UNSUPPORTED') {
          return {
            response: this.untrustedState(
              profile,
              'invalid',
              'OFFER_IDS_UNSUPPORTED',
              searchInputs
            ),
          }
        }
        return {
          response: this.untrustedState(profile, 'invalid', 'REGENERATION_FAILED', searchInputs),
        }
      }
    }

    if (!profile.selectedOutboundFlightId || !profile.selectedReturnFlightId) {
      return {
        response: this.untrustedState(profile, 'invalid', 'OFFER_IDS_UNSUPPORTED', searchInputs),
      }
    }

    const trustedInput: Parameters<
      NonNullable<TripTravelSelectionDependencies['buildTrustedContext']>
    >[0] = {
      ...planning,
      searchInputs,
      selectedOutboundFlightId: profile.selectedOutboundFlightId,
      selectedReturnFlightId: profile.selectedReturnFlightId,
      selectedHotelId: profile.selectedHotelId,
      timing,
    }
    const fingerprint = timing
      ? timing.measureSync('fingerprint_generation', () =>
          buildTravelSelectionFingerprint({ destination: planning.destination, ...searchInputs })
        )
      : buildTravelSelectionFingerprint({ destination: planning.destination, ...searchInputs })
    if (fingerprint !== profile.selectionFingerprint) {
      return {
        response: this.untrustedState(profile, 'stale', 'FINGERPRINT_MISMATCH', searchInputs),
      }
    }

    trustedInput.fingerprint = fingerprint

    try {
      const trustedContext = await this.regenerate(trustedInput)
      return {
        trustedContext,
        response: this.validResponse({
          profile,
          searchInputs,
          trustedContext,
          reviewedAt: profile.selectionReviewedAt,
        }),
      }
    } catch (error) {
      if (error instanceof TravelSelectionError && error.code === 'OFFER_IDS_UNSUPPORTED') {
        return {
          response: this.untrustedState(profile, 'invalid', 'OFFER_IDS_UNSUPPORTED', searchInputs),
        }
      }
      return {
        response: this.untrustedState(profile, 'invalid', 'REGENERATION_FAILED', searchInputs),
      }
    }
  }

  private async regenerate(
    input: Parameters<NonNullable<TripTravelSelectionDependencies['buildTrustedContext']>>[0]
  ): Promise<TrustedTravelBudgetContext> {
    try {
      return await this.buildTrustedContext(input)
    } catch (error) {
      if (error instanceof TrustedTravelContextError && error.code === 'OFFER_IDS_UNSUPPORTED') {
        throw new TravelSelectionError('OFFER_IDS_UNSUPPORTED', error.message, 422)
      }
      throw error
    }
  }

  private validResponse(input: {
    profile: TripTravelProfile
    searchInputs: TravelSelectionSearchInputs
    trustedContext: TrustedTravelBudgetContext | SelfArrivalTrustedContext
    reviewedAt: Date
    selectedOutboundFlightId?: string
    selectedReturnFlightId?: string
    selectedHotelId?: string
  }): ValidTravelSelectionResponse {
    const selfArrival = input.searchInputs.arrivalMode === 'self_arrival'
    const selectedHotelId = input.selectedHotelId ?? input.profile.selectedHotelId
    if (!selectedHotelId) {
      throw new TravelSelectionError(
        'OFFER_IDS_UNSUPPORTED',
        'The selected sample hotel is no longer available.',
        422
      )
    }
    return {
      state: 'valid',
      arrivalMode: selfArrival ? 'self_arrival' : 'flight',
      version: input.profile.selectionVersion,
      reviewedAt: input.reviewedAt.toISOString(),
      searchInputs: input.searchInputs,
      ...(selfArrival
        ? {}
        : {
            selectedOutboundFlightId:
              input.selectedOutboundFlightId ?? input.profile.selectedOutboundFlightId ?? undefined,
            selectedReturnFlightId:
              input.selectedReturnFlightId ?? input.profile.selectedReturnFlightId ?? undefined,
          }),
      selectedHotelId,
      flightSearch: input.trustedContext.flightSearch,
      hotelSearch: input.trustedContext.hotelSearch,
      budgetSummary: input.trustedContext.budgetSummary,
      itineraryTravelContext: input.trustedContext.itineraryTravelContext,
      planningPreview: input.trustedContext.itineraryTravelContext.planningPreview,
      message: 'Your reviewed sample travel options have been restored.',
    }
  }

  private untrustedState(
    profile: TripTravelProfile,
    state: 'stale' | 'invalid',
    reasonCode: NonNullable<TravelSelectionBaseResponse['reasonCode']>,
    searchInputs?: TravelSelectionSearchInputs
  ): TravelSelectionResponse {
    return {
      state,
      version: profile.selectionVersion,
      searchInputs,
      reasonCode,
      message:
        state === 'stale'
          ? 'Your trip details changed, so please review the latest sample travel options.'
          : 'Your saved sample travel options could not be verified. Please review the latest options.',
    }
  }
}
