-- Additive metadata for reviewed city-level destination photography.
ALTER TABLE "destination_images"
ADD COLUMN "curationKey" VARCHAR(160),
ADD COLUMN "authorUrl" TEXT,
ADD COLUMN "width" INTEGER,
ADD COLUMN "height" INTEGER,
ADD COLUMN "isVerified" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "verifiedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "destination_images_curationKey_key"
ON "destination_images"("curationKey");

CREATE INDEX "destination_images_cityId_isVerified_sortOrder_idx"
ON "destination_images"("cityId", "isVerified", "sortOrder");
