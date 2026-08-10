/**
 * Centralised API endpoint constants.
 * Always import from here — never hard-code API paths in hooks or components.
 */

export const API = {
  PROFILE: '/api/profile',
  AVATAR: '/api/avatar',
  TRIPS: '/api/trips',
  AUTH_CALLBACK: '/api/auth/callback',
  HOME_OBSERVABILITY: '/api/observability/home',

  // Dynamic helpers
  trip: (tripId: string) => `/api/trips/${tripId}`,
  tripPreferences: (tripId: string) => `/api/trips/${tripId}/preferences`,
  tripGenerate: (tripId: string) => `/api/trips/${tripId}/generate`,
  tripTravelProfile: (tripId: string) => `/api/trips/${tripId}/travel-profile`,
  tripFlights: (tripId: string) => `/api/trips/${tripId}/flights`,
  tripHotels: (tripId: string) => `/api/trips/${tripId}/hotels`,
  tripBudget: (tripId: string) => `/api/trips/${tripId}/budget`,
  tripTravelSelection: (tripId: string) => `/api/trips/${tripId}/travel-selection`,
  tripPlanningPreview: (tripId: string) => `/api/trips/${tripId}/planning-preview`,
  tripPlan: (tripId: string) => `/api/trips/${tripId}/plan`,
  tripItineraryEditor: (tripId: string) => `/api/trips/${tripId}/itinerary-editor`,
  tripItineraryReorder: (tripId: string) => `/api/trips/${tripId}/itinerary-editor/reorder`,
  tripItineraryLock: (tripId: string) => `/api/trips/${tripId}/itinerary-editor/lock`,
  tripItineraryNotes: (tripId: string) => `/api/trips/${tripId}/itinerary-editor/notes`,
  tripItineraryReplacements: (tripId: string) =>
    `/api/trips/${tripId}/itinerary-editor/replacements`,
  tripItineraryRegenerateDay: (tripId: string) =>
    `/api/trips/${tripId}/itinerary-editor/regenerate-day`,
  tripItineraryUndo: (tripId: string) => `/api/trips/${tripId}/itinerary-editor/undo`,
  tripItineraryRevisions: (tripId: string) => `/api/trips/${tripId}/itinerary-revisions`,
  tripItineraryRevision: (tripId: string, revisionId: string) =>
    `/api/trips/${tripId}/itinerary-revisions/${revisionId}`,
  tripItineraryRevisionRestore: (tripId: string, revisionId: string) =>
    `/api/trips/${tripId}/itinerary-revisions/${revisionId}/restore`,
} as const
