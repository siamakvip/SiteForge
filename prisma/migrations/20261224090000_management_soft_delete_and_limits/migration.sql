-- Management essentials (2026-12-24):
-- 1) Soft delete: SiteStatus.DELETED + Site.deletedAt. A deleted site keeps
--    all of its rows (admin-restorable) but is hidden from its owner and no
--    longer counts toward the owner's plan site limit / dashboard stats.
-- 2) Per-user limit overrides on User — nullable columns; NULL = follow the
--    active plan. Admins can grant a specific user more free sites or a
--    bigger monthly AI token (credit) allowance.

ALTER TYPE "SiteStatus" ADD VALUE IF NOT EXISTS 'DELETED';

ALTER TABLE "Site" ADD COLUMN IF NOT EXISTS "deletedAt" TIMESTAMP(3);

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "sitesLimitOverride" INTEGER;
ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "tokenQuotaOverride" INTEGER;
