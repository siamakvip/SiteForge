// Phase 5 unit tests — chat function-calling ops, spec diff, mailer config,
// and the new mock revision intents.

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { applyOps } from "../../src/modules/builder/diff";
import { diffSpecs } from "../../src/modules/builder/version-diff";
import { sanitizeSpec, type SiteSpec } from "../../src/modules/ai-gateway/spec";
import { rawSpecFixture } from "./fixtures";
import { planRevision } from "../../src/modules/ai-gateway/mock/plan-revision";
import { smtpConfigured, smtpSettingsFromRow, buildTransport } from "../../src/modules/notify/mailer";
import { REVISION_SYSTEM, BUILD_PAGE_SYSTEM } from "../../src/modules/ai-gateway/prompts";

function spec(): SiteSpec {
  const s = sanitizeSpec(rawSpecFixture());
  assert.ok(s, "fixture must sanitize");
  return s;
}

// ---------- Phase 5 ops ----------

describe("applyOps — Phase 5 function-calling ops", () => {
  it("deletePage removes the page, its nav entries and matching footer links", () => {
    const s = spec();
    s.footer.columns.push({ title: "Menu", links: [{ label: "Contact", href: "/contact" }, { label: "Site", href: "https://example.com" }] });
    const r = applyOps(s, [{ type: "deletePage", params: { pageSlug: "contact" } }]);
    assert.equal(r.applied, 1);
    assert.equal(r.spec.pages.length, 1);
    assert.ok(!r.spec.nav.some((n) => n.pageSlug === "contact"));
    assert.ok(!r.spec.footer.columns[0].links.some((l) => l.href === "/contact"));
    // External links survive the cleanup.
    assert.ok(r.spec.footer.columns[0].links.some((l) => l.href === "https://example.com"));
  });

  it("deletePage refuses to delete the last remaining page", () => {
    const s = spec();
    s.pages = s.pages.slice(0, 1);
    s.nav = s.nav.filter((n) => n.pageSlug === "home");
    const r = applyOps(s, [{ type: "deletePage", params: { pageSlug: "home" } }]);
    assert.equal(r.applied, 0);
    assert.equal(r.failed[0]?.reason, "cannot delete the last remaining page");
  });

  it("deletePage rejects an unknown page", () => {
    const r = applyOps(spec(), [{ type: "deletePage", params: { pageSlug: "nope" } }]);
    assert.equal(r.applied, 0);
    assert.match(r.failed[0]?.reason ?? "", /not found/);
  });

  it("moveSection moves a section one position down", () => {
    const r = applyOps(spec(), [
      { type: "moveSection", params: { pageSlug: "home", sectionId: "hero-1", direction: "down" } },
    ]);
    assert.equal(r.applied, 1);
    assert.equal(r.spec.pages[0].sections[0].id, "feat-1");
    assert.equal(r.spec.pages[0].sections[1].id, "hero-1");
  });

  it("moveSection refuses to move the top section further up", () => {
    const r = applyOps(spec(), [
      { type: "moveSection", params: { pageSlug: "home", sectionId: "hero-1", direction: "up" } },
    ]);
    assert.equal(r.applied, 0);
    assert.match(r.failed[0]?.reason ?? "", /already at the top/);
  });

  it("moveSection with an unknown sectionId is rejected (never silent)", () => {
    const r = applyOps(spec(), [
      { type: "moveSection", params: { pageSlug: "home", sectionId: "ghost", direction: "up" } },
    ]);
    assert.equal(r.applied, 0);
    assert.match(r.failed[0]?.reason ?? "", /not found/);
  });

  it("replaceImage clears the section image ref and sets a new imageQuery", () => {
    const s = spec();
    s.pages[0].sections[0].props.image = "sf-media:old123";
    const r = applyOps(s, [
      { type: "replaceImage", params: { pageSlug: "home", sectionId: "hero-1", imageQuery: "barista pouring latte" } },
    ]);
    assert.equal(r.applied, 1);
    const hero = r.spec.pages[0].sections[0];
    assert.equal(hero.props.image, undefined); // media ref cleared → slot regenerates
    assert.equal(hero.props.imageQuery, "barista pouring latte");
  });

  it("replaceImage with itemIndex targets the gallery/content item", () => {
    const s = spec();
    (s.pages[0].sections[1].props.items as Record<string, unknown>[])[0].image = "sf-media:old456";
    const r = applyOps(s, [
      { type: "replaceImage", params: { pageSlug: "home", sectionId: "feat-1", imageQuery: "espresso machine close-up", itemIndex: 0 } },
    ]);
    assert.equal(r.applied, 1);
    const item = (r.spec.pages[0].sections[1].props.items as Record<string, unknown>[])[0];
    assert.equal(item.image, undefined);
    assert.equal(item.imageQuery, "espresso machine close-up");
  });

  it("replaceImage requires a non-empty imageQuery", () => {
    const r = applyOps(spec(), [
      { type: "replaceImage", params: { pageSlug: "home", sectionId: "hero-1", imageQuery: "   " } },
    ]);
    assert.equal(r.applied, 0);
    assert.match(r.failed[0]?.reason ?? "", /imageQuery is required/);
  });
});

