-- CreateEnum
CREATE TYPE "MediaAssetKind" AS ENUM ('GENERATED', 'UPLOADED');

-- CreateEnum
CREATE TYPE "MediaAssetStatus" AS ENUM ('READY', 'FAILED');

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "imageProvider" TEXT NOT NULL DEFAULT 'local',
ADD COLUMN     "maxImagesPerBuild" INTEGER NOT NULL DEFAULT 24;

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "kind" "MediaAssetKind" NOT NULL,
    "status" "MediaAssetStatus" NOT NULL,
    "slotType" TEXT NOT NULL,
    "pageSlug" TEXT NOT NULL,
    "sectionId" TEXT,
    "slotKey" TEXT NOT NULL,
    "contentHash" TEXT NOT NULL,
    "alt" TEXT NOT NULL,
    "prompt" TEXT,
    "error" TEXT,
    "provider" TEXT NOT NULL DEFAULT 'local-svg',
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "storedPath" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "MediaAsset_siteId_status_idx" ON "MediaAsset"("siteId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_siteId_slotKey_key" ON "MediaAsset"("siteId", "slotKey");

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;
