import { KUALA_LUMPUR_EXPANSION_DESTINATIONS } from '@/services/destinations/curated/kualaLumpurExpansionData'

export interface CuratedKualaLumpurAttractionVisualAsset {
  curationKey: string
  attractionSourceRecordId: string
  sourceProvider: 'wikimedia-commons'
  sourceRecordId: string
  url: string
  pageUrl: string
  author: string
  authorUrl: string | null
  licenseName: 'CC0' | 'CC BY 4.0' | 'CC BY-SA 3.0' | 'CC BY-SA 4.0'
  licenseUrl: string
  attribution: string
  width: number
  height: number
  altText: string
  sortOrder: 0
  isPrimary: true
  verifiedAt: string
}

export interface KualaLumpurAttractionVisualGap {
  attractionSourceRecordId: string
  attractionName: string
  reason: string
}

const VERIFIED_AT = '2026-08-12T00:00:00.000Z'
const COMMONS = 'https://commons.wikimedia.org/wiki/'
const UPLOAD = 'https://upload.wikimedia.org/wikipedia/commons/'

function visual(input: Omit<CuratedKualaLumpurAttractionVisualAsset, 'curationKey' | 'sourceProvider' | 'sortOrder' | 'isPrimary' | 'verifiedAt'>) {
  const key = input.attractionSourceRecordId.replace('curated:', '')
  return {
    ...input,
    curationKey: `attraction-visual:${key}:${input.sourceRecordId
      .replace(/^File:/, '')
      .replace(/[^a-z0-9]+/gi, '-')
      .replace(/^-|-$/g, '')
      .toLowerCase()}`,
    sourceProvider: 'wikimedia-commons' as const,
    sortOrder: 0 as const,
    isPrimary: true as const,
    verifiedAt: VERIFIED_AT,
  }
}

/**
 * Exact, reviewed attraction visuals for the 2026 Kuala Lumpur expansion.
 * These are intentionally separate from destination-level visuals: each asset
 * is resolved through the attraction's immutable curated source record ID.
 */
