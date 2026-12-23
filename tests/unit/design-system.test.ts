// Unit tests for the Phase 1 visual-quality layer: distinct font stocks,
// design tokens, section variants, per-page SEO sanitization and mock
// generator diversity (acceptance criteria 4 and 5).

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeSpec,
  SECTION_VARIANTS,
  DEFAULT_DESIGN,
  type SiteSpec,
} from "../../src/modules/ai-gateway/spec";
import { generateSiteSpec, type Intake } from "../../src/modules/ai-gateway/mock/generate-site-spec";
import {
  fontStack,
  headingStack,
  headingStyle,
  radiusOf,
  sectionPad,
  primaryButtonStyle,
} from "../../src/modules/runtime-engine/helpers";
import { rawSpecFixture } from "./fixtures";

function intake(over: Partial<Intake> = {}): Intake {
  return {
    siteName: "Test Site",
    businessType: "cafe",
    description: "Coffee first",
    audience: "Locals",
    pages: ["home", "about", "contact"],
    contentLocales: ["en"],
    domainMode: "SUBDOMAIN",
    theme: "dark",
    ...over,
  };
}

describe("font stocks (problem 14)", () => {
  it("elegant and classic render DISTINCTLY in English (heading + body)", () => {
    const elegantHead = headingStack("elegant", "en");
    const classicHead = headingStack("classic", "en");
    assert.notEqual(elegantHead, classicHead, "en: elegant != classic headings");
    const elegantBody = fontStack("elegant", "en");
    const classicBody = fontStack("classic", "en");
    assert.notEqual(elegantBody, classicBody, "en: elegant != classic body");
  });

  it("fa has a single loaded family, so stocks differ via heading style", () => {
    // Only Vazirmatn is loaded for Persian — the family is shared by design.
    assert.equal(headingStack("elegant", "fa"), headingStack("classic", "fa"));
    // The treatment (weight/tracking) must still differ visibly.
    assert.notDeepEqual(headingStyle("elegant", "fa"), headingStyle("classic", "fa"));
    assert.notDeepEqual(headingStyle("modern", "fa"), headingStyle("classic", "fa"));
  });

  it("modern differs from both serif stocks", () => {
    assert.notEqual(headingStack("modern", "en"), headingStack("elegant", "en"));
    assert.notEqual(headingStack("modern", "en"), headingStack("classic", "en"));
  });

  it("heading style differs per stock (weight/letter-spacing)", () => {
    assert.notDeepEqual(headingStyle("elegant", "en"), headingStyle("classic", "en"));
    assert.notDeepEqual(headingStyle("modern", "en"), headingStyle("elegant", "en"));
  });
});

