-- ENGINE-PIVOT P4: VERIFY gate — per-version headless-render report and
-- status (PASSED | FAILED | SKIPPED). NULL = never verified (pre-P4 rows /
-- legacy spec versions). The publish gate refuses a bundle version whose
-- verifyStatus is FAILED.
ALTER TABLE "SiteVersion" ADD COLUMN "verifyJson" JSONB;
ALTER TABLE "SiteVersion" ADD COLUMN "verifyStatus" TEXT;
