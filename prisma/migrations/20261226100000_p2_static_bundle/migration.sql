-- ENGINE-PIVOT P2: per-version SiteBundle snapshot (static engine).
-- Same ledger pattern as the blueprint column: Site.bundleJson mirrors the
-- highest versionNo, restore writes it back from the version row.
ALTER TABLE "SiteVersion" ADD COLUMN "bundle" JSONB;