export const CURATED_KUALA_LUMPUR_ATTRACTION_VISUALS = [
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:dewan-filharmonik-petronas',
    sourceRecordId: 'File:Petronas Philharmonic Hall in February 2020.jpg',
    url: `${UPLOAD}3/3d/Petronas_Philharmonic_Hall_in_February_2020.jpg`,
    pageUrl: `${COMMONS}File:Petronas_Philharmonic_Hall_in_February_2020.jpg`,
    author: 'Renek78',
    authorUrl: `${COMMONS}User:Renek78`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Renek78, CC BY-SA 4.0',
    width: 4000,
    height: 2250,
    altText: 'Exterior of Petronas Philharmonic Hall in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:saloma-link',
    sourceRecordId: 'File:Saloma Link Bridge 04.jpg',
    url: `${UPLOAD}4/41/Saloma_Link_Bridge_04.jpg`,
    pageUrl: `${COMMONS}File:Saloma_Link_Bridge_04.jpg`,
    author: 'Renek78',
    authorUrl: `${COMMONS}User:Renek78`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Renek78, CC BY-SA 4.0',
    width: 4000,
    height: 2250,
    altText: 'Saloma Link pedestrian bridge in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:masjid-jamek-sultan-abdul-samad',
    sourceRecordId: 'File:Kuala Lumpur Malaysia Masjid-Jamek-03.jpg',
    url: `${UPLOAD}1/1f/Kuala_Lumpur_Malaysia_Masjid-Jamek-03.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Malaysia_Masjid-Jamek-03.jpg`,
    author: 'CEphoto, Uwe Aranas',
    authorUrl: `${COMMONS}User:Cccefalon`,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by CEphoto, Uwe Aranas, CC BY-SA 3.0',
    width: 5760,
    height: 3387,
    altText: 'Masjid Jamek Sultan Abdul Samad in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:sri-mahamariamman-temple',
    sourceRecordId: 'File:Gopuram - Sri Maha Mariamman Koyil KL - 2022-05.jpg',
    url: `${UPLOAD}2/23/Gopuram_-_Sri_Maha_Mariamman_Koyil_KL_-_2022-05.jpg`,
    pageUrl: `${COMMONS}File:Gopuram_-_Sri_Maha_Mariamman_Koyil_KL_-_2022-05.jpg`,
    author: 'Chainwit.',
    authorUrl: `${COMMONS}User:Chainwit.`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Chainwit., CC BY-SA 4.0',
    width: 2173,
    height: 3863,
    altText: 'Gopuram at Sri Mahamariamman Temple in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:sin-sze-si-ya-temple',
    sourceRecordId: 'File:Sin Sze Si Ya Temple KL (2022-05) - img 01.jpg',
    url: `${UPLOAD}5/5c/Sin_Sze_Si_Ya_Temple_KL_%282022-05%29_-_img_01.jpg`,
    pageUrl: `${COMMONS}File:Sin_Sze_Si_Ya_Temple_KL_%282022-05%29_-_img_01.jpg`,
    author: 'Chainwit.',
    authorUrl: `${COMMONS}User:Chainwit.`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Chainwit., CC BY-SA 4.0',
    width: 4032,
    height: 3024,
    altText: 'Sin Sze Si Ya Temple in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:national-textile-museum',
    sourceRecordId: 'File:Kuala Lumpur. National Textile Museum. 2019-12-08 18-00-41.jpg',
    url: `${UPLOAD}d/d9/Kuala_Lumpur._National_Textile_Museum._2019-12-08_18-00-41.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur._National_Textile_Museum._2019-12-08_18-00-41.jpg`,
    author: 'Shesmax',
    authorUrl: null,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Shesmax, CC BY-SA 4.0',
    width: 5760,
    height: 3840,
    altText: 'Exterior of the National Textile Museum in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:kuala-lumpur-city-gallery',
    sourceRecordId: 'File:Galeri Kuala Lumpur (220512).jpg',
    url: `${UPLOAD}2/29/Galeri_Kuala_Lumpur_%28220512%29.jpg`,
    pageUrl: `${COMMONS}File:Galeri_Kuala_Lumpur_%28220512%29.jpg`,
    author: '*angys*',
    authorUrl: `${COMMONS}User:*angys*`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by *angys*, CC BY-SA 4.0',
    width: 8000,
    height: 6000,
    altText: 'Kuala Lumpur City Gallery at Merdeka Square.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:kuala-lumpur-bird-park',
    sourceRecordId: 'File:Kuala Lumpur Bird Park, Hornbill.jpg',
    url: `${UPLOAD}3/3c/Kuala_Lumpur_Bird_Park%2C_Hornbill.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Bird_Park%2C_Hornbill.jpg`,
    author: 'Vyacheslav Argenberg',
    authorUrl: `${COMMONS}User:Argenberg`,
    licenseName: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
    attribution: 'Photo by Vyacheslav Argenberg, CC BY 4.0',
    width: 3984,
    height: 2656,
    altText: 'Hornbill at Kuala Lumpur Bird Park.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:national-monument',
    sourceRecordId: 'File:Kuala Lumpur Malaysia Tugu-Negara-Malaysia-01.jpg',
    url: `${UPLOAD}f/f5/Kuala_Lumpur_Malaysia_Tugu-Negara-Malaysia-01.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Malaysia_Tugu-Negara-Malaysia-01.jpg`,
    author: 'CEphoto, Uwe Aranas',
    authorUrl: `${COMMONS}User:Cccefalon`,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by CEphoto, Uwe Aranas, CC BY-SA 3.0',
    width: 5475,
    height: 3650,
    altText: 'National Monument, also called Tugu Negara, in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:bank-negara-malaysia-museum-and-art-gallery',
    sourceRecordId: 'File:Bank Negara Malaysia Museum and Art Gallery.jpg',
    url: `${UPLOAD}0/0f/Bank_Negara_Malaysia_Museum_and_Art_Gallery.jpg`,
    pageUrl: `${COMMONS}File:Bank_Negara_Malaysia_Museum_and_Art_Gallery.jpg`,
    author: 'Vano111ru',
    authorUrl: null,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Vano111ru, CC BY-SA 4.0',
    width: 2811,
    height: 2626,
    altText: 'Bank Negara Malaysia Museum and Art Gallery.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:istana-budaya',
    sourceRecordId: 'File:Kuala-Lumpur Malaysia Istana-Budaya-01.jpg',
    url: `${UPLOAD}f/f9/Kuala-Lumpur_Malaysia_Istana-Budaya-01.jpg`,
    pageUrl: `${COMMONS}File:Kuala-Lumpur_Malaysia_Istana-Budaya-01.jpg`,
    author: 'CEphoto, Uwe Aranas',
    authorUrl: `${COMMONS}User:Cccefalon`,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by CEphoto, Uwe Aranas, CC BY-SA 3.0',
    width: 5371,
    height: 3581,
    altText: 'Istana Budaya, Malaysia’s national theatre in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:klpac',
    sourceRecordId: 'File:Kuala Lumpur Performing Arts Centre (230421) 01.jpg',
    url: `${UPLOAD}9/9f/Kuala_Lumpur_Performing_Arts_Centre_%28230421%29_01.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Performing_Arts_Centre_%28230421%29_01.jpg`,
    author: '*angys*',
    authorUrl: `${COMMONS}User:*angys*`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by *angys*, CC BY-SA 4.0',
    width: 12000,
    height: 9000,
    altText: 'Kuala Lumpur Performing Arts Centre in Sentul.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:royal-selangor-visitor-centre',
    sourceRecordId: 'File:Royal Selangor Visitor Centre entrance.JPG',
    url: `${UPLOAD}c/c4/Royal_Selangor_Visitor_Centre_entrance.JPG`,
    pageUrl: `${COMMONS}File:Royal_Selangor_Visitor_Centre_entrance.JPG`,
    author: 'Khairul hazim',
    authorUrl: `${COMMONS}User:Khairul_hazim`,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by Khairul hazim, CC BY-SA 3.0',
    width: 3648,
    height: 2736,
    altText: 'Entrance to the Royal Selangor Visitor Centre in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:berjaya-times-square-theme-park',
    sourceRecordId: 'File:Rollercoaster in Berjaya Times Square, Kuala Lumpur.jpg',
    url: `${UPLOAD}f/f6/Rollercoaster_in_Berjaya_Times_Square%2C_Kuala_Lumpur.jpg`,
    pageUrl: `${COMMONS}File:Rollercoaster_in_Berjaya_Times_Square%2C_Kuala_Lumpur.jpg`,
    author: 'Renek78',
    authorUrl: `${COMMONS}User:Renek78`,
    licenseName: 'CC0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    attribution: 'Photo by Renek78, CC0',
    width: 4000,
    height: 2252,
    altText: 'Indoor roller coaster at Berjaya Times Square Theme Park in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:minnature-malaysia',
    sourceRecordId: 'File:Close up of MinNature Exhibits.jpg',
    url: `${UPLOAD}e/e2/Close_up_of_MinNature_Exhibits.jpg`,
    pageUrl: `${COMMONS}File:Close_up_of_MinNature_Exhibits.jpg`,
    author: 'Wan Cheng Huat',
    authorUrl: null,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Wan Cheng Huat, CC BY-SA 4.0',
    width: 5616,
    height: 3744,
    altText: 'Detailed miniature exhibit at MinNature Malaysia.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:pavilion-kuala-lumpur',
    sourceRecordId: 'File:Pavilion KL outview 2 (211030).jpg',
    url: `${UPLOAD}9/95/Pavilion_KL_outview_2_%28211030%29.jpg`,
    pageUrl: `${COMMONS}File:Pavilion_KL_outview_2_%28211030%29.jpg`,
    author: '*angys*',
    authorUrl: `${COMMONS}User:*angys*`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by *angys*, CC BY-SA 4.0',
    width: 8000,
    height: 6000,
    altText: 'Exterior view of Pavilion Kuala Lumpur in Bukit Bintang.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:lalaport-bbcc',
    sourceRecordId: 'File:LaLaport BUKIT BINTANG CITY CENTRE in 2022-11 4.jpg',
    url: `${UPLOAD}8/81/LaLaport_BUKIT_BINTANG_CITY_CENTRE_in_2022-11_4.jpg`,
    pageUrl: `${COMMONS}File:LaLaport_BUKIT_BINTANG_CITY_CENTRE_in_2022-11_4.jpg`,
    author: 'Renek78',
    authorUrl: `${COMMONS}User:Renek78`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Renek78, CC BY-SA 4.0',
    width: 4000,
    height: 2250,
    altText: 'LaLaport Bukit Bintang City Centre in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:mid-valley-megamall',
    sourceRecordId: 'File:Mid Valley Megamall 2020 1.jpg',
    url: `${UPLOAD}a/ac/Mid_Valley_Megamall_2020_1.jpg`,
    pageUrl: `${COMMONS}File:Mid_Valley_Megamall_2020_1.jpg`,
    author: 'Brownc',
    authorUrl: null,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Brownc, CC BY-SA 4.0',
    width: 4032,
    height: 3024,
    altText: 'Mid Valley Megamall in Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:taman-tugu',
    sourceRecordId: 'File:Nursery Trail Taman Tugu.jpg',
    url: `${UPLOAD}f/f8/Nursery_Trail_Taman_Tugu.jpg`,
    pageUrl: `${COMMONS}File:Nursery_Trail_Taman_Tugu.jpg`,
    author: 'Stress 043',
    authorUrl: `${COMMONS}User:Stress_043`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Stress 043, CC BY-SA 4.0',
    width: 6016,
    height: 4000,
    altText: 'Nursery Trail in Taman Tugu, Kuala Lumpur.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:forest-research-institute-malaysia',
    sourceRecordId: 'File:FRIM 02.jpg',
    url: `${UPLOAD}7/7c/FRIM_02.jpg`,
    pageUrl: `${COMMONS}File:FRIM_02.jpg`,
    author: 'Target360YT',
    authorUrl: `${COMMONS}User:Target360YT`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by Target360YT, CC BY-SA 4.0',
    width: 3888,
    height: 2592,
    altText: 'Forest and stream at the Forest Research Institute Malaysia in Kepong.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:sunway-lagoon',
    sourceRecordId: 'File:Sunway Lagoon (220711).jpg',
    url: `${UPLOAD}9/9e/Sunway_Lagoon_%28220711%29.jpg`,
    pageUrl: `${COMMONS}File:Sunway_Lagoon_%28220711%29.jpg`,
    author: '*angys*',
    authorUrl: `${COMMONS}User:*angys*`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by *angys*, CC BY-SA 4.0',
    width: 12000,
    height: 9000,
    altText: 'Sunway Lagoon theme park in Bandar Sunway.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:kuala-lumpur-craft-complex',
    sourceRecordId: 'File:Kuala Lumpur Craft Complex (230420) 02.jpg',
    url: `${UPLOAD}9/9e/Kuala_Lumpur_Craft_Complex_%28230420%29_02.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Craft_Complex_%28230420%29_02.jpg`,
    author: '*angys*',
    authorUrl: `${COMMONS}User:*angys*`,
    licenseName: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    attribution: 'Photo by *angys*, CC BY-SA 4.0',
    width: 12000,
    height: 9000,
    altText: 'Kuala Lumpur Craft Complex in Jalan Conlay.',
  }),
  visual({
    attractionSourceRecordId: 'curated:kuala-lumpur:federal-territory-mosque',
    sourceRecordId: 'File:Kuala Lumpur Malaysia Federal-Territory-Mosque-01.jpg',
    url: `${UPLOAD}8/87/Kuala_Lumpur_Malaysia_Federal-Territory-Mosque-01.jpg`,
    pageUrl: `${COMMONS}File:Kuala_Lumpur_Malaysia_Federal-Territory-Mosque-01.jpg`,
    author: 'CEphoto, Uwe Aranas',
    authorUrl: `${COMMONS}User:Cccefalon`,
    licenseName: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    attribution: 'Photo by CEphoto, Uwe Aranas, CC BY-SA 3.0',
    width: 4877,
    height: 3484,
    altText: 'Federal Territory Mosque in Kuala Lumpur.',
  }),
] as const satisfies readonly CuratedKualaLumpurAttractionVisualAsset[]

