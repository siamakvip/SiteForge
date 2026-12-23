-- Phase 3 (roadmap): PG table queue for BuildJob.
-- Additive only — production DBs synced with `prisma db push` and CI/dev DBs
-- synced with `prisma migrate deploy` both end up with the same shape.

ALTER TABLE "BuildJob" ADD COLUMN "attempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "BuildJob" ADD COLUMN "maxAttempts" INTEGER NOT NULL DEFAULT 2;
ALTER TABLE "BuildJob" ADD COLUMN "runAfter" TIMESTAMP(3);
ALTER TABLE "BuildJob" ADD COLUMN "lockedAt" TIMESTAMP(3);
ALTER TABLE "BuildJob" ADD COLUMN "lockedBy" TEXT;
ALTER TABLE "BuildJob" ADD COLUMN "heartbeatAt" TIMESTAMP(3);

-- Claim query index: status = QUEUED AND (runAfter IS NULL OR runAfter <= now)
CREATE INDEX "BuildJob_status_runAfter_idx" ON "BuildJob"("status", "runAfter");

-- Jobs that were in flight when the Phase 3 columns appeared: a RUNNING row
-- from the pre-queue era has no lock stamp, so the boot sweep would treat it
-- as an orphan. Mark them QUEUED once so the queue re-runs them (same
-- transparent recovery the sweep provides for crashed workers).
UPDATE "BuildJob" SET "status" = 'QUEUED' WHERE "status" = 'RUNNING';
