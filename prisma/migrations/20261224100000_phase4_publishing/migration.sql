-- Phase 4 (roadmap): real publishing, custom domains, payments, per-site
-- analytics, abuse reports + the Phase 5 contact-form slice.

-- Site publishing surface
ALTER TABLE "Site" ADD COLUMN "publishedAt" TIMESTAMP(3);
ALTER TABLE "Site" ADD COLUMN "publicSlug" TEXT;
CREATE UNIQUE INDEX "Site_publicSlug_key" ON "Site"("publicSlug");

-- Real payments (Zarinpal): gateway correlation refs
ALTER TABLE "Payment" ADD COLUMN "providerRef" TEXT;
ALTER TABLE "Payment" ADD COLUMN "receiptRef" TEXT;
CREATE INDEX "Payment_providerRef_idx" ON "Payment"("providerRef");

-- Billing provider settings
ALTER TABLE "Setting" ADD COLUMN "paymentProvider" TEXT NOT NULL DEFAULT 'mock';
ALTER TABLE "Setting" ADD COLUMN "zarinpalMerchantId" TEXT;
ALTER TABLE "Setting" ADD COLUMN "zarinpalSandbox" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Setting" ADD COLUMN "rialPerUsd" INTEGER;

CREATE TYPE "DomainStatus" AS ENUM ('PENDING', 'VERIFIED', 'FAILED');

-- Custom domains connected by owners (DNS TXT verification)
CREATE TABLE "SiteDomain" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "status" "DomainStatus" NOT NULL DEFAULT 'PENDING',
    "verificationToken" TEXT NOT NULL,
    "verifiedAt" TIMESTAMP(3),
    "lastCheckedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SiteDomain_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "SiteDomain_domain_key" ON "SiteDomain"("domain");
CREATE INDEX "SiteDomain_siteId_idx" ON "SiteDomain"("siteId");
ALTER TABLE "SiteDomain" ADD CONSTRAINT "SiteDomain_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Per-site visitor analytics (public views only)
CREATE TABLE "PageView" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "path" TEXT NOT NULL,
    "referrer" TEXT,
    "host" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PageView_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PageView_siteId_createdAt_idx" ON "PageView"("siteId", "createdAt");
ALTER TABLE "PageView" ADD CONSTRAINT "PageView_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Phase 5 slice: contact-form submissions from published sites
CREATE TABLE "FormSubmission" (
    "id" TEXT NOT NULL,
    "siteId" TEXT NOT NULL,
    "pageSlug" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "read" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FormSubmission_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FormSubmission_siteId_createdAt_idx" ON "FormSubmission"("siteId", "createdAt");
ALTER TABLE "FormSubmission" ADD CONSTRAINT "FormSubmission_siteId_fkey" FOREIGN KEY ("siteId") REFERENCES "Site"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Abuse reports for the public hosting surface
CREATE TABLE "AbuseReport" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "email" TEXT,
    "details" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "action" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AbuseReport_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AbuseReport_status_createdAt_idx" ON "AbuseReport"("status", "createdAt");
