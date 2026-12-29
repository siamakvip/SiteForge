// Visual Editor (roadmap V8) — new ChangePlan ops: patchSectionProps (element
// scope, schema-clamped) and updateShell (shared-component scope).

import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeSpec } from "@/modules/ai-gateway/spec";
import { sanitizeBlueprint } from "@/modules/ai-gateway/blueprint";
import { applyOps } from "@/modules/builder/diff";
import { rawSpecFixture } from "./fixtures";

function spec() {
  return sanitizeSpec(rawSpecFixture())!;
}

function blueprint() {
  return sanitizeBlueprint({
    blueprintVersion: 1,
    engine: "static",
    locale: "en",
    tokens: { theme: "dark", palette: { primary: "#6366F1", secondary: "#22D3EE", bg: "#0C0C14", surface: "#15151F", text: "#ECECF1", muted: "#9CA3AF" }, font: "modern", design: {} },
    pages: [{ path: "home", title: "Home" }, { path: "contact", title: "Contact" }],
    widgets: [],
    brief: "",
    shell: {
      brandText: "Test Cafe",
      nav: [{ label: "Home", pagePath: "home" }, { label: "Contact", pagePath: "contact" }],
      footer: { columns: [{ title: "Info", links: [{ label: "Contact", href: "/contact" }] }], copyright: "© 2026 Test Cafe" },
    },
  });
}

test("patchSectionProps merges into ONE section and schema-clamps the result", () => {
  const s = spec();
  const report = applyOps(s, [
    { type: "patchSectionProps", params: { pageSlug: "home", sectionId: "hero-1", props: { title: "New headline", unknownAgentKey: "keep-me" } } },
  ]);
  assert.equal(report.applied, 1);
  assert.equal(report.failed.length, 0);
  const hero = report.spec.pages[0].sections[0];
  assert.equal(hero.props.title, "New headline");
  // Unknown keys pass through untouched (same passthrough as the sections API)
  assert.equal(hero.props.unknownAgentKey, "keep-me");
});

test("patchSectionProps rejects unknown section ids with a reportable failure", () => {
  const report = applyOps(spec(), [
    { type: "patchSectionProps", params: { pageSlug: "home", sectionId: "nope-1", props: { title: "x" } } },
    { type: "patchSectionProps", params: { pageSlug: "home", sectionId: "hero-1", props: {} } },
  ]);
  assert.equal(report.applied, 0);
  assert.equal(report.failed.length, 2);
  assert.match(report.failed[0].reason, /not found/);
  assert.match(report.failed[1].reason, /non-empty/);
});

test("updateShell writes the BLUEPRINT shell (original definition) and reports it", () => {
  const bp = blueprint()!;
  const report = applyOps(spec(), [
    { type: "updateShell", params: { footer: { copyright: "© 2027 Test Cafe" } } },
  ], bp);
  assert.equal(report.applied, 1);
  assert.ok(report.blueprint, "blueprint must be reported as touched");
  assert.equal(report.blueprint!.shell!.footer.copyright, "© 2027 Test Cafe");
  // The original input object was NOT mutated (clone semantics)
  assert.equal(bp.shell!.footer.copyright, "© 2026 Test Cafe");
  // Nav untouched
  assert.equal(report.blueprint!.shell!.nav.length, 2);
});

test("updateShell rewrites nav through the shell sanitizer (unknown pages dropped)", () => {
  const bp = blueprint()!;
  const report = applyOps(spec(), [
    { type: "updateShell", params: { nav: [{ label: "Home", pagePath: "home" }, { label: "Ghost", pagePath: "ghost" }] } },
  ], bp);
  assert.equal(report.applied, 1);
  assert.ok(report.blueprint);
  assert.equal(report.blueprint!.shell!.nav.length, 1);
  assert.equal(report.blueprint!.shell!.nav[0].pagePath, "home");
});

test("updateShell falls back to spec nav/footer when the site has no blueprint shell", () => {
  const report = applyOps(spec(), [
    { type: "updateShell", params: { footer: { copyright: "spec fallback" }, nav: [{ label: "Home", pagePath: "home" }] } },
  ], null);
  assert.equal(report.applied, 1);
  assert.equal(report.blueprint, undefined);
  assert.equal(report.spec.footer.copyright, "spec fallback");
  assert.equal(report.spec.nav.length, 1);
});

test("updateShell with nothing applicable fails loudly", () => {
  const report = applyOps(spec(), [
    { type: "updateShell", params: { brandText: "No shell here" } },
  ], null);
  assert.equal(report.applied, 0);
  assert.match(report.failed[0].reason, /no shared shell/);
});

test("updateShell mutates BOTH the shell and the rest of the blueprint payload intact", () => {
  const bp = blueprint()!;
  const report = applyOps(spec(), [
    { type: "updateShell", params: { brandText: "Cafe Two" } },
    { type: "patchSectionProps", params: { pageSlug: "home", sectionId: "hero-1", props: { title: "H" } } },
  ], bp);
  assert.equal(report.applied, 2);
  assert.equal(report.blueprint!.shell!.brandText, "Cafe Two");
  assert.equal(report.blueprint!.engine, "static");
  assert.equal(report.blueprint!.pages.length, 2);
  assert.equal(report.spec.pages[0].sections[0].props.title, "H");
});
