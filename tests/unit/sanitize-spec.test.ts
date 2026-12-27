// Unit tests for sanitizeSpec / sanitizeDiff / safeSlug (roadmap Phase 0,
// "basic tests": unit coverage for sanitizeSpec).

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { sanitizeSpec, sanitizeDiff, safeSlug } from "../../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";

describe("safeSlug", () => {
  it("slugifies plain ASCII", () => {
    assert.equal(safeSlug("About Us!"), "about-us");
  });

  it("keeps Persian letters (roadmap Phase 0 — Persian slugs)", () => {
    assert.equal(safeSlug("درباره ما"), "درباره-ما");
    assert.equal(safeSlug("تماس با ما"), "تماس-با-ما");
  });

  it("collapses punctuation and whitespace into single dashes", () => {
    assert.equal(safeSlug("  a  &  b  —  c  "), "a-b-c");
  });

  it("falls back to 'page' for junk input", () => {
    assert.equal(safeSlug("!!!"), "page");
    assert.equal(safeSlug(42), "page");
    assert.equal(safeSlug(undefined), "page");
    assert.equal(safeSlug(""), "page");
  });

  it("caps length at 60 chars without leaving a trailing dash", () => {
    const long = "ab".repeat(40);
    const slug = safeSlug(long);
    assert.ok(slug.length <= 60);
    assert.ok(!slug.endsWith("-"));
  });
});

describe("sanitizeSpec", () => {
  it("accepts a valid spec and fills defaults", () => {
    const spec = sanitizeSpec(rawSpecFixture());
    assert.ok(spec);
    assert.equal(spec!.version, 1);
    assert.equal(spec!.locale, "en");
    assert.equal(spec!.brand.name, "Test Cafe");
    // Colors not provided in the fixture must fall back to theme defaults.
    assert.equal(spec!.brand.colors.bg, "#0C0C14"); // dark theme default
    assert.equal(spec!.pages.length, 2);
    assert.equal(spec!.pages[0].sections.length, 2);
  });

  it("rejects non-object input", () => {
    assert.equal(sanitizeSpec(null), null);
    assert.equal(sanitizeSpec("str"), null);
    assert.equal(sanitizeSpec([]), null);
    assert.equal(sanitizeSpec(123), null);
  });

  it("rejects a spec without brand.name", () => {
    const raw = rawSpecFixture() as { brand?: Record<string, unknown> };
    delete raw.brand;
    assert.equal(sanitizeSpec(raw), null);
  });

  it("rejects a spec with no pages", () => {
    const raw = rawSpecFixture() as { pages?: unknown[] };
    raw.pages = [];
    assert.equal(sanitizeSpec(raw), null);
  });

  it("drops invalid sections and invalid pages instead of failing", () => {
    const raw = rawSpecFixture();
    (raw.pages[0].sections as unknown[]).push({ type: "not-a-type", props: {} }, "garbage");
    (raw.pages as unknown[]).push({ noSlug: true });
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.equal(spec!.pages.length, 2); // slug-less page dropped
    assert.equal(spec!.pages[0].sections.length, 2); // invalid sections dropped
  });

  it("normalizes page slugs through safeSlug (Persian included)", () => {
    const raw = rawSpecFixture();
    raw.pages[1].slug = "تماس با ما";
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.equal(spec!.pages[1].slug, "تماس-با-ما");
  });

  it("falls back to an invalid brand color with the theme default", () => {
    const raw = rawSpecFixture();
    (raw.brand.colors as Record<string, unknown>).primary = "red";
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.equal(spec!.brand.colors.primary, "#6366F1");
  });

  it("rejects invalid hex colors and invalid fonts gracefully", () => {
    const raw = rawSpecFixture();
    (raw.brand as { font?: string }).font = "comic-sans";
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.equal(spec!.brand.font, "modern");
  });

  it("derives nav from pages when nav is missing", () => {
    const raw = rawSpecFixture() as { nav?: unknown };
    delete raw.nav;
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.equal(spec!.nav[0].pageSlug, "home");
  });

  it("provides a default copyright from the brand name", () => {
    const raw = rawSpecFixture() as { footer?: unknown };
    delete raw.footer;
    const spec = sanitizeSpec(raw);
    assert.ok(spec);
    assert.ok(spec!.footer.copyright.includes("Test Cafe"));
  });
});

describe("sanitizeDiff", () => {
  it("accepts a valid diff with whitelist ops", () => {
    const diff = sanitizeDiff({ summary: "Color swap", ops: [{ type: "setBrandColor", params: { primary: "#FF0000" } }] });
    assert.ok(diff);
    assert.equal(diff!.ops.length, 1);
    assert.equal(diff!.summary, "Color swap");
  });

  it("drops ops outside the 6-op whitelist", () => {
    const diff = sanitizeDiff({
      summary: "s",
      ops: [
        { type: "setTheme", params: { theme: "light" } },
        { type: "deleteEverything", params: {} },
        { type: 42 },
        "nope",
      ],
    });
    assert.ok(diff);
    assert.equal(diff!.ops.length, 1);
    assert.equal(diff!.ops[0].type, "setTheme");
  });

  it("returns null when no valid ops remain", () => {
    assert.equal(sanitizeDiff({ summary: "s", ops: [{ type: "hacker", params: {} }] }), null);
    assert.equal(sanitizeDiff({ ops: "not-an-array" }), null);
    assert.equal(sanitizeDiff("garbage"), null);
  });

  it("defaults the summary and params", () => {
    const diff = sanitizeDiff({ ops: [{ type: "updateContact" }] });
    assert.ok(diff);
    assert.equal(diff!.summary, "Proposed changes");
    assert.deepEqual(diff!.ops[0].params, {});
  });
});
