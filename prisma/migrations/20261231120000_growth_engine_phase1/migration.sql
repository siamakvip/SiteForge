-- Growth & Offers Engine — phase 1 schema (spec §1–§11, §14).
-- Offers link to REAL products (CatalogProduct / Plan / domain service), all
-- targeting & eligibility rules are stored as validated RuleNode JSON, and the
-- event funnel (served → impression → click → dismissed) is idempotent.

-- CreateEnum
CREATE TYPE "GrowthOfferType" AS ENUM ('UPSELL', 'CROSS_SELL', 'DISCOUNT', 'BUNDLE', 'UPGRADE', 'TRIAL', 'FEATURE_DISCOVERY', 'RETENTION', 'RENEWAL_REMINDER', 'USAGE_UPGRADE');

-- CreateEnum
CREATE TYPE "GrowthOfferStatus" AS ENUM ('DRAFT', 'ACTIVE', 'PAUSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "GrowthConversionGoal" AS ENUM ('PURCHASE_PLAN', 'PURCHASE_DOMAIN', 'PURCHASE_AI_CREDITS', 'WALLET_TOPUP', 'FEATURE_ADOPTION', 'CUSTOM');

-- CreateEnum
CREATE TYPE "GrowthCampaignStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'ACTIVE', 'PAUSED', 'COMPLETED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "GrowthEventType" AS ENUM ('ELIGIBLE', 'SERVED', 'IMPRESSION', 'CLICK', 'DISMISSED', 'CONVERTED');

-- AlterTable — marketing opt-out (essential notices ignore it)
ALTER TABLE "User" ADD COLUMN "marketingOptIn" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "GrowthCampaign" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "GrowthCampaignStatus" NOT NULL DEFAULT 'DRAFT',
    "conversionGoal" "GrowthConversionGoal",
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "frequencyJson" JSONB,
    "discountBudgetMinor" BIGINT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthCampaign_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthOffer" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "type" "GrowthOfferType" NOT NULL,
    "status" "GrowthOfferStatus" NOT NULL DEFAULT 'DRAFT',
    "campaignId" TEXT,
    "titleEn" TEXT NOT NULL,
    "titleFa" TEXT NOT NULL,
    "descEn" TEXT,
    "descFa" TEXT,
    "internalNote" TEXT,
    "icon" TEXT,
    "productKind" TEXT NOT NULL DEFAULT 'none',
    "productSku" TEXT,
    "productRef" TEXT,
    "repurchasable" BOOLEAN NOT NULL DEFAULT false,
    "placements" TEXT[] NOT NULL,
    "audienceJson" JSONB,
    "exclusionJson" JSONB,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "essential" BOOLEAN NOT NULL DEFAULT false,
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "maxImpressions" INTEGER,
    "frequencyJson" JSONB,
    "ctaEn" TEXT,
    "ctaFa" TEXT,
    "ctaHref" TEXT,
    "discountJson" JSONB,
    "conversionGoal" "GrowthConversionGoal",
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthOffer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthSegment" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameFa" TEXT NOT NULL,
    "descriptionEn" TEXT,
    "descriptionFa" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "definitionJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthSegment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthOfferState" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "impressions" INTEGER NOT NULL DEFAULT 0,
    "clicks" INTEGER NOT NULL DEFAULT 0,
    "conversions" INTEGER NOT NULL DEFAULT 0,
    "lastImpressionAt" TIMESTAMP(3),
    "lastClickAt" TIMESTAMP(3),
    "lastDismissAt" TIMESTAMP(3),
    "dismissedUntil" TIMESTAMP(3),

    CONSTRAINT "GrowthOfferState_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthEvent" (
    "id" TEXT NOT NULL,
    "type" "GrowthEventType" NOT NULL,
    "customerId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "campaignId" TEXT,
    "placement" TEXT NOT NULL,
    "sessionId" TEXT,
    "variant" TEXT,
    "servedEventId" TEXT,
    "relatedOrderId" TEXT,
    "conversionValueMinor" BIGINT,
    "currency" TEXT,
    "segments" TEXT[] NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthAudit" (
    "id" TEXT NOT NULL,
    "actorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetType" TEXT NOT NULL,
    "targetId" TEXT NOT NULL,
    "detailJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GrowthAudit_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GrowthCampaign_slug_key" ON "GrowthCampaign"("slug");

-- CreateIndex
CREATE INDEX "GrowthCampaign_status_idx" ON "GrowthCampaign"("status");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthOffer_slug_key" ON "GrowthOffer"("slug");

-- CreateIndex
CREATE INDEX "GrowthOffer_status_startAt_endAt_idx" ON "GrowthOffer"("status", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "GrowthOffer_campaignId_idx" ON "GrowthOffer"("campaignId");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthSegment_slug_key" ON "GrowthSegment"("slug");

-- CreateIndex
CREATE INDEX "GrowthSegment_isSystem_active_idx" ON "GrowthSegment"("isSystem", "active");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthOfferState_customerId_offerId_key" ON "GrowthOfferState"("customerId", "offerId");

-- CreateIndex
CREATE INDEX "GrowthOfferState_offerId_idx" ON "GrowthOfferState"("offerId");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthEvent_servedEventId_type_key" ON "GrowthEvent"("servedEventId", "type");

-- CreateIndex
CREATE INDEX "GrowthEvent_offerId_type_createdAt_idx" ON "GrowthEvent"("offerId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "GrowthEvent_customerId_type_createdAt_idx" ON "GrowthEvent"("customerId", "type", "createdAt");

-- CreateIndex
CREATE INDEX "GrowthEvent_campaignId_type_idx" ON "GrowthEvent"("campaignId", "type");

-- CreateIndex
CREATE INDEX "GrowthEvent_placement_type_createdAt_idx" ON "GrowthEvent"("placement", "type", "createdAt");

-- CreateIndex
CREATE INDEX "GrowthAudit_targetType_targetId_idx" ON "GrowthAudit"("targetType", "targetId");

-- CreateIndex
CREATE INDEX "GrowthAudit_actorId_createdAt_idx" ON "GrowthAudit"("actorId", "createdAt");

-- AddForeignKey
ALTER TABLE "GrowthOffer" ADD CONSTRAINT "GrowthOffer_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "GrowthCampaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthOfferState" ADD CONSTRAINT "GrowthOfferState_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "GrowthOffer"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthEvent" ADD CONSTRAINT "GrowthEvent_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "GrowthOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
