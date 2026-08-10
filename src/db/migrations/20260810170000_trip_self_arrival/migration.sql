CREATE TYPE "TripArrivalMode" AS ENUM ('FLIGHT', 'SELF_ARRIVAL');

ALTER TABLE "trip_travel_profiles"
ADD COLUMN "arrivalMode" "TripArrivalMode" NOT NULL DEFAULT 'FLIGHT',
ADD COLUMN "expectedArrivalTime" VARCHAR(5),
ADD COLUMN "expectedDepartureTime" VARCHAR(5);