describe("design tokens (additive, with fallback)", () => {
  it("legacy specs without design survive sanitization and get renderer defaults", () => {
    const spec = sanitizeSpec(rawSpecFixture());
    assert.ok(spec);
    assert.equal(spec.design, undefined); // stored absent, not defaulted
    // Renderers fall back to DEFAULT_DESIGN via designOf().
    assert.deepEqual(DEFAULT_DESIGN, { density: "regular", radius: "soft", motion: "subtle", align: "center", buttonStyle: "gradient" });
    assert.equal(radiusOf(spec, "md"), radiusOf({ ...spec, design: undefined } as SiteSpec, "md"));
  });

  it("valid tokens are kept; invalid values fall back per-field", () => {
    const raw = rawSpecFixture() as Record<string, unknown>;
    raw.design = { density: "airy", radius: "blobs", motion: "none", align: "start", buttonStyle: "solid" };
    const spec = sanitizeSpec(raw);
    assert.ok(spec?.design);
    assert.equal(spec.design.density, "airy");
    assert.equal(spec.design.radius, "soft"); // invalid → default
    assert.equal(spec.design.motion, "none");
    assert.equal(spec.design.align, "start");
    assert.equal(spec.design.buttonStyle, "solid");
  });

  it("design-only junk does not fabricate a design block", () => {
    const raw = rawSpecFixture() as Record<string, unknown>;
    raw.design = { nonsense: true };
    const spec = sanitizeSpec(raw);
    assert.equal(spec?.design, undefined);
  });

  it("token scales actually change rendering values", () => {
    const base = sanitizeSpec(rawSpecFixture())!;
    const airy: SiteSpec = { ...base, design: { ...DEFAULT_DESIGN, density: "airy", radius: "rounded" } };
    const compact: SiteSpec = { ...base, design: { ...DEFAULT_DESIGN, density: "compact", radius: "sharp" } };
    assert.ok(sectionPad(airy).y > sectionPad(compact).y);
    assert.ok(radiusOf(airy, "lg") > radiusOf(compact, "lg"));
  });

  it("button styles produce distinct treatments", () => {
    const base = sanitizeSpec(rawSpecFixture())!;
    const gradient = primaryButtonStyle({ ...base, design: { ...DEFAULT_DESIGN, buttonStyle: "gradient" } });
    const solid = primaryButtonStyle({ ...base, design: { ...DEFAULT_DESIGN, buttonStyle: "solid" } });
    const outline = primaryButtonStyle({ ...base, design: { ...DEFAULT_DESIGN, buttonStyle: "outline" } });
    assert.notEqual(gradient.background, solid.background);
    assert.equal(outline.background, "transparent");
    assert.match(String(solid.background), /^#/);
  });
});

describe("section variants", () => {
  it("sanitize keeps whitelisted variants and drops unknown ones", () => {
    const raw = rawSpecFixture() as Record<string, unknown>;
    const pages = (raw.pages as Record<string, unknown>[]);
    (pages[0].sections as Record<string, unknown>[])[0].variant = "split";
    (pages[0].sections as Record<string, unknown>[])[1].variant = "hologram";
    const spec = sanitizeSpec(raw);
    assert.equal(spec?.pages[0].sections[0].variant, "split");
    assert.equal(spec?.pages[0].sections[1].variant, undefined);
  });

  it("variant whitelist covers the repeated section types", () => {
    assert.ok(SECTION_VARIANTS.hero.includes("split"));
    assert.ok(SECTION_VARIANTS.features.includes("list"));
    assert.ok(SECTION_VARIANTS.gallery.includes("mosaic"));
    assert.ok(SECTION_VARIANTS.testimonials.includes("quotes"));
  });

  it("two different intakes get DIFFERENT design identities (criterion 4)", () => {
    const a = generateSiteSpec(intake({ siteName: "Aurora", businessType: "saas", theme: "dark" }));
    const b = generateSiteSpec(intake({ siteName: "Bistro Nice", businessType: "restaurant", theme: "dark" }));
    const variants = (s: SiteSpec) => s.pages[0].sections.map((sec) => `${sec.type}:${sec.variant ?? "-"}`).join(",");
    const differs =
      a.design?.buttonStyle !== b.design?.buttonStyle ||
      a.design?.density !== b.design?.density ||
      a.design?.align !== b.design?.align ||
      a.design?.motion !== b.design?.motion ||
      variants(a) !== variants(b);
    assert.ok(differs, "two different intakes must differ in at least one design dimension");
  });

  it("determinism: the same intake always yields the same design", () => {
    const a = generateSiteSpec(intake({ siteName: "Same Site" }));
    const b = generateSiteSpec(intake({ siteName: "Same Site" }));
    assert.deepEqual(a.design, b.design);
    assert.deepEqual(a.pages[0].sections.map((s) => s.variant), b.pages[0].sections.map((s) => s.variant));
  });
});

describe("per-page SEO + full nav (S1)", () => {
  it("every generated page has seo title+description and a nav entry", () => {
    const spec = generateSiteSpec(intake({ pages: ["home", "about", "services", "gallery", "blog", "contact", "pricing"] }));
    assert.equal(spec.pages.length, 7);
    for (const page of spec.pages) {
      assert.ok(page.seo?.title, `seo.title on ${page.slug}`);
      assert.ok(page.seo?.description, `seo.description on ${page.slug}`);
      assert.ok(spec.nav.some((n) => n.pageSlug === page.slug), `nav entry for ${page.slug}`);
    }
    assert.equal(spec.nav.length, spec.pages.length, "no silent menu cap");
  });

  it("sanitizer dedupes duplicate page slugs instead of shadowing", () => {
    const raw = rawSpecFixture() as Record<string, unknown>;
    (raw.pages as unknown[]).push(JSON.parse(JSON.stringify((raw.pages as unknown[])[0])));
    const spec = sanitizeSpec(raw);
    const slugs = spec!.pages.map((p) => p.slug);
    assert.equal(new Set(slugs).size, slugs.length, "no duplicate slugs");
  });
});
