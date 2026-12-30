-- Domain Production Readiness Audit — hardening migration.
-- 1) Auto-renew defaults flip to FALSE: registrar-side auto-renew bills the
--    PLATFORM's own payment method; no customer financing mechanism exists
--    yet (wallet auto-charge is a later finance phase). Enabling it is also
--    refused in code (DOMAIN_AUTORENEW_NO_FINANCING).
ALTER TABLE "Setting" ALTER COLUMN "domainAutoRenewDefault" SET DEFAULT false;
ALTER TABLE "ManagedDomain" ALTER COLUMN "autoRenew" SET DEFAULT false;
-- 2) Align already-stored settings with the safe default (idempotent).
UPDATE "Setting" SET "domainAutoRenewDefault" = false WHERE "domainAutoRenewDefault" = true;
