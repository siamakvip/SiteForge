-- Growth & Offers Engine — audit hardening (additive, safe on live data):
--   1. GrowthEvent.detailReason — ELIGIBLE rows persist their deterministic
--      drop reason (cap_day, ranked_out, …) so the funnel stays analyzable.
--   2. GrowthEvent.createdAt index — admin analytics + retention jobs range
--      scan by time and had no leading-column index to use.

-- AlterTable
ALTER TABLE "GrowthEvent" ADD COLUMN "detailReason" TEXT;

-- CreateIndex
CREATE INDEX "GrowthEvent_createdAt_idx" ON "GrowthEvent"("createdAt");
