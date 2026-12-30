-- CreateEnum
CREATE TYPE "ManagedDomainStatus" AS ENUM ('PENDING_REGISTRATION', 'REGISTERING', 'ACTIVE', 'REGISTRATION_FAILED', 'RENEWAL_PENDING', 'EXPIRING', 'EXPIRED', 'TRANSFER_PENDING', 'SUSPENDED', 'REDEMPTION', 'CANCELLED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "DomainOrderAction" AS ENUM ('REGISTER', 'RENEW', 'TRANSFER_IN');

-- CreateEnum
CREATE TYPE "DomainOrderStatus" AS ENUM ('PENDING_PAYMENT', 'PAID', 'QUEUED', 'SUBMITTED', 'PENDING_UNKNOWN', 'COMPLETED', 'FAILED', 'REFUND_PENDING', 'REFUNDED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "DomainJobType" AS ENUM ('REGISTER', 'RENEW', 'SYNC', 'NAMESERVERS');

-- AlterTable
ALTER TABLE "Setting" ADD COLUMN     "domainAutoRenewDefault" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "domainMarkupPct" INTEGER NOT NULL DEFAULT 15,
ADD COLUMN     "domainProvider" TEXT,
ADD COLUMN     "domainRenewalWarningDays" INTEGER NOT NULL DEFAULT 30,
ADD COLUMN     "domainSearchTtlSeconds" INTEGER NOT NULL DEFAULT 3600,
ADD COLUMN     "domainSweepAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "SiteDomain" ADD COLUMN     "domainId" TEXT;

-- CreateTable
CREATE TABLE "ManagedDomain" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "unicodeName" TEXT,
    "tld" TEXT NOT NULL,
    "status" "ManagedDomainStatus" NOT NULL DEFAULT 'PENDING_REGISTRATION',
    "provider" TEXT NOT NULL,
    "providerOrderId" TEXT,
    "registeredAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "periodYears" INTEGER NOT NULL DEFAULT 1,
    "autoRenew" BOOLEAN NOT NULL DEFAULT true,
    "nameserversJson" JSONB,
    "dnsStatus" TEXT,
    "contactJson" JSONB,
    "purchasePriceUsdCents" INTEGER,
    "salePriceUsdCents" INTEGER,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "lastSyncAt" TIMESTAMP(3),
    "lastOpAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ManagedDomain_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DomainOrder" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "domainId" TEXT,
    "action" "DomainOrderAction" NOT NULL,
    "status" "DomainOrderStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "name" TEXT NOT NULL,
    "unicodeName" TEXT,
    "periodYears" INTEGER NOT NULL DEFAULT 1,
    "purchasePriceUsdCents" INTEGER NOT NULL,
    "salePriceUsdCents" INTEGER NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "gatewayAmount" INTEGER,
    "provider" TEXT NOT NULL,
    "providerOrderId" TEXT,
    "providerRef" TEXT,
    "receiptRef" TEXT,
    "providerLogJson" JSONB,
    "errorCode" TEXT,
    "errorMessage" TEXT,
    "paidAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DomainOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DomainEvent" (
    "id" TEXT NOT NULL,
    "domainId" TEXT,
    "orderId" TEXT,
    "actorId" TEXT,
    "actorRole" TEXT,
    "type" TEXT NOT NULL,
    "detailJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DomainEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DomainJob" (
    "id" TEXT NOT NULL,
    "type" "DomainJobType" NOT NULL,
    "status" "JobStatus" NOT NULL DEFAULT 'QUEUED',
    "orderId" TEXT,
    "domainId" TEXT,
    "payloadJson" JSONB,
    "resultJson" JSONB,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "maxAttempts" INTEGER NOT NULL DEFAULT 3,
    "runAfter" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "lockedBy" TEXT,
    "heartbeatAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DomainJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TldPolicy" (
    "tld" TEXT NOT NULL,
    "supported" BOOLEAN NOT NULL DEFAULT true,
    "provider" TEXT,
    "minYears" INTEGER NOT NULL DEFAULT 1,
    "maxYears" INTEGER NOT NULL DEFAULT 10,
    "featuresJson" JSONB,
    "markupOverridePct" INTEGER,
    "notes" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TldPolicy_pkey" PRIMARY KEY ("tld")
);

-- CreateTable
CREATE TABLE "DomainSearchCache" (
    "cacheKey" TEXT NOT NULL,
    "resultJson" JSONB NOT NULL,
    "provider" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DomainSearchCache_pkey" PRIMARY KEY ("cacheKey")
);

-- CreateIndex
CREATE UNIQUE INDEX "ManagedDomain_name_key" ON "ManagedDomain"("name");

-- CreateIndex
CREATE INDEX "ManagedDomain_ownerId_idx" ON "ManagedDomain"("ownerId");

-- CreateIndex
CREATE INDEX "ManagedDomain_status_idx" ON "ManagedDomain"("status");

-- CreateIndex
CREATE INDEX "ManagedDomain_expiresAt_idx" ON "ManagedDomain"("expiresAt");

-- CreateIndex
CREATE INDEX "DomainOrder_ownerId_idx" ON "DomainOrder"("ownerId");

-- CreateIndex
CREATE INDEX "DomainOrder_status_idx" ON "DomainOrder"("status");

-- CreateIndex
CREATE INDEX "DomainOrder_name_idx" ON "DomainOrder"("name");

-- CreateIndex
CREATE INDEX "DomainOrder_providerRef_idx" ON "DomainOrder"("providerRef");

-- CreateIndex
CREATE INDEX "DomainEvent_domainId_createdAt_idx" ON "DomainEvent"("domainId", "createdAt");

-- CreateIndex
CREATE INDEX "DomainEvent_orderId_createdAt_idx" ON "DomainEvent"("orderId", "createdAt");

-- CreateIndex
CREATE INDEX "DomainJob_status_runAfter_idx" ON "DomainJob"("status", "runAfter");

-- CreateIndex
CREATE INDEX "DomainJob_orderId_idx" ON "DomainJob"("orderId");

-- CreateIndex
CREATE INDEX "DomainJob_domainId_idx" ON "DomainJob"("domainId");

-- CreateIndex
CREATE INDEX "SiteDomain_domainId_idx" ON "SiteDomain"("domainId");

-- AddForeignKey
ALTER TABLE "SiteDomain" ADD CONSTRAINT "SiteDomain_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "ManagedDomain"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ManagedDomain" ADD CONSTRAINT "ManagedDomain_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DomainOrder" ADD CONSTRAINT "DomainOrder_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DomainOrder" ADD CONSTRAINT "DomainOrder_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "ManagedDomain"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DomainEvent" ADD CONSTRAINT "DomainEvent_domainId_fkey" FOREIGN KEY ("domainId") REFERENCES "ManagedDomain"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DomainEvent" ADD CONSTRAINT "DomainEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "DomainOrder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
