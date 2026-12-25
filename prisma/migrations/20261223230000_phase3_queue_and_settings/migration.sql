-- Phase 3 (roadmap): settings-level AI timeout policy + queue metrics fields
-- are handled in 20261223220000_phase3_job_queue. This migration adds the
-- runtime-configurable per-call timeout for the OpenAI-compatible API.

ALTER TABLE "Setting" ADD COLUMN "aiTimeoutMs" INTEGER NOT NULL DEFAULT 120000;
