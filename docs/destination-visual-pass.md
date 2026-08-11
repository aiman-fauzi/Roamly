# Destination Visual Pass

## Scope

Roamly now has a reviewed city-level visual catalog for Bangkok, Kuala Lumpur, and Phu Quoc. It does not change supported destinations, destination aliases, candidate validation, feasibility validation, the map provider, or mock travel offers.

## Provider and licence handling

The catalog uses nine manually reviewed Wikimedia Commons files, three per supported destination. Each asset is recorded with its original file page, direct image URL, creator, available creator profile URL, licence, attribution, intrinsic dimensions, stable curation key, display order, and verification timestamp.

Only `CC0`, `CC BY 4.0`, `CC BY-SA 3.0`, and `CC BY-SA 4.0` files are accepted. The manifest rejects unsupported licences, incomplete source URLs, missing attribution or alternative text, inadequate dimensions, invalid verification dates, duplicate source records, missing primary images, and non-contiguous display order.

Wikimedia Commons requires reuse to follow each file's own licence terms, including creator credit and licence details where required. Roamly displays an attribution link to the original Commons file page for every displayed curated image. No Commons API lookup or image search runs at page request time.

- Provider guidance: <https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia>
- Metadata API: <https://www.mediawiki.org/wiki/API:Imageinfo>

## Curated selections

| Destination | Images | Primary image |
| --- | ---: | --- |
| Bangkok | 3 | Bangkok Skytrain at sunset, Diliff, CC BY-SA 3.0 |
| Kuala Lumpur | 3 | Kuala Lumpur skyline from KL Tower, Vyacheslav Argenberg, CC BY 4.0 |
| Phu Quoc | 3 | Phu Quoc beach sunset, Elmschrat, CC0 |

The full source metadata and stable keys live in `src/services/destinations/visuals/destinationVisualManifest.ts`.

## Data and import workflow

Migration `20260811120000_destination_visual_curation` adds only nullable curation metadata, image dimensions, verification fields, and indexes to `destination_images`. Existing attraction-linked images and provenance remain unchanged.

Run the reviewed curation command only after the migration is applied:

```powershell
npm run destinations:visuals:curate -- --dry-run
npm run destinations:visuals:curate
```

The command validates the fixed manifest, resolves only active city and country rows, uses the stable `curationKey` unique constraint, and adopts an exact existing city/source match instead of creating a duplicate. A repeat run updates the nine known rows rather than inserting more rows.

## UI and fallback behavior

Home receives reviewed production visuals in parallel with owner-scoped trip data. Search and map marker selection use the same selected destination state and therefore the same image. Active destination rows supply the reviewed-place count; supported aliases continue to be resolved by the existing allowlist.

The same city visual is available in the travel-planning header, itinerary header, and compact recent-trip rows. Itinerary activity cards still use only attraction-linked images and do not receive a destination image by implication.

`next/image` is configured for the narrow Wikimedia upload path, uses fixed aspect-ratio frames and responsive sizes, and preloads only the visible destination hero. Missing metadata or a failed image request renders a fixed-size accessible fallback; search, map, and trip continuation stay usable.