// ---------- spec diff ----------

describe("diffSpecs (version history diff)", () => {
  it("detects page add / remove", () => {
    const a = spec();
    const b = spec();
    b.pages.push({ slug: "blog", title: "Blog", navLabel: "Blog", sections: [] });
    b.nav.push({ label: "Blog", pageSlug: "blog" });
    const changes = diffSpecs(a, b);
    assert.ok(changes.some((c) => c.kind === "pageAdded" && c.path === "blog"));
    assert.ok(changes.some((c) => c.kind === "nav"));
    const back = diffSpecs(b, a);
    assert.ok(back.some((c) => c.kind === "pageRemoved" && c.path === "blog"));
  });

  it("detects section content change, addition and removal", () => {
    const a = spec();
    const b = spec();
    b.pages[0].sections[0].props.title = "New headline";
    b.pages[0].sections.push({ id: "faq-9", type: "faq", props: { title: "FAQ" } });
    const a2 = spec();
    a2.pages[0].sections = a2.pages[0].sections.filter((s) => s.id !== "feat-1");
    const changes = diffSpecs(a, b);
    assert.ok(changes.some((c) => c.kind === "sectionChanged" && c.path.includes("hero-1")));
    assert.ok(changes.some((c) => c.kind === "sectionAdded" && c.path.includes("faq-9")));
    // full → a2: feat-1 was REMOVED going from the full spec to a2.
    const changes2 = diffSpecs(spec(), a2);
    assert.ok(changes2.some((c) => c.kind === "sectionRemoved" && c.path.includes("feat-1")));
  });

  it("detects a pure position move without calling it a content change", () => {
    const a = spec();
    const b = spec();
    const [hero] = b.pages[0].sections.splice(0, 1);
    b.pages[0].sections.push(hero);
    const changes = diffSpecs(a, b);
    assert.ok(changes.some((c) => c.kind === "sectionMoved" && c.path.includes("hero-1")));
    assert.ok(!changes.some((c) => c.kind === "sectionChanged"));
  });

  it("detects brand color and theme changes", () => {
    const a = spec();
    const b = spec();
    b.brand.colors.primary = "#FF0000";
    b.brand.theme = "light";
    const changes = diffSpecs(a, b);
    assert.ok(changes.some((c) => c.kind === "brand" && c.path === "brand.colors"));
    assert.ok(changes.some((c) => c.kind === "brand" && c.path === "brand.theme"));
  });

  it("identical specs produce zero changes", () => {
    const changes = diffSpecs(spec(), spec());
    assert.deepEqual(changes, []);
  });
});

// ---------- mock revision intents (Phase 5) ----------

