import { prisma } from '@/db/client'
import { deriveTripReadiness, type TripReadinessInput } from '@/services/home/tripReadiness'

interface HomeTripRecord extends TripReadinessInput {
  title: string
  createdAt: Date
  updatedAt: Date
  preferenceSet: (TripReadinessInput['preferenceSet'] & { groupSize: number | null }) | null
}

export interface HomeTripSummary {
  id: string
  title: string
  destination: string | null
  durationDays: number | null
  groupSize: number | null
  status: string
  updatedAt: string
  readiness: ReturnType<typeof deriveTripReadiness>
}

export interface HomeData {
  activeTrip: HomeTripSummary | null
  recentTrips: HomeTripSummary[]
}

interface HomeServiceDependencies {
  getTrips?: (userId: string) => Promise<HomeTripRecord[]>
}

export class HomeService {
  private readonly getTrips: NonNullable<HomeServiceDependencies['getTrips']>

  constructor(dependencies: HomeServiceDependencies = {}) {
    this.getTrips =
      dependencies.getTrips ??
      ((userId) =>
        prisma.trip.findMany({
          where: { userId },
          include: { preferenceSet: true, travelProfile: true },
          orderBy: { updatedAt: 'desc' },
          take: 12,
        }))
  }

  async getForUser(userId: string): Promise<HomeData> {
    const trips = await this.getTrips(userId)
    const summaries = trips.map<HomeTripSummary>((trip) => ({
      id: trip.id,
      title: trip.title,
      destination: trip.preferenceSet?.destination ?? null,
      durationDays: trip.preferenceSet?.durationDays ?? null,
      groupSize: trip.preferenceSet?.groupSize ?? null,
      status: trip.status,
      updatedAt: trip.updatedAt.toISOString(),
      readiness: deriveTripReadiness(trip),
    }))
    return {
      activeTrip:
        summaries.find((trip) => trip.readiness.stage !== 'ready') ?? summaries[0] ?? null,
      recentTrips: summaries.slice(0, 6),
    }
  }
}
