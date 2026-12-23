// Unit tests for applyOps — the pure ChangePlan applier.
// Phase 1 additions: strict sectionId resolution and sectionType whitelist —
// both feed the transparent rejected-ops report shown in the chat panel.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyOps } from "../../src/modules/builder/diff";
import { sanitizeSpec, type SiteSpec } from "../../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";

function spec(): SiteSpec {
  const s = sanitizeSpec(rawSpecFixture());
  assert.ok(s, "fixture must sanitize");
  return s;
}

describe("applyOps", () => {
  it("setBrandColor updates valid hex colors only", () => {
    const r = applyOps(spec(), [
      { type: "setBrandColor", params: { primary: "#112233", secondary: "not-a-color" } },
    ]);
    assert.equal(r.applied, 1);
    assert.equal(r.spec.brand.colors.primary, "#112233");
    assert.equal(r.spec.brand.colors.secondary, "#22D3EE"); // unchanged
  });

  it("setTheme swaps the palette to the light preset", () => {
    const r = applyOps(spec(), [{ type: "setTheme", params: { theme: "light" } }]);
    assert.equal(r.spec.brand.theme, "light");
    assert.equal(r.spec.brand.colors.bg, "#FBFAF7");
    assert.equal(r.spec.brand.colors.text, "#1C1B22");
    // The user-chosen brand colors survive the theme swap.
    assert.equal(r.spec.brand.colors.primary, "#6366F1");
  });

  it("rewriteSectionText changes the hero title", () => {
    const r = applyOps(spec(), [
      { type: "rewriteSectionText", params: { pageSlug: "home", title: "New headline" } },
    ]);
    const hero = r.spec.pages[0].sections.find((s) => s.type === "hero");
    assert.equal(hero?.props.title, "New headline");
  });

  it("rewriteSectionText with a VALID sectionId targets exactly that section", () => {
    const r = applyOps(spec(), [
      { type: "rewriteSectionText", params: { pageSlug: "home", sectionId: "feat-1", title: "New features title" } },
    ]);
    const features = r.spec.pages[0].sections.find((s) => s.id === "feat-1");
    assert.equal(features?.props.title, "New features title");
    const hero = r.spec.pages[0].sections.find((s) => s.type === "hero");
    assert.equal(hero?.props.title, "Hello world"); // untouched
  });

  // Phase 1 (S2): an explicit sectionId that does not resolve is REJECTED —
  // the old silent fallback-to-hero overwrote the wrong text unnoticed.
  it("rewriteSectionText with an unknown sectionId is reported as failed", () => {
    const r = applyOps(spec(), [
      { type: "rewriteSectionText", params: { pageSlug: "home", sectionId: "ghost-9", title: "Wrong target" } },
    ]);
    assert.equal(r.applied, 0);
    assert.equal(r.failed.length, 1);
    assert.match(r.failed[0].reason, /sectionId "ghost-9" not found/);
    // The spec is untouched by the failed op.
    const hero = r.spec.pages[0].sections.find((s) => s.type === "hero");
    assert.equal(hero?.props.title, "Hello world");
  });

  it("addSection appends a section to an existing page", () => {
    const r = applyOps(spec(), [
      { type: "addSection", params: { pageSlug: "home", sectionType: "text", props: { title: "Extra" } } },
    ]);
    assert.equal(r.spec.pages[0].sections.length, 3);
    assert.equal(r.spec.pages[0].sections[2].type, "text");
  });

  it("addSection with an UNKNOWN sectionType is reported as failed", () => {
    const r = applyOps(spec(), [
      { type: "addSection", params: { pageSlug: "home", sectionType: "hologram", props: {} } },
    ]);
    assert.equal(r.applied, 0);
    assert.equal(r.failed.length, 1);
    assert.match(r.failed[0].reason, /unknown sectionType/);
    assert.equal(r.spec.pages[0].sections.length, 2);
  });

  it("addSection creates a missing page AND nav entry", () => {
    const r = applyOps(spec(), [
      { type: "addSection", params: { pageSlug: "menu", pageTitle: "Menu", sectionType: "text", props: {} } },
    ]);
    const page = r.spec.pages.find((p) => p.slug === "menu");
    assert.ok(page);
    assert.ok(r.spec.nav.some((n) => n.pageSlug === "menu"));
  });

  it("addSection with content-list FAILS when contentType is missing (reported)", () => {
    const r = applyOps(spec(), [
      { type: "addSection", params: { pageSlug: "home", sectionType: "content-list", props: { contentType: "ghost" } } },
    ]);
    assert.equal(r.applied, 0);
    assert.equal(r.failed.length, 1);
    assert.match(r.failed[0].reason, /contentType/);
    // The spec must be untouched by the failed op.
    assert.equal(r.spec.pages[0].sections.length, 2);
  });

  it("updateContact writes string fields on every contact section", () => {
    const r = applyOps(spec(), [
      { type: "updateContact", params: { email: "cafe@example.com", phone: "+98 21 1234 5678" } },
    ]);
    const contact = r.spec.pages.find((p) => p.slug === "contact")!.sections.find((s) => s.type === "contact");
    assert.equal(contact?.props.email, "cafe@example.com");
    assert.equal(contact?.props.phone, "+98 21 1234 5678");
    assert.equal(contact?.props.hours, ""); // not touched
  });

  it("addContentType replaces an existing type with the same name", () => {
    const ct = { name: "menu-items", label: "Menu", fields: [{ name: "dish", label: "Dish", type: "text" }], items: [] };
    const r1 = applyOps(spec(), [{ type: "addContentType", params: { contentType: ct } }]);
    assert.equal(r1.spec.contentTypes?.length, 1);
    const r2 = applyOps(r1.spec, [{ type: "addContentType", params: { contentType: ct } }]);
    assert.equal(r2.spec.contentTypes?.length, 1); // replaced, not duplicated
  });

  it("addContentType with an invalid payload is reported, not applied", () => {
    const r = applyOps(spec(), [{ type: "addContentType", params: { contentType: { nope: true } } }]);
    assert.equal(r.applied, 0);
    assert.equal(r.failed[0].reason, "invalid contentType payload");
  });

  it("unknown op types are reported with their index and do not stop later ops", () => {
    const r = applyOps(spec(), [
      { type: "selfDestruct", params: {} } as never,
      { type: "setTheme", params: { theme: "dark" } },
    ]);
    assert.equal(r.applied, 1);
    assert.equal(r.failed.length, 1);
    assert.equal(r.failed[0].index, 0);
    assert.match(r.failed[0].reason, /unknown op type/);
  });

  it("does not mutate the input spec (pure function)", () => {
    const original = spec();
    const snapshot = JSON.parse(JSON.stringify(original));
    applyOps(original, [
      { type: "setBrandColor", params: { primary: "#999999" } },
      { type: "rewriteSectionText", params: { pageSlug: "home", title: "Changed" } },
    ]);
    assert.deepEqual(JSON.parse(JSON.stringify(original)), snapshot);
  });
});