export const KUALA_LUMPUR_ATTRACTION_VISUAL_GAPS = [
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:petrosains',
    attractionName: 'Petrosains, The Discovery Centre',
    reason: 'Only undersized, text-heavy, or non-compliant Commons candidates were found.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:rexkl',
    attractionName: 'REXKL',
    reason: 'No exact, venue-identifying Commons photo meeting the review standard was found.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:national-art-gallery-malaysia',
    attractionName: 'National Art Gallery Malaysia',
    reason: 'The exact Commons exterior found was below the reviewed visual minimum dimensions.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:pusat-sains-negara',
    attractionName: 'National Science Centre',
    reason: 'The exact Commons photo uses a licence outside the established reviewed licence allowlist.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:museum-of-illusions-kuala-lumpur',
    attractionName: 'Museum of Illusions Kuala Lumpur',
    reason: 'The available exact Commons photo carries a de minimis copyright warning.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:the-exchange-trx',
    attractionName: 'The Exchange TRX',
    reason: 'Available Commons candidates focus on an individual tenant rather than the attraction itself.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:gmbb',
    attractionName: 'GMBB',
    reason: 'Available Commons candidates depict an approach rather than a confidently identifying venue view.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:publika-shopping-gallery',
    attractionName: 'Publika Shopping Gallery',
    reason: 'Available exact Commons photos prominently depict identifiable people during a queue.',
  },
  {
    attractionSourceRecordId: 'curated:kuala-lumpur:titiwangsa-lake-gardens',
    attractionName: 'Titiwangsa Lake Gardens',
    reason: 'The suitable exact Commons panorama did not meet the reviewed visual minimum dimensions.',
  },
] as const satisfies readonly KualaLumpurAttractionVisualGap[]

export const KUALA_LUMPUR_EXPANSION_ATTRACTION_SOURCE_IDS = KUALA_LUMPUR_EXPANSION_DESTINATIONS.map(
  ({ curatedId }) => curatedId
)
