-- ENGINE-PIVOT P1: SiteBlueprint contract + SiteBundle placeholder.
-- Additive only (no data loss): nullable jsonb columns, no backfill needed —
-- existing rows simply have NULL blueprint/bundle until their next plan run.

ALTER TABLE "Site" ADD COLUMN "blueprintJson" JSONB;
ALTER TABLE "Site" ADD COLUMN "bundleJson" JSONB;
ALTER TABLE "SiteVersion" ADD COLUMN "blueprint" JSONB;
