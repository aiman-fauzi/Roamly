import type { SupportedDestinationSlug } from '@/services/destinations/supportedDestinations'

export interface CuratedDestinationVisualAsset {
  curationKey: string
  destinationSlug: SupportedDestinationSlug
  sourceProvider: 'wikimedia-commons'
  sourceRecordId: string
  url: string
  pageUrl: string
  author: string
  authorUrl: string | null
  licenseName: string
  licenseUrl: string
  attribution: string
  width: number
  height: number
  altText: string
  sortOrder: number
  isPrimary: boolean
  verifiedAt: string
}

const VERIFIED_AT = '2026-08-11T00:00:00.000Z'

export const CURATED_DESTINATION_VISUALS = [
  {
    curationKey: 'destination-visual:bangkok:skytrain-sunset',
    destinationSlug: 'bangkok',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Bangkok skytrain sunset.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f6/Bangkok_skytrain_sunset.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bangkok_skytrain_sunset.jpg',
    author: 'Diliff',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Diliff',
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by Diliff, CC BY-SA 3.0',
    width: 3072,
    height: 2048,
    altText: 'Bangkok skyline and Skytrain at sunset along Thanon Naradhiwas Rajanagarindra.',
    sortOrder: 0,
    isPrimary: true,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:bangkok:chao-phraya-skyline',
    destinationSlug: 'bangkok',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Bangkok, Thailand, Chao Praya, 2024.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/d/df/Bangkok%2C_Thailand%2C_Chao_Praya%2C_2024.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bangkok,_Thailand,_Chao_Praya,_2024.jpg',
    author: 'OPK-Photography',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:OPK-Photography',
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by OPK-Photography, CC BY-SA 4.0',
    width: 3200,
    height: 1800,
    altText: 'Bangkok skyline along the Chao Phraya River.',
    sortOrder: 1,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:bangkok:wat-arun-warriors',
    destinationSlug: 'bangkok',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:20171201 Wat Arun Bangkok 6443 DxO.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f7/20171201_Wat_Arun_Bangkok_6443_DxO.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:20171201_Wat_Arun_Bangkok_6443_DxO.jpg',
    author: 'Jakub Ha\u0142un',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Jakubhal',
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Jakub Ha\u0142un, CC BY-SA 4.0',
    width: 3047,
    height: 2123,
    altText: 'Monkey warrior statues at Wat Arun in Bangkok.',
    sortOrder: 2,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:kuala-lumpur:kl-tower-panorama',
    destinationSlug: 'kuala-lumpur',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Kuala Lumpur, Malaysia, Skyline.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/b/b4/Kuala_Lumpur%2C_Malaysia%2C_Skyline.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Kuala_Lumpur,_Malaysia,_Skyline.jpg',
    author: 'Vyacheslav Argenberg',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Argenberg',
    licenseName: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Photo by Vyacheslav Argenberg, CC BY 4.0',
    width: 3984,
    height: 2656,
    altText: 'Panoramic skyline view of Kuala Lumpur from KL Tower.',
    sortOrder: 0,
    isPrimary: true,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:kuala-lumpur:cityscape-dusk',
    destinationSlug: 'kuala-lumpur',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:KL - Cityscape at dusk.JPG',
    url: 'https://upload.wikimedia.org/wikipedia/commons/3/34/KL_-_Cityscape_at_dusk.JPG',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:KL_-_Cityscape_at_dusk.JPG',
    author: 'Azreey',
    authorUrl: null,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by Azreey, CC BY-SA 3.0',
    width: 3776,
    height: 2520,
    altText: 'Kuala Lumpur city skyline at dusk.',
    sortOrder: 1,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:kuala-lumpur:petronas-towers',
    destinationSlug: 'kuala-lumpur',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Kuala Lumpur Malaysia Petronas-Twin-Towers-01.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/1/17/Kuala_Lumpur_Malaysia_Petronas-Twin-Towers-01.jpg',
    pageUrl:
      'https://commons.wikimedia.org/wiki/File:Kuala_Lumpur_Malaysia_Petronas-Twin-Towers-01.jpg',
    author: 'CEphoto, Uwe Aranas',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Cccefalon',
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by CEphoto, Uwe Aranas, CC BY-SA 3.0',
    width: 5234,
    height: 3489,
    altText: 'Petronas Twin Towers seen from Jalan Semarak in Kuala Lumpur.',
    sortOrder: 2,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:phu-quoc:beach-sunset',
    destinationSlug: 'phu-quoc',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:1 Phu Quoc sunset.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/63/1_Phu_Quoc_sunset.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:1_Phu_Quoc_sunset.jpg',
    author: 'Elmschrat',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Elmschrat',
    licenseName: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    attribution: 'Photo by Elmschrat, CC0',
    width: 4080,
    height: 3072,
    altText: 'Sunset over the beach at Phu Quoc.',
    sortOrder: 0,
    isPrimary: true,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:phu-quoc:sao-beach',
    destinationSlug: 'phu-quoc',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Bai-sao-phu-quoc-tuonglamphotos.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/6/6e/Bai-sao-phu-quoc-tuonglamphotos.jpg',
    pageUrl: 'https://commons.wikimedia.org/wiki/File:Bai-sao-phu-quoc-tuonglamphotos.jpg',
    author: 'Trantuonglam',
    authorUrl: null,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Trantuonglam, CC BY-SA 4.0',
    width: 4000,
    height: 2250,
    altText: 'White sand and turquoise water at Sao Beach, Phu Quoc.',
    sortOrder: 1,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
  {
    curationKey: 'destination-visual:phu-quoc:kem-beach-aerial',
    destinationSlug: 'phu-quoc',
    sourceProvider: 'wikimedia-commons',
    sourceRecordId: 'File:Kem Beach aerial view Phu Quoc Island Vietnam.jpg',
    url: 'https://upload.wikimedia.org/wikipedia/commons/3/33/Kem_Beach_aerial_view_Phu_Quoc_Island_Vietnam.jpg',
    pageUrl:
      'https://commons.wikimedia.org/wiki/File:Kem_Beach_aerial_view_Phu_Quoc_Island_Vietnam.jpg',
    author: 'Vivu Vietnam',
    authorUrl: 'https://commons.wikimedia.org/wiki/User:Vivu_Vietnam',
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Vivu Vietnam, CC BY-SA 4.0',
    width: 8056,
    height: 6040,
    altText: 'Aerial view of Kem Beach and its palm-lined shoreline on Phu Quoc Island.',
    sortOrder: 2,
    isPrimary: false,
    verifiedAt: VERIFIED_AT,
  },
] as const satisfies readonly CuratedDestinationVisualAsset[]

export function destinationVisualsFor(
  destinationSlug: SupportedDestinationSlug
): readonly CuratedDestinationVisualAsset[] {
  return CURATED_DESTINATION_VISUALS.filter((asset) => asset.destinationSlug === destinationSlug)
}
