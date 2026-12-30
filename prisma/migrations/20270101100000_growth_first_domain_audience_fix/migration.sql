-- Growth 0.18.0 — repair the seeded `register-first-domain` offer in EXISTING
-- databases.
--
-- Background: the 0.17.1 seed shipped this audience:
--   { "segments": ["without-custom-domain"],
--     "rules": { "all": [ { "cond": { "field": "sites.count", "op": "gte", "value": 1 } } ] } }
-- Audience semantics are `rules OR segments`: the `without-custom-domain`
-- segment only checks `sites.customDomainCount`, so a customer who ALREADY
-- owns a managed domain (registered but not attached to a site) still matched
-- the segment and received a "register your FIRST domain" offer.
--
-- The 0.17.2 seed fixed the SHAPE for fresh installs (conjunctive rules only,
-- with an explicit `domains.count = 0` condition), but the seed is
-- create-only — existing databases kept the broken audience.
--
-- This migration repairs EXISTING rows: it rewrites `audienceJson` to the
-- fixed conjunctive shape ONLY where the row still structurally equals the
-- known-broken 0.17.1 shape. Any admin customization (different segments,
-- different rules, extra conditions) does NOT match the guard and is left
-- untouched. Re-running is a no-op (idempotent): after the first pass no row
-- matches the broken shape anymore.
--
-- jsonb `=` compares STRUCTURE (key order / whitespace irrelevant), so
-- equivalent JSON written by any serializer still matches the guard.

UPDATE "GrowthOffer"
SET "audienceJson" = '{"rules":{"all":[{"cond":{"field":"sites.count","op":"gte","value":1}},{"cond":{"field":"sites.customDomainCount","op":"eq","value":0}},{"cond":{"field":"domains.count","op":"eq","value":0}}]}}'::jsonb,
    "updatedAt"    = now()
WHERE "slug" = 'register-first-domain'
  AND "audienceJson" IS NOT NULL
  -- still exactly the known-broken 0.17.1 shape (segment fallback + missing
  -- `domains.count` / `sites.customDomainCount` conditions):
  AND ("audienceJson"::jsonb -> 'segments') = '["without-custom-domain"]'::jsonb
  AND ("audienceJson"::jsonb -> 'rules')    = '{"all":[{"cond":{"field":"sites.count","op":"gte","value":1}}]}'::jsonb;
