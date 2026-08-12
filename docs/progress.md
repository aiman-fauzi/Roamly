# Roamly - Development Progress

> **Project:** Roamly - AI-Powered Travel Planning SaaS
> **Tagline:** Plan Less. Explore More.
> **Last Updated:** 2026-08-11
> **Stack:** Next.js 16, TypeScript, Tailwind CSS, Supabase, Prisma, Google Gemini

---

## Overall Status

| Phase | Name                     | Status   | Notes                                                                                                                               |
| ----- | ------------------------ | -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 0     | Foundation               | Complete | Folder structure, config, schema, types, Prisma generation script                                                                   |
| 1     | Authentication           | Complete | Email/password UI, Google OAuth callback, profile seeding, Next proxy auth guard                                                    |
| 2     | Profile                  | Complete | Profile API, hook, profile card, avatar upload with validation                                                                      |
| 3     | Trip & Questionnaire     | Complete | Trip routes, preferences route, persisted 9-step questionnaire flow                                                                 |
| 4     | AI Itinerary Generation  | Complete | Generation route, Gemini provider integration, itinerary display                                                                    |
| 5     | Dashboard & Trip History | Complete | Dashboard, trip list/cards, empty state, optimistic delete, app shell                                                               |
| 6     | Polish & QA              | Partial  | Local code verification passes; external E2E, real Supabase/Gemini, and responsive/a11y browser QA still require configured runtime |

---

## Completed In This Pass

### Kuala Lumpur Destination Expansion Pass

- Added a separate, deterministic 32-record Kuala Lumpur curation batch with field-scoped official/operator and coordinate provenance, stable `curated:kuala-lumpur:*` identifiers, and no new image assignments.
- Added a separate, deterministic reviewed-attraction visual pass for the Kuala Lumpur expansion: 23 exact Wikimedia Commons assets with full attribution and verification metadata, strict attraction-source binding, idempotent curation, optimized 3:2 itinerary-card rendering, and nine explicitly documented fallback gaps rather than misleading substitutes.
- Added global `Entertainment` support to the activity selector, preference validation/persistence contract, retrieval taxonomy/ranking, and deterministic planning context while maintaining legacy preference compatibility.
- Added structured corridor tags for KLCC, Bukit Bintang, Chinatown/Merdeka, Kampung Baru, Lake Gardens/Titiwangsa, Sentul, Bangsar/Mid Valley, Mont Kiara/Publika, and clearly labelled Greater KL excursions.
- Extended feasibility checks so Greater KL excursions are not mixed with a central-KL corridor on the same day and are not used on restricted arrival or departure days.
- Added regression coverage for Entertainment selection and keyboard activation, preference compatibility, curated-data validation, controlled importer modes, entertainment retrieval, structured locality, and excursion repair. Details and operational commands are in `docs/kuala-lumpur-expansion.md`.

### Destination Visual Pass

- Added a deterministic, reviewed city-level visual catalog for Bangkok, Kuala Lumpur, and Phu Quoc: three Wikimedia Commons files per destination with exact file page, creator, licence, attribution, source identifier, dimensions, display order, and verification date.
- Added additive-only `DestinationImage` curation metadata (`curationKey`, creator profile URL, dimensions, verification state/date), a unique curation key, and a city/review/order index. Existing attraction images and destination provenance are not replaced.
- Added an idempotent `npm run destinations:visuals:curate` workflow that validates the fixed manifest, requires active city/country records, rejects unsupported or unverified metadata, and prevents duplicates by curation key and source identity.
- Added active-record-only reviewed visual retrieval to Home, synchronized Home search/map previews, recent-trip thumbnails, travel-planning context, and itinerary headers. Failed/missing images preserve a fixed-size accessible fallback and do not block travel planning.
- Added source, curation, retrieval, rendering, attribution, broken-image fallback, search-selection, and map-selection coverage. Provider policy and safe operational instructions are recorded in `docs/destination-visual-pass.md`.
- Applied the additive production migration, ran the reviewed visual curator (9 creates, then 0 creates/9 updates), audited destination integrity, and released commit `96c9996` to `https://roamly-lemon.vercel.app` in Vercel `sin1`.

### Itinerary Feasibility, Self-Arrival, and Home Discovery

- Added a strict post-generation feasibility gate after destination/offer validation and before persistence. It validates arrival-day capacity, final-day cutoff, activity intensity/count/locality, duplicates, and locked items without weakening candidate validation.
- Added deterministic move, strict-candidate replacement, and removal repairs, aggregate/roadmap recalculation, bounded diagnostics, and previous-itinerary preservation for unrepairable output.
- Added additive `TripArrivalMode` persistence with a safe `FLIGHT` default plus optional expected arrival/departure times. Self-arrival skips all flight search/selection, rejects flight IDs, regenerates hotel-only trusted context, and marks flight cost as `Not included`.
- Added conservative self-arrival timing defaults, mode-switch invalidation, hotel-required review, Kuala Lumpur planner coverage, and workspace controls for flight versus independently arranged transport.
- Replaced the authenticated dashboard landing experience with a travel-first Home on `/dashboard`, preserving the existing route rather than adding a duplicate `/home` concept.
- Added reviewed metadata and aliases for Kuala Lumpur, Bangkok, and Phu Quoc; unsupported destinations cannot enter the trip-creation flow.
- Added a destination-level Leaflet adapter that reuses the itinerary map provider architecture, synchronizes search and marker selection, respects reduced motion, validates map points, and leaves search usable when tiles fail.
- Added derived owner-scoped active-trip readiness, compact recent trips, server-validated destination preselection, and privacy-safe Home/feasibility operations.
- No destination imports, live booking providers, scraping, or destination-data mutations were added in this milestone.

