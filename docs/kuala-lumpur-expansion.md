# Kuala Lumpur Destination Expansion Pass

## Scope and coverage model

This pass adds 32 reviewed Kuala Lumpur trip-planning attractions without changing the supported-destination set, map provider, or runtime retrieval architecture. The additions are deliberately tagged for practical itinerary use rather than presented as a uniform city-centre list.

| Coverage corridor | Additions |
| --- | ---: |
| KLCC | 3 |
| Bukit Bintang / TRX | 7 |
| Chinatown / Merdeka | 6 |
| Kampung Baru | 2 |
| Lake Gardens / Titiwangsa | 6 |
| Sentul arts | 1 |
| Bangsar / Mid Valley | 1 |
| Mont Kiara / Publika | 3 |
| Greater KL excursion | 3 |

Greater KL additions are explicitly tagged `greater-kl-excursion`; this includes Royal Selangor Visitor Centre, FRIM Kepong, and Sunway Lagoon. They are never represented as central KL attractions. The deterministic feasibility gate prevents an excursion from being mixed with another corridor on the same day and excludes it from constrained arrival or departure days.

The batch contains 12 records with the `entertainment` subcategory. The breakdown by import category is: cultural venue (8), local experience (8), place of worship (4), museum (3), park (2), theme park (2), and one each of gallery, historic, landmark, nature reserve, and zoo.

## Entertainment taxonomy

`Entertainment` is a global questionnaire preference, not a KL-only special case. It is available in the existing activity selector with an accessible pressed state and keyboard activation. It remains compatible with legacy preference values because preference validation remains intentionally open to valid stored selections.

The retrieval taxonomy maps entertainment-specific records and related visitor experiences—such as cultural venues, theatres, science centres, immersive attractions, cinemas, zoos, theme parks, and water parks—to the `entertainment` retrieval category. Ranking promotes an entertainment match when the traveller selected it; diversity controls still cap category concentration so it does not dominate unrelated itineraries. Nightlife and family categories keep their existing, separate meanings.

## Source and visual policy

Each curated record has two field-scoped provenance references: its official venue, government, museum, or operator source for identity/category/public access, and a coordinate reference to OpenStreetMap. The exact URLs, stable curated identifiers, verification date, and supported fields are stored in [`kualaLumpurExpansionData.ts`](../src/services/destinations/curated/kualaLumpurExpansionData.ts).

This pass intentionally imports no new images. Existing attraction and city imagery therefore remains untouched, while the established visual fallback continues to cover records without a confidently licensed, attraction-specific image.

## Safe import and verification workflow

The bounded importer reuses the shared pipeline's validation, deduplication, provenance, and merge behaviour. It is dry-run by default:

```bash
npm run destinations:kuala-lumpur:expand -- --dry-run
npm run destinations:kuala-lumpur:expand -- --commit
npm run destinations:kuala-lumpur:expand -- --dry-run
```

The first command validates the exact 32-record batch without writing. The explicit `--commit` mode is required for persistence. The final rerun is the idempotency check: it must report existing exact/skip decisions and create no duplicates. The importer does not alter Bangkok or Phu Quoc records, does not enrich with external AI, and does not make runtime itinerary generation depend on web access.

### Verification performed (2026-08-11)

- The pre-import database audit recorded 35 Kuala Lumpur attractions and 56
  provenance records. The curated additions do not modify existing attraction
  records or city-level imagery.
- The scoped importer dry run discovered and normalized 32 records, accepting
  all 32 as new records with no duplicate, conflict, manual-review, rejected,
  or failed records.
- The full automated suite passed: 71 test files and 421 tests. Type checking,
  ESLint (with five pre-existing `no-console` warnings), Prisma validation, the
  production build, and `npm audit --omit=dev` also passed.

## Known limitations

No routing provider is introduced. Corridor tags and the existing deterministic feasibility rules are a conservative planning approximation, not real-time travel-time estimates. Opening hours, ticket prices, and event calendars are not invented; where no durable reviewed fact exists, the established unknown/fallback behaviour applies.
