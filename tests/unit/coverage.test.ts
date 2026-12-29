// Unit tests for the page-coverage validator (roadmap Phase 1, S1 / audit
// problem 7): every intake page must exist in the output spec with its own
// route, nav entry and SEO meta — missing pages are repaired deterministically.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateAndRepairCoverage } from "../../src/modules/builder/coverage";
import { generateSiteSpec, type Intake } from "../../src/modules/ai-gateway/mock/generate-site-spec";
import { sanitizeSpec } from "../../src/modules/ai-gateway/spec";

function intake(over: Partial<Intake> = {}): Intake {
  return {
    siteName: "Test Site",
    businessType: "cafe",
    description: "Coffee first",
    audience: "Locals",
    pages: ["home", "about", "contact"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
    ...over,
  };
}

describe("validateAndRepairCoverage", () => {
  it("passes a complete plan through untouched (no repairs)", () => {
    const i = intake();
    const spec = generateSiteSpec(i);
    const r = validateAndRepairCoverage(i, spec);
    assert.deepEqual(r.repaired, []);
    assert.equal(r.spec.pages.length, spec.pages.length);
  });

  it("repairs a page the planner dropped, with route + nav + SEO", () => {
    const i = intake({ pages: ["home", "about", "contact"] });
    const spec = generateSiteSpec(i);
    // Simulate an incomplete plan: about page vanished.
    const broken = JSON.parse(JSON.stringify(spec)) as typeof spec;
    broken.pages = broken.pages.filter((p) => p.slug !== "about");
    broken.nav = broken.nav.filter((n) => n.pageSlug !== "about");

    const r = validateAndRepairCoverage(i, broken);
    assert.deepEqual(r.repaired, ["about"]);
    const page = r.spec.pages.find((p) => p.slug === "about");
    assert.ok(page, "about page restored");
    assert.ok(page.sections.length >= 2, "restored page is not a shell");
    assert.ok(r.spec.nav.some((n) => n.pageSlug === "about"), "nav entry restored");
    assert.ok(page.seo?.title && page.seo?.description, "restored page has SEO meta");
  });

  it("guarantees nav presence even when the page exists but the nav entry is missing", () => {
    const i = intake();
    const spec = generateSiteSpec(i);
    const broken = JSON.parse(JSON.stringify(spec)) as typeof spec;
    broken.nav = broken.nav.filter((n) => n.pageSlug !== "contact");

    const r = validateAndRepairCoverage(i, broken);
    assert.ok(r.spec.nav.some((n) => n.pageSlug === "contact"));
  });

  it("handles a Persian custom page in the intake (S1 criterion 1)", () => {
    const i = intake({ pages: ["home", "تاریخچه ما"] });
    const spec = generateSiteSpec(i);
    const r = validateAndRepairCoverage(i, spec);
    const slug = "تاریخچه-ما";
    const page = r.spec.pages.find((p) => p.slug === slug);
    assert.ok(page, "Persian custom page present");
    assert.ok(r.spec.nav.some((n) => n.pageSlug === slug), "Persian page in nav");
    assert.ok(r.spec.pages.length === 2, "exactly the confirmed pages");
  });

  it("output stays sanitizeSpec-clean after repair", () => {
    const i = intake({ pages: ["home", "about", "pricing", "تاریخچه"] });
    const spec = generateSiteSpec(i);
    const broken = JSON.parse(JSON.stringify(spec)) as typeof spec;
    broken.pages = broken.pages.filter((p) => !["pricing", "تاریخچه"].includes(p.slug));
    const r = validateAndRepairCoverage(i, broken);
    const clean = sanitizeSpec(r.spec);
    assert.ok(clean, "repaired spec sanitizes");
    assert.equal(clean.pages.length, 4);
  });

  it("empty intake pages fall back to home (never an empty site)", () => {
    const i = intake({ pages: [] });
    const spec = generateSiteSpec(i);
    const r = validateAndRepairCoverage(i, spec);
    assert.ok(r.spec.pages.some((p) => p.slug === "home"));
    assert.deepEqual(r.missing, []);
  });
});