### Kuala Lumpur and Bangkok Golden Travel Expansion

- Expanded the existing deterministic providers with exact `KUL <-> BKK` and `KUL <-> DMK` routes, separate BKK/DMK airport metadata, and six fictional hotels each for Bangkok and Kuala Lumpur.
- Added stable destination resolution for Kuala Lumpur, Bangkok, and Phu Quoc while keeping airport codes distinct from destination IDs and rejecting unknown or mismatched routes.
- Added modeled BKK, DMK, and KUL timing buffers, preserved origin-first currency resolution, and extended additive hotel-area planning influence without excluding distant strong matches such as Batu Caves.
- Validated 18 curated Kuala Lumpur records, excluded three production duplicates, and committed a checksum-backed allowlist of 15 records. Production Kuala Lumpur now has 35 active attractions, 12 active licensed images, and 56 attraction provenance rows.
- Fixed the importer's shared-tag write path so connecting an existing tag no longer changes its metadata. The ten timestamps touched during the pilot were transactionally restored, returning Bangkok and Phu Quoc to their exact pre-import hashes.
- Verified the Kuala Lumpur import rerun as 15 exact duplicates and 15 skips with no destination writes. No schema migration was required.
- Kept local Kuala Lumpur `self_arrival` out of scope because the current trusted profile requires a flight pair; Kuala Lumpur golden tests use BKK or DMK as the origin.

### Itinerary Revision History and Animated Map

- Added additive `ItineraryRevision` persistence with atomic pre-mutation snapshots, configurable newest-20 retention, server-derived action metadata, and active-candidate validation.
- Added owner-scoped revision list, sanitized preview, explicit restore, and quick undo APIs while preserving `itineraryEditVersion` compare-and-swap behavior.
- Added the responsive revision-history UI with compact comparisons, restore confirmation, optimistic rollback, and immediate editor/map refresh.
- Added a provider-neutral map adapter with Leaflet and OpenStreetMap tiles, explicit attribution, numbered day/stop markers, ordered day lines, lock and selection states, and synchronized itinerary cards.
- Added play, pause, previous, next, restart, day emphasis, reduced-motion handling, mobile full-screen mode, and resilient empty/offline/provider-failure states.
- Added privacy-safe revision operation metrics and client map diagnostics without itinerary content, destination identity, coordinates, trip IDs, or user IDs.
- Added revision transaction/service tests, editor integration tests, map contract/component tests, and a Strict Mode map lifecycle regression test.

### Production Observability and Itinerary Editing

- Added stable JSONL operation metrics for authentication, ownership, trusted travel-selection reads/writes/deletes, planning preview, destination retrieval, itinerary generation, Gemini invocation, provider fallback, cache state, region, and cold/warm runtime state.
- Added practical p95/error-rate thresholds, Vercel log guidance, and `npm run observability:travel-summary -- --input=<log-jsonl>` for latency/outcome/cache/error/region summaries.
- Added additive `Trip.itineraryEditVersion` persistence and owner-scoped atomic compare-and-swap writes for all itinerary mutations.
- Added strict reorder, lock, notes, replacement-options, replacement, and single-day regeneration APIs. Candidate validation remains exact and active-record-only.
- Added deterministic no-write regeneration fallback, locked-item preservation, other-day preservation, replacement source history, updated budget/roadmap summaries, and map-ready coordinate output.
- Replaced passive itinerary rows with a responsive editor supporting desktop drag, keyboard/touch move controls, cross-day movement, locks, notes, alternatives, fallback review, optimistic rollback, conflict reload, and save/retry states.
- Updated Next.js to `16.3.0` and PostCSS to `8.5.23` after production audit advisories were published for the previous versions.

### Recent Travel Knowledge and Planning Pipeline Work

- Added destination import normalization, relevance filtering, durable destination facts, provenance, staleness, and database-grounded Gemini candidate validation.
- Optimized itinerary generation for production latency by sending a compact Supabase-grounded candidate contract to Gemini, capping the default candidate set at 6, disabling Gemini thinking, limiting output tokens, and enriching compact candidate IDs server-side after validation.
- Added provider-neutral flight and hotel offer contracts with deterministic mock providers, in-process offer caching, currency conversion, deterministic trip budgeting, and mocked travel-planning orchestration.
- Added durable trip travel inputs with `TripTravelProfile`, sanitized `TripFlightSelection` and `TripHotelSelection` snapshots, and persisted `TripBudgetSnapshot` rows.
- Added trip-scoped routes for travel-profile read/update, flight/hotel search using persisted inputs, offer selection, current selection reads, refresh, budget preview, and full planning.
- Added validation and tests for date-only handling, traveler/room rules, selection expiry/idempotency/replacement, budget snapshot superseding, persisted profile planning, and route ownership/delegation.