describe("planRevision — Phase 5 intents", () => {
  it("understands 'delete the contact page' (EN)", () => {
    const diff = planRevision(spec(), "please delete the contact page", {});
    assert.ok(diff.ops.some((o) => o.type === "deletePage" && o.params.pageSlug === "contact"));
  });

  it("understands 'حذف صفحه درباره ما' style requests via page matching", () => {
    const s = spec();
    s.pages.push({ slug: "درباره-ما", title: "درباره ما", sections: [] });
    const diff = planRevision(s, "صفحه درباره ما را حذف کن", {});
    assert.ok(diff.ops.some((o) => o.type === "deletePage" && o.params.pageSlug === "درباره-ما"));
  });

  it("produces a moveSection op for 'move the faq section down'", () => {
    const s = spec();
    s.pages[0].sections.push({ id: "faq-9", type: "faq", props: { title: "FAQ" } });
    const diff = planRevision(s, "move the faq section down", {});
    assert.ok(diff.ops.some((o) => o.type === "moveSection" && o.params.sectionId === "faq-9" && o.params.direction === "down"));
  });

  it("produces a replaceImage op for image-swap requests", () => {
    const diff = planRevision(spec(), "replace the hero image with something else", {});
    assert.ok(diff.ops.some((o) => o.type === "replaceImage"));
    const op = diff.ops.find((o) => o.type === "replaceImage");
    assert.ok(typeof op?.params.imageQuery === "string" && op.params.imageQuery.length > 0);
    // Never an external URL — the image pipeline owns image bytes.
    assert.ok(!String(op?.params.imageQuery).startsWith("http"));
  });
});

// ---------- prompts ----------

describe("Phase 5 prompt surface", () => {
  it("REVISION_SYSTEM documents the three new ops", () => {
    for (const op of ["deletePage", "moveSection", "replaceImage"]) {
      assert.ok(REVISION_SYSTEM.includes(op), `REVISION_SYSTEM must mention ${op}`);
    }
  });

  it("BUILD_PAGE_SYSTEM keeps image plumbing passthrough rules", () => {
    assert.ok(BUILD_PAGE_SYSTEM.includes("imageQuery"));
    assert.ok(BUILD_PAGE_SYSTEM.includes("sf-media"));
  });
});

// ---------- mailer config ----------

describe("SMTP mailer configuration", () => {
  it("requires host AND from — auth optional (relay mode)", () => {
    assert.equal(smtpConfigured({ host: "smtp.x.com", port: 587, secure: false, user: null, pass: null, from: "no-reply@x.com" }), true);
    assert.equal(smtpConfigured({ host: "smtp.x.com", port: 587, secure: false, user: null, pass: null, from: "" }), false);
    assert.equal(smtpConfigured({ host: "", port: 587, secure: false, user: "u", pass: null, from: "no-reply@x.com" }), false);
    assert.equal(smtpConfigured(null), false);
  });

  it("maps the Setting row, defaulting port to 587", () => {
    const s = smtpSettingsFromRow({ smtpHost: "smtp.x.com", smtpPort: null, smtpSecure: false, smtpUser: "u", smtpPass: "p", smtpFrom: "no-reply@x.com" });
    assert.ok(s);
    assert.equal(s.port, 587);
    assert.equal(s.secure, false);
    assert.equal(smtpSettingsFromRow(null), null);
    assert.equal(smtpSettingsFromRow({ smtpHost: null, smtpPort: null, smtpSecure: true, smtpUser: null, smtpPass: null, smtpFrom: null }), null);
  });

  it("buildTransport omits auth when no user is set", () => {
    const t1 = buildTransport({ host: "smtp.x.com", port: 465, secure: true, user: null, pass: null, from: "no-reply@x.com" });
    assert.ok(t1);
    const t2 = buildTransport({ host: "smtp.x.com", port: 465, secure: true, user: "u", pass: "p", from: "no-reply@x.com" });
    assert.ok(t2);
  });
});
