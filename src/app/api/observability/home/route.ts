import { NextResponse } from 'next/server'
import { z } from 'zod'

import { requireApiUser } from '@/app/api/authRouteUtils'
import { RequestTiming } from '@/lib/observability/requestTiming'
import { SUPPORTED_DESTINATIONS } from '@/services/destinations/supportedDestinations'

const destinationSlugs = SUPPORTED_DESTINATIONS.map((destination) => destination.slug) as [
  'kuala-lumpur',
  'bangkok',
  'phu-quoc',
]
const homeMetricSchema = z.object({
  operation: z.enum(['destination_search', 'destination_select', 'map_select', 'resume_trip']),
  destinationSlug: z.enum(destinationSlugs).optional(),
})

export async function POST(request: Request) {
  const auth = await requireApiUser()
  if (!auth.user) return auth.response
  const parsed = homeMetricSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid observability event.' }, { status: 400 })
  }

  const timing = new RequestTiming(`home_${parsed.data.operation}`)
  timing.setResultCount(parsed.data.destinationSlug ? 1 : 0)
  timing.finish({ statusCode: 202 })
  return new NextResponse(null, { status: 202 })
}