### Setup and Compatibility

- Installed dependencies and generated `package-lock.json`.
- Added missing `autoprefixer` dev dependency required by `postcss.config.js`.
- Converted unsupported `next.config.ts` to `next.config.mjs`.
- Upgraded Next.js from `14.2.4` to `16.2.9` and migrated the auth guard from middleware to `src/proxy.ts`.
- Updated the proxy to bypass public routes before constructing the Supabase client, so the landing/auth pages render locally before `.env.local` is configured.
- Replaced the removed `next lint` command with direct ESLint invocation: `eslint src --ext .ts,.tsx`.
- Removed `next/font/google` so production builds do not require network access to Google Fonts.
- Added Tailwind CSS variable aliases (`border`, `input`, `ring`, `background`, `foreground`, `card`) required by `globals.css`.
- Updated Prisma scripts to use the repository schema path: `src/db/schema.prisma`.
- Regenerated Prisma Client from the schema.
- Updated Supabase packages to `@supabase/ssr@0.12.0` and `@supabase/supabase-js@2.110.0`, including the async cookie adapter required by Next 16.
- Added a PostCSS override for `postcss@8.5.16` and verified the production dependency audit is clean.

### Authentication and Profile

- OAuth callback now exchanges the code, mirrors the Supabase user into Prisma, seeds the first profile, and redirects appropriately.
- Profile and avatar routes now defensively ensure the app-side user/profile rows exist before updates.

### Trip and Questionnaire

- Implemented single-trip `GET` and `DELETE` API routes with session and ownership checks.
- Implemented preference persistence route with shared validation.
- Implemented questionnaire schemas, step validation, full-answer validation, and API payload serialization.
- Implemented `useQuestionnaire` with `sessionStorage` persistence, step navigation, validation, and submit state.
- Implemented `Slider`, `Stepper`, and `Chip` UI controls.
- Implemented all 9 questionnaire step components, progress bar, shell, submit flow, and trip creation launcher.

### AI Itinerary Flow

- Implemented `/api/trips/[tripId]/generate`.
- The route verifies ownership, checks required preferences, calls the AI service, and only marks a trip `COMPLETE` after a successful itinerary response.
- Implemented itinerary header, day cards, activity items, and a client itinerary view with loading, error, draft redirect, and empty states.

### Dashboard and Layout

- Implemented `useTrips` with fetching, retry, and optimistic delete rollback.
- Implemented trip cards, trip list, empty state, dashboard view, navbar, page wrapper, and sidebar.
- Replaced placeholder landing/auth shell content with clean Roamly branding and a compact itinerary preview.

### Tests Added

- `src/lib/validations/__tests__/questionnaireValidation.test.ts`
- `src/components/ui/__tests__/controls.test.tsx`

Current unit coverage verifies questionnaire validation/serialization and range/selection control behavior.

---

## Verification

| Command                 | Status | Notes                                                                                              |
| ----------------------- | ------ | -------------------------------------------------------------------------------------------------- |
| `npm run db:generate`   | Passed | Prisma Client generated from `src/db/schema.prisma`                                                |
| `npm run typecheck`     | Passed | `tsc --noEmit`                                                                                     |
| `npm run lint`          | Passed | 5 existing console warnings in destination pipeline/audit files; 0 errors                          |
| `npm run test`          | Passed | 66 files, 403 tests                                                                                |
| `npm run build`         | Passed | Next.js 16.3.0 production build                                                                    |
| `npm audit --omit=dev`  | Passed | Production dependency tree reports 0 vulnerabilities                                               |
| Local dev server        | Passed | `http://localhost:3000/` returned HTTP 200 after elevated persistent launch                        |
| Local production server | Passed | `next start -p 3210` returned HTTP 200                                                             |
| Live Gemini dry-run     | Passed | Kuala Lumpur, 4 candidates, 2.8s provider latency, 4 valid items, 0 rejected/unknown/duplicate IDs |

---

## Remaining Phase 6 Work

These are not blocked by source stubs, but they require configured services or browser/runtime setup:

- Run a real Supabase-backed registration/login/profile/trip flow.
- Run AI generation with a valid `GEMINI_API_KEY` and `GEMINI_MODEL` and confirm timeout/schema-error behavior.
- Add and run Playwright E2E coverage for register, login, questionnaire, itinerary, delete, and empty state.
- Extend browser E2E coverage beyond the completed itinerary editor/map QA at 375px, 768px, and 1440px.
- Perform an accessibility audit with an axe/Playwright pass.
- Review remaining full `npm audit` advisories in dev tooling: Vitest/Vite/esbuild/tsx. Production audit is clean; npm's forced upgrade path failed with `Invalid Version` in this dependency tree.
