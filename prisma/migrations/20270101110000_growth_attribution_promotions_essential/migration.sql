-- AlterTable
ALTER TABLE "GrowthOffer" ADD COLUMN     "essentialReason" TEXT;

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "growthAttributionWindowHours" INTEGER NOT NULL DEFAULT 72;

-- CreateTable
CREATE TABLE "GrowthAttribution" (
    "id" TEXT NOT NULL,
    "customerId" TEXT NOT NULL,
    "servedEventId" TEXT NOT NULL,
    "offerId" TEXT NOT NULL,
    "campaignId" TEXT,
    "placement" TEXT NOT NULL,
    "orderType" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "valueMinor" BIGINT,
    "currency" TEXT,
    "detailReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "attributedAt" TIMESTAMP(3),
    "revertedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthAttribution_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthPromotion" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "nameFa" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "offerId" TEXT,
    "discountType" TEXT NOT NULL,
    "percentBps" INTEGER,
    "amountMinor" BIGINT,
    "currency" TEXT,
    "minOrderSubtotalMinor" BIGINT,
    "appliesTo" TEXT NOT NULL DEFAULT 'all',
    "productSkus" TEXT[],
    "category" TEXT,
    "customerScope" TEXT NOT NULL DEFAULT 'all',
    "customerUserIds" TEXT[],
    "segmentSlug" TEXT,
    "startsAt" TIMESTAMP(3),
    "endsAt" TIMESTAMP(3),
    "maxRedemptions" INTEGER,
    "maxRedemptionsPerCustomer" INTEGER,
    "codeMode" TEXT NOT NULL DEFAULT 'public',
    "code" TEXT,
    "combinable" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthPromotion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GrowthPromotionRedemption" (
    "id" TEXT NOT NULL,
    "promotionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "orderType" TEXT NOT NULL DEFAULT 'finance_order',
    "orderId" TEXT NOT NULL,
    "discountMinor" BIGINT NOT NULL,
    "currency" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'APPLIED',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "GrowthPromotionRedemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "GrowthAttribution_servedEventId_key" ON "GrowthAttribution"("servedEventId");

-- CreateIndex
CREATE INDEX "GrowthAttribution_customerId_status_idx" ON "GrowthAttribution"("customerId", "status");

-- CreateIndex
CREATE INDEX "GrowthAttribution_status_createdAt_idx" ON "GrowthAttribution"("status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthAttribution_orderType_orderId_key" ON "GrowthAttribution"("orderType", "orderId");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthPromotion_slug_key" ON "GrowthPromotion"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthPromotion_code_key" ON "GrowthPromotion"("code");

-- CreateIndex
CREATE INDEX "GrowthPromotion_status_idx" ON "GrowthPromotion"("status");

-- CreateIndex
CREATE INDEX "GrowthPromotionRedemption_userId_promotionId_idx" ON "GrowthPromotionRedemption"("userId", "promotionId");

-- CreateIndex
CREATE INDEX "GrowthPromotionRedemption_promotionId_status_idx" ON "GrowthPromotionRedemption"("promotionId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "GrowthPromotionRedemption_promotionId_orderType_orderId_key" ON "GrowthPromotionRedemption"("promotionId", "orderType", "orderId");

-- CreateIndex
CREATE INDEX "GrowthOffer_essential_idx" ON "GrowthOffer"("essential");

-- AddForeignKey
ALTER TABLE "GrowthAttribution" ADD CONSTRAINT "GrowthAttribution_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "GrowthOffer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthPromotion" ADD CONSTRAINT "GrowthPromotion_offerId_fkey" FOREIGN KEY ("offerId") REFERENCES "GrowthOffer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GrowthPromotionRedemption" ADD CONSTRAINT "GrowthPromotionRedemption_promotionId_fkey" FOREIGN KEY ("promotionId") REFERENCES "GrowthPromotion"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
